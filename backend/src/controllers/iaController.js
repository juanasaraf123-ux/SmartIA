const prisma = require('../utils/prisma')
const { generar, generarJSON, errorIA, clamp, redondear } = require('../utils/ai')
const { analizarEntrega, normalizarRubrica } = require('../utils/calificador')
const { materiaDelProfesor, actividadDelProfesor, estaInscrito } = require('../utils/permisos')

const recortar = (t, n = 4000) => (t || '').toString().slice(0, n)

// ═══════════════════════════════════════════════════════════════════════════
//  ASISTENTE GLOBAL (burbuja flotante en todas las páginas)
// ═══════════════════════════════════════════════════════════════════════════

const PAGINAS = {
  '/profesor/dashboard': 'el panel de inicio del profesor',
  '/profesor/cursos': 'la gestión de cursos, actividades, foros y quizzes',
  '/profesor/planilla': 'la planilla de notas',
  '/profesor/calificar': 'el calificador con IA',
  '/profesor/estudio': 'el Estudio IA de recursos docentes',
  '/profesor/insights': 'los insights de IA sobre sus grupos',
  '/profesor/mensajes': 'la mensajería con estudiantes',
  '/estudiante/aprende': 'el tutor personal de IA',
  '/estudiante/tareas': 'su lista de tareas',
  '/estudiante/progreso': 'su progreso académico',
  '/estudiante/mensajes': 'la mensajería con sus profesores',
}

const chat = async (req, res) => {
  try {
    const { mensaje, historial = [], pagina } = req.body
    if (!mensaje?.trim()) return res.status(400).json({ message: 'El mensaje es obligatorio' })
    const esProf = req.usuario.rol === 'PROFESOR'

    const system = (esProf
      ? 'Ayudas a PROFESORES: planear clases, crear evaluaciones, redactar comunicaciones y usar la plataforma. Eres práctico y vas al grano.'
      : 'Ayudas a ESTUDIANTES a aprender. Explicas paso a paso con ejemplos. NUNCA resuelves tareas completas: guías con preguntas y pistas para que el estudiante llegue a la respuesta.')
      + (PAGINAS[pagina] ? ` El usuario está ahora en ${PAGINAS[pagina]}.` : '')
      + ' Funciones de EduSmart que puedes recomendar: ' + (esProf
        ? 'Calificador IA (califica entregas con rúbrica y pasa la nota a la planilla), Planilla de notas, Estudio IA (planes de clase, quizzes, rúbricas, adaptaciones para NEE, comunicados), Insights IA (detecta estudiantes en riesgo), Mensajes y anuncios.'
        : 'Aprende con IA (tutor socrático, flashcards, práctica adaptativa, ruta de estudio personalizada, revisión de borradores antes de entregar), Tareas, Progreso, Juegos y Mensajes con el profesor.')
      + ' Usa markdown ligero.'

    const msgs = (Array.isArray(historial) ? historial : []).slice(-10)
      .filter(m => m && ['user', 'assistant'].includes(m.role) && m.content)
      .map(m => ({ role: m.role, content: recortar(m.content, 2000) }))

    const respuesta = await generar({ system, messages: msgs, prompt: recortar(mensaje), maxTokens: 1024 })
    res.json({ respuesta })
  } catch (err) { errorIA(res, err, 'CHAT') }
}

// ═══════════════════════════════════════════════════════════════════════════
//  PROFESOR · CALIFICACIÓN CON IA
// ═══════════════════════════════════════════════════════════════════════════

const calificarEntrega = async (req, res) => {
  try {
    const entregaId = parseInt(req.params.entregaId)
    const entrega = await prisma.entrega.findUnique({ where: { id: entregaId } })
    if (!entrega) return res.status(404).json({ message: 'Entrega no encontrada' })
    if (!await actividadDelProfesor(entrega.actividadId, req.usuario.id)) return res.status(403).json({ message: 'Sin permiso' })
    if (!entrega.entregado) return res.status(400).json({ message: 'El estudiante aún no ha entregado' })

    const analisis = await analizarEntrega(entregaId, { aplicar: !!req.body.aplicar })
    res.json({ analisis })
  } catch (err) { errorIA(res, err, 'CALIFICAR') }
}

const calificarActividad = async (req, res) => {
  try {
    const actividad = await actividadDelProfesor(req.params.actividadId, req.usuario.id)
    if (!actividad) return res.status(403).json({ message: 'Sin permiso' })
    const { aplicar = false, recalificar = false } = req.body

    const entregas = await prisma.entrega.findMany({
      where: {
        actividadId: actividad.id,
        entregado: true,
        ...(recalificar ? {} : { calificacion: null })
      },
      select: { id: true, estudianteId: true }
    })

    const resultados = []
    for (const e of entregas) {
      try {
        const analisis = await analizarEntrega(e.id, { aplicar })
        resultados.push({ entregaId: e.id, estudianteId: e.estudianteId, ok: true, nota: analisis.nota })
      } catch (err) {
        resultados.push({ entregaId: e.id, estudianteId: e.estudianteId, ok: false, error: err.message })
        if (err.status === 429 || err.status === 503) break
      }
    }
    res.json({ procesadas: resultados.filter(r => r.ok).length, total: entregas.length, resultados })
  } catch (err) { errorIA(res, err, 'CALIFICAR LOTE') }
}

// ═══════════════════════════════════════════════════════════════════════════
//  PROFESOR · GENERADORES ESTRUCTURADOS
// ═══════════════════════════════════════════════════════════════════════════

const generarRubrica = async (req, res) => {
  try {
    const { titulo, descripcion, grado, materia, criterios = 4 } = req.body
    if (!titulo) return res.status(400).json({ message: 'El título es obligatorio' })
    const r = await generarJSON({
      prompt: `Crea una rúbrica de evaluación para la actividad "${recortar(titulo, 200)}".
Materia: ${materia || 'no especificada'} · Grado: ${grado || 'no especificado'}
Descripción: ${recortar(descripcion, 1500) || 'no especificada'}
Usa ${clamp(parseInt(criterios) || 4, 2, 6)} criterios. Los puntos de todos los criterios deben sumar EXACTAMENTE 10.
JSON: { "rubrica": [{ "criterio": "nombre corto", "descripcion": "qué se espera para el puntaje máximo", "puntos": número }] }`
    })
    let rubrica = normalizarRubrica(r.rubrica)
    const suma = rubrica.reduce((s, c) => s + c.puntos, 0)
    if (suma !== 10 && suma > 0) rubrica = rubrica.map(c => ({ ...c, puntos: redondear(c.puntos * 10 / suma) }))
    res.json({ rubrica })
  } catch (err) { errorIA(res, err, 'RUBRICA') }
}

const generarActividad = async (req, res) => {
  try {
    const { tema, grado, materia, tipo = 'taller', enfoque } = req.body
    if (!tema) return res.status(400).json({ message: 'El tema es obligatorio' })
    const r = await generarJSON({
      prompt: `Diseña una actividad tipo "${tipo}" sobre "${recortar(tema, 300)}" para ${grado || 'estudiantes de secundaria'} en ${materia || 'la materia'}.
${enfoque ? 'Enfoque pedido por el docente: ' + recortar(enfoque, 500) : ''}
Debe ser motivadora, conectada con la vida real y evaluable.
JSON: {
  "titulo": "título atractivo",
  "descripcion": "descripción breve para el estudiante (2-3 frases)",
  "instrucciones": "instrucciones paso a paso numeradas, en texto plano",
  "rubrica": [{ "criterio": "...", "descripcion": "...", "puntos": número }] (los puntos suman 10),
  "duracionMinutos": número
}`
    })
    res.json({ ...r, rubrica: normalizarRubrica(r.rubrica) })
  } catch (err) { errorIA(res, err, 'ACTIVIDAD') }
}

const generarQuiz = async (req, res) => {
  try {
    const { tema, grado, cantidad = 5, dificultad = 'media', texto } = req.body
    if (!tema && !texto) return res.status(400).json({ message: 'Indica un tema o un texto base' })
    const n = clamp(parseInt(cantidad) || 5, 3, 15)
    const r = await generarJSON({
      prompt: `Crea un quiz de ${n} preguntas de selección múltiple ${tema ? 'sobre "' + recortar(tema, 300) + '"' : ''} para ${grado || 'secundaria'}, dificultad ${dificultad}.
${texto ? 'Basa las preguntas en este material:\n"""' + recortar(texto, 6000) + '"""' : ''}
Cada pregunta tiene 4 opciones, una sola correcta, distractores plausibles, y mezcla niveles de pensamiento (recordar, comprender, aplicar, analizar).
JSON: { "titulo": "...", "preguntas": [{ "texto": "...", "opciones": ["a","b","c","d"], "correcta": índice 0-3, "explicacion": "por qué es la correcta" }] }`,
      maxTokens: 3000
    })
    const preguntas = (r.preguntas || []).filter(p => p.texto && Array.isArray(p.opciones) && p.opciones.length >= 2).map(p => ({
      texto: p.texto,
      opciones: p.opciones.slice(0, 4).map(String),
      correcta: clamp(parseInt(p.correcta) || 0, 0, Math.min(3, p.opciones.length - 1)),
      explicacion: p.explicacion || ''
    }))
    res.json({ titulo: r.titulo || ('Quiz: ' + (tema || 'material')), preguntas })
  } catch (err) { errorIA(res, err, 'QUIZ') }
}

// ═══════════════════════════════════════════════════════════════════════════
//  PROFESOR · ESTUDIO IA (herramientas de texto)
// ═══════════════════════════════════════════════════════════════════════════

const HERRAMIENTAS = {
  plan_clase: c => `Diseña un PLAN DE CLASE completo.
Tema: ${c.tema} · Grado: ${c.grado || 'no especificado'} · Duración: ${c.duracion || '60 minutos'}
${c.objetivo ? 'Objetivo del docente: ' + c.objetivo : ''}
Incluye: objetivo de aprendizaje, competencias, materiales, momentos de la clase con tiempos (inicio/motivación, desarrollo, práctica, cierre), preguntas para activar saberes previos, actividad práctica, evaluación formativa, tarea opcional y una adaptación para estudiantes con dificultades. Usa tablas markdown donde ayude.`,

  unidad: c => `Diseña una UNIDAD DIDÁCTICA / secuencia de ${c.sesiones || 4} sesiones.
Tema: ${c.tema} · Grado: ${c.grado || 'no especificado'}
Para cada sesión: objetivo, actividades, recursos y evidencia de aprendizaje. Termina con una evaluación final y criterios.`,

  adaptacion: c => `ADAPTA el siguiente material para un estudiante con: ${c.necesidad || 'dificultades de aprendizaje'}.
Material original:
"""${c.contenido}"""
Entrega: 1) el material adaptado listo para usar, 2) los ajustes razonables aplicados y por qué, 3) recomendaciones para el docente en el aula. Sigue principios del Diseño Universal para el Aprendizaje (DUA).`,

  lectura: c => `Escribe una LECTURA NIVELADA original sobre "${c.tema}" para ${c.grado || 'estudiantes'} (nivel de lectura: ${c.nivel || 'intermedio'}), de unas ${c.extension || 350} palabras.
Después incluye: glosario de 5 palabras, 3 preguntas literales, 3 inferenciales y 2 críticas, con sus respuestas esperadas para el docente.`,

  examen: c => `Crea un EXAMEN imprimible sobre "${c.tema}" para ${c.grado || 'secundaria'}.
Incluye ${c.cantidad || 10} preguntas variadas (selección múltiple, verdadero/falso, respuesta corta, un problema/ensayo), con puntaje por pregunta (total 10 puntos). Al final agrega la CLAVE DE RESPUESTAS separada para el docente.`,

  comunicado: c => `Redacta un COMUNICADO para ${c.destinatario || 'padres de familia'}.
Motivo: ${c.motivo}
${c.detalles ? 'Detalles: ' + c.detalles : ''}
Tono: ${c.tono || 'cordial y profesional'}. Claro, breve, con saludo y despedida, listo para enviar.`,

  informe: c => `Redacta una OBSERVACIÓN DE DESEMPEÑO para el boletín del estudiante ${c.estudiante || '(nombre)'}.
Datos del docente: ${c.datos}
Escribe en tercera persona, equilibrando fortalezas y oportunidades de mejora, con recomendaciones concretas para el estudiante y la familia. Máximo 120 palabras. Ofrece también una versión alternativa más breve.`,

  gamificacion: c => `Propón una estrategia de GAMIFICACIÓN para enseñar "${c.tema}" a ${c.grado || 'estudiantes'}.
Incluye: narrativa/temática, mecánicas (puntos, insignias, niveles, retos), 5 retos concretos con su objetivo de aprendizaje, cómo evaluar y materiales de bajo costo.`,

  debate: c => `Genera 5 PREGUNTAS DETONADORAS para un foro o debate sobre "${c.tema}" (${c.grado || 'secundaria'}).
Para cada una: la pregunta, por qué genera pensamiento crítico y qué respuesta de calidad se esperaría. Agrega normas de participación sugeridas para el foro.`,

  explicar: c => `Explica el tema "${c.tema}" de 3 formas distintas para ${c.grado || 'estudiantes'}: 1) con una analogía de la vida cotidiana, 2) paso a paso con un ejemplo resuelto, 3) como una historia corta. Termina con 3 errores comunes de los estudiantes y cómo corregirlos.`,
}

const herramienta = async (req, res) => {
  try {
    const { herramienta: id, campos = {} } = req.body
    const plantilla = HERRAMIENTAS[id]
    if (!plantilla) return res.status(400).json({ message: 'Herramienta no válida' })
    const limpios = Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, recortar(v, 6000)]))
    if (!Object.values(limpios).some(v => v && v.trim())) return res.status(400).json({ message: 'Completa los campos' })

    const contenido = await generar({
      system: 'Eres un asesor pedagógico experto. Produces material de altísima calidad, listo para usar en el aula, en markdown bien estructurado (títulos, listas, tablas).',
      prompt: plantilla(limpios),
      maxTokens: 3000,
      temperature: 0.7
    })
    res.json({ contenido })
  } catch (err) { errorIA(res, err, 'HERRAMIENTA') }
}

// Biblioteca de recursos guardados
const listarRecursos = async (req, res) => {
  try {
    const recursos = await prisma.recursoDocente.findMany({ where: { profesorId: req.usuario.id }, orderBy: { createdAt: 'desc' } })
    res.json(recursos)
  } catch (err) { res.status(500).json({ message: 'Error obteniendo recursos', error: err.message }) }
}

const guardarRecurso = async (req, res) => {
  try {
    const { tipo, titulo, contenido, datos } = req.body
    if (!titulo || !contenido) return res.status(400).json({ message: 'Título y contenido requeridos' })
    const recurso = await prisma.recursoDocente.create({
      data: { tipo: tipo || 'otro', titulo: recortar(titulo, 200), contenido, datos: datos ?? undefined, profesorId: req.usuario.id }
    })
    res.status(201).json(recurso)
  } catch (err) { res.status(500).json({ message: 'Error guardando recurso', error: err.message }) }
}

const eliminarRecurso = async (req, res) => {
  try {
    const r = await prisma.recursoDocente.findUnique({ where: { id: parseInt(req.params.id) } })
    if (!r || r.profesorId !== req.usuario.id) return res.status(404).json({ message: 'No encontrado' })
    await prisma.recursoDocente.delete({ where: { id: r.id } })
    res.json({ message: 'Recurso eliminado' })
  } catch (err) { res.status(500).json({ message: 'Error eliminando recurso', error: err.message }) }
}

// ═══════════════════════════════════════════════════════════════════════════
//  PROFESOR · INSIGHTS (alertas tempranas)
// ═══════════════════════════════════════════════════════════════════════════

async function estadisticasMateria(materiaId) {
  const materia = await prisma.materia.findUnique({
    where: { id: materiaId },
    include: {
      grado: true,
      inscripciones: { include: { estudiante: { select: { id: true, nombre: true } } } },
      actividades: { include: { entregas: true }, orderBy: { fechaLimite: 'asc' } },
      quizzes: { include: { intentos: true } }
    }
  })
  const ahora = new Date()
  const vencidas = materia.actividades.filter(a => new Date(a.fechaLimite) < ahora)
  const estudiantes = materia.inscripciones.map(({ estudiante }) => {
    const notas = []
    let entregadas = 0, faltantes = 0
    const recientes = []
    for (const a of materia.actividades) {
      const e = a.entregas.find(x => x.estudianteId === estudiante.id)
      if (e?.entregado) entregadas++
      else if (new Date(a.fechaLimite) < ahora) faltantes++
      if (e?.calificacion != null) { notas.push(e.calificacion); recientes.push(e.calificacion) }
    }
    for (const q of materia.quizzes) {
      const i = q.intentos.find(x => x.estudianteId === estudiante.id)
      if (i) notas.push(i.nota)
    }
    const promedio = notas.length ? redondear(notas.reduce((s, n) => s + n, 0) / notas.length) : null
    const ult = recientes.slice(-3)
    const tendencia = ult.length >= 2 ? redondear(ult[ult.length - 1] - ult[0]) : 0
    return { id: estudiante.id, nombre: estudiante.nombre, promedio, entregadas, faltantes, tendencia, totalNotas: notas.length }
  })
  return { materia, estudiantes, totalActividades: materia.actividades.length, vencidas: vencidas.length }
}

const insights = async (req, res) => {
  try {
    const materia = await materiaDelProfesor(req.params.materiaId, req.usuario.id)
    if (!materia) return res.status(403).json({ message: 'Sin permiso' })
    const stats = await estadisticasMateria(materia.id)
    if (!stats.estudiantes.length) return res.json({ stats: stats.estudiantes, analisis: null, message: 'Aún no hay estudiantes inscritos' })

    const tabla = stats.estudiantes.map(e =>
      `id=${e.id} | ${e.nombre} | promedio=${e.promedio ?? 'sin notas'} | entregadas=${e.entregadas} | faltantes(vencidas sin entregar)=${e.faltantes} | tendencia=${e.tendencia > 0 ? '+' : ''}${e.tendencia}`
    ).join('\n')
    const actividades = stats.materia.actividades.map(a => {
      const notas = a.entregas.filter(e => e.calificacion != null).map(e => e.calificacion)
      const prom = notas.length ? redondear(notas.reduce((s, n) => s + n, 0) / notas.length) : 'sin notas'
      const debiles = a.entregas.flatMap(e => e.analisisIA?.mejoras || []).slice(0, 6)
      return `- ${a.titulo}: promedio ${prom}, entregas ${a.entregas.filter(e => e.entregado).length}/${a.entregas.length}${debiles.length ? ' | mejoras frecuentes: ' + debiles.join('; ') : ''}`
    }).join('\n')

    const r = await generarJSON({
      system: 'Eres un analista educativo que ayuda a docentes a detectar a tiempo estudiantes en riesgo académico. Escala de notas 0 a 10, aprobación desde 6.',
      prompt: `Materia: ${stats.materia.nombre} · ${stats.materia.grado.nombre}
Actividades (${stats.totalActividades}, ${stats.vencidas} ya vencidas):
${actividades || '(sin actividades)'}

Estudiantes:
${tabla}

JSON:
{
  "resumen": "diagnóstico del grupo en 2-3 frases",
  "salud": número 0-100 (salud académica del grupo),
  "alertas": [{ "estudianteId": número, "nombre": "...", "nivel": "alto|medio|bajo", "motivo": "por qué está en riesgo, con datos", "accion": "acción concreta recomendada al docente" }],
  "destacados": [{ "estudianteId": número, "nombre": "...", "motivo": "..." }],
  "temasDebiles": ["temas o habilidades que el grupo necesita reforzar"],
  "recomendaciones": ["3-4 acciones pedagógicas para la próxima semana"]
}
Incluye en alertas solo estudiantes con riesgo real (bajo promedio, entregas faltantes o tendencia negativa).`,
      maxTokens: 2200
    })
    res.json({ stats: stats.estudiantes, analisis: r })
  } catch (err) { errorIA(res, err, 'INSIGHTS') }
}

const redactarMensaje = async (req, res) => {
  try {
    const { intencion, borrador, tono = 'cálido y motivador', estudiante } = req.body
    if (!intencion && !borrador) return res.status(400).json({ message: 'Indica qué quieres comunicar' })
    const texto = await generar({
      system: 'Redactas mensajes de docentes a estudiantes: empáticos, claros, breves (máx. 90 palabras), sin sonar robóticos. Devuelve SOLO el mensaje.',
      prompt: `${estudiante ? 'Destinatario: ' + estudiante + '. ' : ''}Tono: ${tono}.
${intencion ? 'Lo que el profesor quiere comunicar: ' + recortar(intencion, 1000) : ''}
${borrador ? 'Borrador del profesor a mejorar: ' + recortar(borrador, 2000) : ''}`,
      maxTokens: 400
    })
    res.json({ texto })
  } catch (err) { errorIA(res, err, 'REDACTAR') }
}

const resumenForo = async (req, res) => {
  try {
    const foro = await prisma.foroTema.findUnique({
      where: { id: parseInt(req.params.foroTemaId) },
      include: { publicaciones: { include: { estudiante: { select: { nombre: true } } } } }
    })
    if (!foro || !await materiaDelProfesor(foro.materiaId, req.usuario.id)) return res.status(403).json({ message: 'Sin permiso' })
    if (!foro.publicaciones.length) return res.json({ contenido: 'Todavía no hay participaciones para resumir.' })
    const contenido = await generar({
      system: 'Analizas foros académicos para el docente.',
      prompt: `Foro: "${foro.titulo}" — ${foro.descripcion || ''}
Participaciones:
${foro.publicaciones.map(p => `- ${p.estudiante.nombre}: ${recortar(p.texto, 800)}`).join('\n')}

Entrega en markdown: 1) ideas principales del grupo, 2) conceptos erróneos detectados, 3) participaciones destacadas (con nombre), 4) quiénes participaron de forma superficial, 5) una pregunta para profundizar el debate.`,
      maxTokens: 1500
    })
    res.json({ contenido })
  } catch (err) { errorIA(res, err, 'RESUMEN FORO') }
}

// ═══════════════════════════════════════════════════════════════════════════
//  ESTUDIANTE · APRENDE CON IA
// ═══════════════════════════════════════════════════════════════════════════

const MODOS_TUTOR = {
  socratico: 'Modo SOCRÁTICO: no des la respuesta; haz UNA pregunta a la vez que lleve al estudiante a razonar. Valida sus avances.',
  explicar: 'Modo EXPLICAR: explica paso a paso con un ejemplo y cierra con una pregunta corta para comprobar que entendió.',
  simple: 'Modo "EXPLÍCAMELO FÁCIL": explica como a un niño de 10 años, con analogías cotidianas y emojis moderados.',
  examen: 'Modo "PONME A PRUEBA": haz UNA pregunta de práctica a la vez sobre el tema, espera la respuesta, corrígela explicando el porqué y sube o baja la dificultad según acierte.',
}

const tutor = async (req, res) => {
  try {
    const { mensaje, modo = 'socratico', materiaId } = req.body
    if (!mensaje?.trim()) return res.status(400).json({ message: 'Escribe tu pregunta' })

    let materiaInfo = ''
    if (materiaId) {
      if (!await estaInscrito(req.usuario.id, materiaId)) return res.status(403).json({ message: 'No estás inscrito en esa materia' })
      const m = await prisma.materia.findUnique({
        where: { id: parseInt(materiaId) },
        include: { grado: true, actividades: { select: { titulo: true, descripcion: true }, orderBy: { createdAt: 'desc' }, take: 6 } }
      })
      materiaInfo = `El estudiante está en ${m.nombre} (${m.grado.nombre}). Temas recientes de clase: ${m.actividades.map(a => a.titulo).join('; ') || 'sin actividades aún'}.`
    }

    const contexto = 'tutor-' + (materiaId || 'general')
    const conv = await prisma.conversacionIA.findUnique({ where: { userId_contexto: { userId: req.usuario.id, contexto } } })
    const previos = Array.isArray(conv?.mensajes) ? conv.mensajes.slice(-16) : []

    const respuesta = await generar({
      system: `Eres el tutor personal del estudiante ${req.usuario.nombre || ''}. ${materiaInfo}
${MODOS_TUTOR[modo] || MODOS_TUTOR.socratico}
Reglas: nunca hagas la tarea por el estudiante; si pide la respuesta de una tarea, guíalo. Celebra el esfuerzo. Respuestas cortas (máx. 180 palabras) en markdown.`,
      messages: previos.map(m => ({ role: m.role, content: m.content })),
      prompt: recortar(mensaje, 3000),
      maxTokens: 900
    })

    const nuevos = [...previos, { role: 'user', content: recortar(mensaje, 3000) }, { role: 'assistant', content: respuesta }].slice(-30)
    await prisma.conversacionIA.upsert({
      where: { userId_contexto: { userId: req.usuario.id, contexto } },
      update: { mensajes: nuevos },
      create: { userId: req.usuario.id, contexto, mensajes: nuevos }
    })
    res.json({ respuesta })
  } catch (err) { errorIA(res, err, 'TUTOR') }
}

const getConversacion = async (req, res) => {
  try {
    const conv = await prisma.conversacionIA.findUnique({ where: { userId_contexto: { userId: req.usuario.id, contexto: req.params.contexto } } })
    res.json({ mensajes: conv?.mensajes || [] })
  } catch (err) { res.status(500).json({ message: 'Error', error: err.message }) }
}

const borrarConversacion = async (req, res) => {
  try {
    await prisma.conversacionIA.deleteMany({ where: { userId: req.usuario.id, contexto: req.params.contexto } })
    res.json({ message: 'Conversación reiniciada' })
  } catch (err) { res.status(500).json({ message: 'Error', error: err.message }) }
}

const rutaAprendizaje = async (req, res) => {
  try {
    const inscripciones = await prisma.inscripcion.findMany({
      where: { estudianteId: req.usuario.id },
      include: {
        materia: {
          include: {
            grado: true,
            actividades: { include: { entregas: { where: { estudianteId: req.usuario.id } } } },
            quizzes: { include: { intentos: { where: { estudianteId: req.usuario.id } } } }
          }
        }
      }
    })
    if (!inscripciones.length) return res.status(400).json({ message: 'Inscríbete en una materia para generar tu ruta' })

    const ahora = new Date()
    const resumen = inscripciones.map(({ materia }) => {
      const lineas = materia.actividades.map(a => {
        const e = a.entregas[0]
        const estado = e?.calificacion != null ? `nota ${e.calificacion}/10` : e?.entregado ? 'entregada, sin nota' : new Date(a.fechaLimite) < ahora ? 'NO ENTREGADA (vencida)' : `pendiente, vence ${a.fechaLimite.toISOString().slice(0, 10)}`
        const mejoras = e?.analisisIA?.mejoras?.length && e.calificacion != null ? ' | a mejorar: ' + e.analisisIA.mejoras.join('; ') : ''
        return `  - ${a.titulo}: ${estado}${mejoras}`
      })
      const quizzes = materia.quizzes.map(q => `  - Quiz ${q.titulo}: ${q.intentos[0] ? 'nota ' + q.intentos[0].nota : 'sin presentar'}`)
      return `${materia.nombre} (${materia.grado.nombre}):\n${[...lineas, ...quizzes].join('\n') || '  (sin actividades)'}`
    }).join('\n\n')

    const r = await generarJSON({
      system: 'Eres un coach de aprendizaje que crea planes de estudio personalizados, realistas y motivadores para estudiantes.',
      prompt: `Datos académicos de ${req.usuario.nombre || 'el estudiante'} (hoy es ${ahora.toISOString().slice(0, 10)}):
${resumen}

Crea su ruta de aprendizaje para los próximos 7 días. JSON:
{
  "saludo": "mensaje motivador personal (1-2 frases)",
  "diagnostico": "cómo va, con honestidad y empatía",
  "fortalezas": ["..."],
  "prioridades": [{ "materia": "...", "tema": "...", "porque": "...", "urgencia": "alta|media|baja" }],
  "plan": [{ "dia": "Lunes", "bloques": [{ "minutos": número, "actividad": "qué hacer exactamente", "materia": "...", "tipo": "repaso|practica|tarea|descanso|lectura" }] }],
  "tecnicas": ["2-3 técnicas de estudio recomendadas para su caso, explicadas en una frase"],
  "meta": "una meta semanal medible"
}
Prioriza tareas próximas a vencer y temas con notas bajas. Sesiones cortas (25-45 min).`,
      maxTokens: 2500,
      temperature: 0.5
    })
    res.json(r)
  } catch (err) { errorIA(res, err, 'RUTA') }
}

const flashcards = async (req, res) => {
  try {
    const { tema, cantidad = 8, texto } = req.body
    if (!tema && !texto) return res.status(400).json({ message: 'Indica un tema' })
    const r = await generarJSON({
      prompt: `Crea ${clamp(parseInt(cantidad) || 8, 4, 20)} flashcards para estudiar ${tema ? '"' + recortar(tema, 300) + '"' : 'el siguiente material'}.
${texto ? 'Material:\n"""' + recortar(texto, 5000) + '"""' : ''}
Frente: pregunta o concepto breve. Reverso: respuesta clara (máx. 35 palabras) y, si aplica, un truco para recordarla.
JSON: { "tarjetas": [{ "frente": "...", "reverso": "...", "pista": "mnemotecnia opcional" }] }`,
      temperature: 0.5
    })
    res.json({ tarjetas: r.tarjetas || [] })
  } catch (err) { errorIA(res, err, 'FLASHCARDS') }
}

const practica = async (req, res) => {
  try {
    const { tema, nivel = 'medio', cantidad = 5 } = req.body
    if (!tema) return res.status(400).json({ message: 'Indica un tema' })
    const r = await generarJSON({
      prompt: `Crea ${clamp(parseInt(cantidad) || 5, 3, 10)} preguntas de práctica de selección múltiple sobre "${recortar(tema, 300)}", nivel ${nivel}.
JSON: { "preguntas": [{ "texto": "...", "opciones": ["a","b","c","d"], "correcta": índice 0-3, "explicacion": "explicación didáctica de la respuesta correcta y del error típico" }] }`,
      maxTokens: 2500,
      temperature: 0.6
    })
    res.json({ preguntas: (r.preguntas || []).filter(p => p.texto && Array.isArray(p.opciones)) })
  } catch (err) { errorIA(res, err, 'PRACTICA') }
}

const revisarBorrador = async (req, res) => {
  try {
    const { texto } = req.body
    if (!texto?.trim() || texto.trim().length < 20) return res.status(400).json({ message: 'Escribe al menos un par de frases para poder revisarlo' })
    const act = await prisma.actividad.findUnique({ where: { id: parseInt(req.params.actividadId) }, include: { contenidos: true } })
    if (!act || !await estaInscrito(req.usuario.id, act.materiaId)) return res.status(403).json({ message: 'Sin permiso' })
    const rubrica = normalizarRubrica(act.rubrica)
    const instrucciones = act.contenidos.filter(c => c.tipo === 'explicacion' && c.texto).map(c => c.texto).join('\n')

    const r = await generarJSON({
      system: 'Eres un tutor que revisa BORRADORES antes de que el estudiante entregue. NUNCA reescribes el trabajo ni das respuestas: señalas qué falta y haces preguntas guía. No asignas nota.',
      prompt: `Actividad: ${act.titulo}
Descripción: ${act.descripcion || ''}
${instrucciones ? 'Instrucciones: ' + recortar(instrucciones, 2000) : ''}
Criterios de evaluación: ${rubrica.map(c => c.criterio + ' (' + c.descripcion + ')').join('; ')}

<<<BORRADOR
${recortar(texto, 8000)}
BORRADOR>>>

JSON:
{
  "checklist": [{ "criterio": "...", "estado": "cumple|parcial|falta", "sugerencia": "qué podría mejorar, sin darle la respuesta" }],
  "preguntasGuia": ["2-3 preguntas que le ayuden a profundizar"],
  "ortografia": ["errores de escritura concretos, si hay (máx. 5)"],
  "animo": "frase corta y motivadora"
}`,
      temperature: 0.3
    })
    res.json(r)
  } catch (err) { errorIA(res, err, 'BORRADOR') }
}

module.exports = {
  chat,
  calificarEntrega, calificarActividad,
  generarRubrica, generarActividad, generarQuiz,
  herramienta, listarRecursos, guardarRecurso, eliminarRecurso,
  insights, redactarMensaje, resumenForo,
  tutor, getConversacion, borrarConversacion, rutaAprendizaje, flashcards, practica, revisarBorrador,
}
