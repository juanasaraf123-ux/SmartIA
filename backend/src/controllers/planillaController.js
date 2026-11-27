const prisma = require('../utils/prisma')
const { materiaDelProfesor, actividadDelProfesor } = require('../utils/permisos')
const { notificarCalificacion } = require('../utils/calificador')
const { redondear } = require('../utils/ai')

// Planilla completa de una materia: estudiantes × (actividades + quizzes)
const getPlanilla = async (req, res) => {
  try {
    const materia = await materiaDelProfesor(req.params.materiaId, req.usuario.id, {
      inscripciones: { include: { estudiante: { select: { id: true, nombre: true, email: true } } } },
      actividades: { orderBy: { fechaLimite: 'asc' }, include: { entregas: true } },
      quizzes: { orderBy: { createdAt: 'asc' }, include: { intentos: true } }
    })
    if (!materia) return res.status(403).json({ message: 'Sin permiso' })

    const ahora = new Date()
    const columnas = [
      ...materia.actividades.map(a => ({ key: 'a' + a.id, id: a.id, tipo: 'actividad', titulo: a.titulo, fechaLimite: a.fechaLimite, peso: a.peso ?? 1, vencida: new Date(a.fechaLimite) < ahora, tieneRubrica: Array.isArray(a.rubrica) && a.rubrica.length > 0 })),
      ...materia.quizzes.map(q => ({ key: 'q' + q.id, id: q.id, tipo: 'quiz', titulo: q.titulo, fechaLimite: q.fechaLimite, peso: 1, vencida: q.fechaLimite ? new Date(q.fechaLimite) < ahora : false }))
    ]

    const filas = materia.inscripciones
      .map(({ estudiante }) => {
        const celdas = {}
        let suma = 0, pesos = 0
        for (const a of materia.actividades) {
          const e = a.entregas.find(x => x.estudianteId === estudiante.id)
          celdas['a' + a.id] = {
            entregaId: e?.id ?? null,
            entregado: !!e?.entregado,
            calificacion: e?.calificacion ?? null,
            calificadoPorIA: !!e?.calificadoPorIA,
            sugerenciaIA: e?.calificacion == null && e?.analisisIA?.nota != null ? e.analisisIA.nota : null,
            retroalimentacion: e?.retroalimentacion ?? null,
          }
          const peso = a.peso ?? 1
          if (e?.calificacion != null) { suma += e.calificacion * peso; pesos += peso }
          else if (!e?.entregado && new Date(a.fechaLimite) < ahora) { pesos += peso } // vencida sin entregar cuenta como 0
        }
        for (const q of materia.quizzes) {
          const i = q.intentos.find(x => x.estudianteId === estudiante.id)
          celdas['q' + q.id] = { calificacion: i?.nota ?? null, entregado: !!i, intentos: i?.intentos ?? 0 }
          if (i) { suma += i.nota; pesos += 1 }
        }
        return { estudiante, celdas, promedio: pesos ? redondear(suma / pesos) : null }
      })
      .sort((a, b) => a.estudiante.nombre.localeCompare(b.estudiante.nombre))

    const proms = filas.map(f => f.promedio).filter(p => p != null)
    res.json({
      materia: { id: materia.id, nombre: materia.nombre, icono: materia.icono, grado: materia.grado.nombre, periodo: materia.grado.periodo.nombre },
      columnas,
      filas,
      promedioCurso: proms.length ? redondear(proms.reduce((s, p) => s + p, 0) / proms.length) : null
    })
  } catch (err) {
    console.error('ERROR PLANILLA:', err)
    res.status(500).json({ message: 'Error obteniendo planilla', error: err.message })
  }
}

// Guardar/editar nota y retroalimentación desde la planilla o el calificador
const guardarNota = async (req, res) => {
  try {
    const { actividadId, estudianteId, calificacion, retroalimentacion, desdeIA = false } = req.body
    const actividad = await actividadDelProfesor(actividadId, req.usuario.id)
    if (!actividad) return res.status(403).json({ message: 'Sin permiso' })

    const borrar = calificacion === null || calificacion === ''
    const nota = borrar ? null : parseFloat(calificacion)
    if (!borrar && (isNaN(nota) || nota < 0 || nota > 10)) return res.status(400).json({ message: 'La nota debe estar entre 0 y 10' })

    const inscrito = await prisma.inscripcion.findUnique({
      where: { estudianteId_materiaId: { estudianteId: parseInt(estudianteId), materiaId: actividad.materiaId } }
    })
    if (!inscrito) return res.status(400).json({ message: 'El estudiante no está inscrito en esta materia' })

    const data = {
      calificacion: nota,
      calificadoPorIA: !!desdeIA && !borrar,
      calificadoEn: borrar ? null : new Date(),
      ...(retroalimentacion !== undefined ? { retroalimentacion: retroalimentacion || null } : {})
    }
    const entrega = await prisma.entrega.upsert({
      where: { estudianteId_actividadId: { estudianteId: parseInt(estudianteId), actividadId: actividad.id } },
      update: data,
      create: { ...data, estudianteId: parseInt(estudianteId), actividadId: actividad.id, entregado: false }
    })
    if (!borrar) await notificarCalificacion(entrega.estudianteId, actividad, nota)
    res.json({ message: 'Nota guardada', entrega })
  } catch (err) {
    console.error('ERROR GUARDAR NOTA:', err)
    res.status(500).json({ message: 'Error guardando nota', error: err.message })
  }
}

// Aprobar en bloque las sugerencias de la IA de una actividad
const aprobarSugerencias = async (req, res) => {
  try {
    const actividad = await actividadDelProfesor(req.params.actividadId, req.usuario.id)
    if (!actividad) return res.status(403).json({ message: 'Sin permiso' })
    const { entregaIds } = req.body
    const entregas = await prisma.entrega.findMany({
      where: { actividadId: actividad.id, calificacion: null, entregado: true, ...(Array.isArray(entregaIds) ? { id: { in: entregaIds.map(Number) } } : {}) }
    })
    let aprobadas = 0
    for (const e of entregas) {
      const nota = e.analisisIA?.nota
      if (nota == null) continue
      await prisma.entrega.update({
        where: { id: e.id },
        data: { calificacion: nota, retroalimentacion: e.analisisIA.retroalimentacion || null, calificadoPorIA: true, calificadoEn: new Date() }
      })
      await notificarCalificacion(e.estudianteId, actividad, nota)
      aprobadas++
    }
    res.json({ aprobadas })
  } catch (err) {
    res.status(500).json({ message: 'Error aprobando sugerencias', error: err.message })
  }
}

// Peso de la actividad en el promedio y rúbrica
const configurarActividad = async (req, res) => {
  try {
    const actividad = await actividadDelProfesor(req.params.actividadId, req.usuario.id)
    if (!actividad) return res.status(403).json({ message: 'Sin permiso' })
    const { peso, rubrica } = req.body
    const data = {}
    if (peso !== undefined) {
      const p = parseFloat(peso)
      if (isNaN(p) || p <= 0 || p > 10) return res.status(400).json({ message: 'El peso debe estar entre 0.1 y 10' })
      data.peso = p
    }
    if (rubrica !== undefined) {
      if (rubrica !== null && !Array.isArray(rubrica)) return res.status(400).json({ message: 'Rúbrica inválida' })
      data.rubrica = rubrica === null ? null : rubrica.filter(c => c.criterio).map(c => ({ criterio: String(c.criterio), descripcion: String(c.descripcion || ''), puntos: Number(c.puntos) || 1 }))
    }
    const act = await prisma.actividad.update({ where: { id: actividad.id }, data })
    res.json(act)
  } catch (err) {
    res.status(500).json({ message: 'Error configurando actividad', error: err.message })
  }
}

// Entregas de una actividad para el calificador (con análisis IA)
const getEntregasActividad = async (req, res) => {
  try {
    const actividad = await actividadDelProfesor(req.params.actividadId, req.usuario.id)
    if (!actividad) return res.status(403).json({ message: 'Sin permiso' })
    const full = await prisma.actividad.findUnique({
      where: { id: actividad.id },
      include: {
        contenidos: true,
        entregas: { include: { estudiante: { select: { id: true, nombre: true, email: true } } }, orderBy: { id: 'asc' } }
      }
    })
    res.json(full)
  } catch (err) {
    res.status(500).json({ message: 'Error obteniendo entregas', error: err.message })
  }
}

module.exports = { getPlanilla, guardarNota, aprobarSugerencias, configurarActividad, getEntregasActividad }
