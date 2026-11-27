import { useEffect, useState } from 'react'
import Layout from '../../components/Layout'
import { iaPro, quizService, academicService, errorMsg } from '../../services/api'
import { useMateriasProfesor } from '../../hooks/useMaterias'
import { useProfesor } from '../../context/ProfesorContext'
import SelectorMateria from '../../components/ia/SelectorMateria'
import RubricaEditor from '../../components/ia/RubricaEditor'
import { PageHeader, Card, Boton, Markdown, PensandoIA, Tabs, Campo, Vacio, Badge, useToast, copiar, descargarArchivo, fmtFecha, Modal } from '../../components/ui'
import { toBogotaISO } from '../../utils/dates'

const GRADO = { k: 'grado', l: 'Grado / nivel', ph: 'Ej: 7°, Décimo, Universidad' }
const HERRAMIENTAS = [
  { id: 'plan_clase', icono: '🗓️', nombre: 'Plan de clase', desc: 'Clase completa con momentos, tiempos y evaluación', cat: 'Planear', campos: [{ k: 'tema', l: 'Tema', ph: 'Ej: Fracciones equivalentes', req: true }, GRADO, { k: 'duracion', l: 'Duración', ph: '60 minutos' }, { k: 'objetivo', l: 'Objetivo (opcional)', area: true }] },
  { id: 'unidad', icono: '🧩', nombre: 'Unidad didáctica', desc: 'Secuencia de varias sesiones conectadas', cat: 'Planear', campos: [{ k: 'tema', l: 'Tema', req: true }, GRADO, { k: 'sesiones', l: 'Número de sesiones', ph: '4' }] },
  { id: 'actividad', icono: '📝', nombre: 'Actividad evaluable', desc: 'Actividad + rúbrica, lista para publicar', cat: 'Evaluar', estructurada: true, campos: [{ k: 'tema', l: 'Tema', req: true }, GRADO, { k: 'tipo', l: 'Tipo', opciones: ['taller', 'ensayo', 'proyecto', 'laboratorio', 'estudio de caso', 'mapa conceptual', 'exposición'] }, { k: 'enfoque', l: 'Enfoque (opcional)', area: true, ph: 'Ej: que conecte con el contexto rural de la región' }] },
  { id: 'quiz', icono: '❓', nombre: 'Quiz automático', desc: 'Preguntas con respuestas, publicables en un clic', cat: 'Evaluar', estructurada: true, campos: [{ k: 'tema', l: 'Tema', ph: 'Ej: Revolución francesa' }, GRADO, { k: 'cantidad', l: 'Preguntas', opciones: ['5', '8', '10', '15'] }, { k: 'dificultad', l: 'Dificultad', opciones: ['fácil', 'media', 'difícil'] }, { k: 'texto', l: 'O pega un texto base (opcional)', area: true, ph: 'La IA hará preguntas sobre este material' }] },
  { id: 'examen', icono: '📄', nombre: 'Examen imprimible', desc: 'Varios tipos de pregunta + clave de respuestas', cat: 'Evaluar', campos: [{ k: 'tema', l: 'Tema', req: true }, GRADO, { k: 'cantidad', l: 'Preguntas', ph: '10' }] },
  { id: 'rubrica', icono: '📐', nombre: 'Rúbrica', desc: 'Criterios claros que suman 10 puntos', cat: 'Evaluar', estructurada: true, campos: [{ k: 'titulo', l: 'Actividad a evaluar', req: true }, { k: 'descripcion', l: 'Descripción', area: true }, GRADO] },
  { id: 'lectura', icono: '📚', nombre: 'Lectura nivelada', desc: 'Texto original + preguntas de comprensión', cat: 'Crear material', campos: [{ k: 'tema', l: 'Tema', req: true }, GRADO, { k: 'nivel', l: 'Nivel lector', opciones: ['básico', 'intermedio', 'avanzado'] }, { k: 'extension', l: 'Palabras', ph: '350' }] },
  { id: 'explicar', icono: '💡', nombre: 'Explicar de 3 formas', desc: 'Analogía, ejemplo resuelto e historia', cat: 'Crear material', campos: [{ k: 'tema', l: 'Tema difícil', req: true }, GRADO] },
  { id: 'gamificacion', icono: '🎮', nombre: 'Gamificar un tema', desc: 'Narrativa, retos, puntos e insignias', cat: 'Crear material', campos: [{ k: 'tema', l: 'Tema', req: true }, GRADO] },
  { id: 'debate', icono: '💬', nombre: 'Preguntas para foro', desc: 'Detonadores de pensamiento crítico', cat: 'Crear material', campos: [{ k: 'tema', l: 'Tema', req: true }, GRADO] },
  { id: 'adaptacion', icono: '♿', nombre: 'Adaptar para NEE', desc: 'Ajustes razonables con enfoque DUA', cat: 'Inclusión', campos: [{ k: 'necesidad', l: 'Necesidad', opciones: ['TDAH', 'Dislexia', 'Discapacidad visual baja visión', 'Discapacidad auditiva', 'Trastorno del espectro autista', 'Discapacidad intelectual leve', 'Altas capacidades', 'Estudiante que aprende español'] }, { k: 'contenido', l: 'Material o instrucciones a adaptar', area: true, req: true, filas: 7 }] },
  { id: 'comunicado', icono: '📨', nombre: 'Comunicado', desc: 'Para padres, estudiantes o directivos', cat: 'Comunicar', campos: [{ k: 'destinatario', l: 'Para', opciones: ['padres de familia', 'estudiantes', 'coordinación académica', 'un acudiente en particular'] }, { k: 'motivo', l: 'Motivo', req: true, ph: 'Ej: bajo rendimiento, salida pedagógica, felicitación' }, { k: 'detalles', l: 'Detalles', area: true }, { k: 'tono', l: 'Tono', opciones: ['cordial y profesional', 'cálido y cercano', 'formal', 'firme pero respetuoso'] }] },
  { id: 'informe', icono: '🧾', nombre: 'Observación de boletín', desc: 'Comentario de desempeño por estudiante', cat: 'Comunicar', campos: [{ k: 'estudiante', l: 'Estudiante' }, { k: 'datos', l: 'Notas y observaciones', area: true, req: true, ph: 'Ej: promedio 6.2, participa poco, mejoró en el último mes, le cuesta la lectura crítica' }] },
]
const CATEGORIAS = ['Todas', 'Planear', 'Evaluar', 'Crear material', 'Inclusión', 'Comunicar']

export default function EstudioIA() {
  const toast = useToast()
  const [tab, setTab] = useState('herramientas')
  const [cat, setCat] = useState('Todas')
  const [herr, setHerr] = useState(null)
  const [campos, setCampos] = useState({})
  const [cargando, setCargando] = useState(false)
  const [resultado, setResultado] = useState(null) // { tipo: 'md'|'quiz'|'actividad'|'rubrica', ... }
  const [biblioteca, setBiblioteca] = useState([])
  const [recursoVer, setRecursoVer] = useState(null)
  const [publicar, setPublicar] = useState(null)

  const cargarBiblioteca = async () => { try { setBiblioteca((await iaPro.recursos()).data) } catch {} }
  useEffect(() => { cargarBiblioteca() }, [])

  const abrir = h => {
    setHerr(h); setResultado(null)
    const ini = {}
    h.campos.forEach(c => { if (c.opciones) ini[c.k] = c.opciones[0] })
    setCampos(ini)
  }

  const faltan = herr?.campos.some(c => c.req && !campos[c.k]?.trim()) || (herr?.id === 'quiz' && !campos.tema?.trim() && !campos.texto?.trim())

  const generar = async () => {
    setCargando(true); setResultado(null)
    try {
      if (herr.id === 'quiz') {
        const r = await iaPro.quiz(campos)
        setResultado({ tipo: 'quiz', ...r.data })
      } else if (herr.id === 'actividad') {
        const r = await iaPro.actividad(campos)
        setResultado({ tipo: 'actividad', ...r.data })
      } else if (herr.id === 'rubrica') {
        const r = await iaPro.rubrica(campos)
        setResultado({ tipo: 'rubrica', titulo: campos.titulo, rubrica: r.data.rubrica })
      } else {
        const r = await iaPro.herramienta(herr.id, campos)
        setResultado({ tipo: 'md', contenido: r.data.contenido })
      }
    } catch (e) { toast(errorMsg(e, 'La IA no pudo generar el recurso'), 'error') }
    finally { setCargando(false) }
  }

  const comoMarkdown = () => {
    if (!resultado) return ''
    if (resultado.tipo === 'md') return resultado.contenido
    if (resultado.tipo === 'quiz') return '# ' + resultado.titulo + '\n\n' + resultado.preguntas.map((p, i) => `**${i + 1}. ${p.texto}**\n\n${p.opciones.map((o, j) => `${j === p.correcta ? '✅' : '◻️'} ${String.fromCharCode(97 + j)}) ${o}`).join('\n\n')}\n\n> ${p.explicacion || ''}`).join('\n\n')
    if (resultado.tipo === 'rubrica') return '# Rúbrica: ' + resultado.titulo + '\n\n| Criterio | Descripción | Puntos |\n|---|---|---|\n' + resultado.rubrica.map(c => `| ${c.criterio} | ${c.descripcion} | ${c.puntos} |`).join('\n')
    if (resultado.tipo === 'actividad') return `# ${resultado.titulo}\n\n${resultado.descripcion}\n\n## Instrucciones\n\n${resultado.instrucciones}\n\n**Duración:** ${resultado.duracionMinutos || '—'} min\n\n## Rúbrica\n\n| Criterio | Descripción | Puntos |\n|---|---|---|\n` + (resultado.rubrica || []).map(c => `| ${c.criterio} | ${c.descripcion} | ${c.puntos} |`).join('\n')
    return ''
  }

  const titulo = () => resultado?.titulo || (herr?.nombre + ': ' + (campos.tema || campos.motivo || campos.estudiante || campos.necesidad || ''))

  const guardar = async () => {
    try {
      await iaPro.guardarRecurso({ tipo: herr.id, titulo: titulo(), contenido: comoMarkdown(), datos: resultado.tipo !== 'md' ? resultado : null })
      toast('Guardado en tu biblioteca'); cargarBiblioteca()
    } catch (e) { toast(errorMsg(e), 'error') }
  }

  const herramientasVisibles = HERRAMIENTAS.filter(h => cat === 'Todas' || h.cat === cat)

  return (
    <Layout rol="PROFESOR">
      <div className="max-w-6xl mx-auto">
        <PageHeader ia icono="🪄" titulo="Estudio IA" subtitulo="Tu asistente pedagógico: planea, evalúa, adapta y comunica en segundos. Todo lo que generes se puede publicar, imprimir o guardar."
          acciones={<Tabs activa={tab} onCambiar={setTab} tabs={[{ id: 'herramientas', label: 'Herramientas', icono: '🧰' }, { id: 'biblioteca', label: 'Mi biblioteca', icono: '📂', badge: biblioteca.length || null }]} />} />

        {tab === 'biblioteca' ? (
          !biblioteca.length ? <Card><Vacio icono="📂" titulo="Tu biblioteca está vacía" texto="Guarda aquí los planes, quizzes y materiales que generes para reutilizarlos." /></Card> : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {biblioteca.map(r => {
                const h = HERRAMIENTAS.find(x => x.id === r.tipo)
                return (
                  <Card key={r.id} hover className="p-4 cursor-pointer" onClick={() => setRecursoVer(r)}>
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{h?.icono || '📄'}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-white text-sm line-clamp-2">{r.titulo}</p>
                        <p className="text-xs mt-1" style={{ color: '#71717A' }}>{h?.nombre || r.tipo} · {fmtFecha(r.createdAt)}</p>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )
        ) : !herr ? (
          <>
            <div className="flex gap-2 flex-wrap mb-4">
              {CATEGORIAS.map(c => (
                <button key={c} onClick={() => setCat(c)} className="px-3.5 py-1.5 rounded-full text-xs font-semibold"
                  style={cat === c ? { background: '#7C3AED', color: '#fff' } : { color: '#C4B5FD', background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)' }}>{c}</button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {herramientasVisibles.map(h => (
                <Card key={h.id} hover className="p-5 cursor-pointer group" onClick={() => abrir(h)}>
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-110 transition-transform" style={{ background: 'linear-gradient(135deg,rgba(124,58,237,0.3),rgba(219,39,119,0.2))' }}>{h.icono}</div>
                    <div>
                      <p className="font-bold text-white">{h.nombre}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'rgba(209,213,219,0.7)' }}>{h.desc}</p>
                      <div className="mt-2 flex gap-1.5"><Badge color="gris">{h.cat}</Badge>{h.estructurada && <Badge color="rosa">Publicable</Badge>}</div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <div className="grid lg:grid-cols-[360px_minmax(0,1fr)] gap-5">
            <Card className="p-5 h-fit lg:sticky lg:top-24">
              <button onClick={() => { setHerr(null); setResultado(null) }} className="text-xs mb-3" style={{ color: '#A78BFA' }}>← Todas las herramientas</button>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">{herr.icono}</span>
                <div><p className="font-black text-white">{herr.nombre}</p><p className="text-xs" style={{ color: '#A1A1AA' }}>{herr.desc}</p></div>
              </div>
              <div className="space-y-3">
                {herr.campos.map(c => (
                  <Campo key={c.k} label={c.l + (c.req ? ' *' : '')}>
                    {c.opciones ? (
                      <select className="es-input" value={campos[c.k] || ''} onChange={e => setCampos(p => ({ ...p, [c.k]: e.target.value }))}>
                        {c.opciones.map(o => <option key={o}>{o}</option>)}
                      </select>
                    ) : c.area ? (
                      <textarea className="es-input resize-none" rows={c.filas || 3} placeholder={c.ph} value={campos[c.k] || ''} onChange={e => setCampos(p => ({ ...p, [c.k]: e.target.value }))} />
                    ) : (
                      <input className="es-input" placeholder={c.ph} value={campos[c.k] || ''} onChange={e => setCampos(p => ({ ...p, [c.k]: e.target.value }))} />
                    )}
                  </Campo>
                ))}
                <Boton variante="ia" tam="lg" className="w-full" cargando={cargando} disabled={faltan} onClick={generar}>✨ Generar</Boton>
              </div>
            </Card>

            <div className="min-w-0">
              {cargando ? <Card className="p-6"><PensandoIA texto={'Creando ' + herr.nombre.toLowerCase() + '...'} lineas={7} /></Card>
                : !resultado ? <Card><Vacio icono="✨" titulo="Tu recurso aparecerá aquí" texto="Completa los campos y presiona Generar. Puedes regenerar cuantas veces quieras." /></Card>
                  : (
                    <Card ia className="p-6 es-pop">
                      <div className="flex justify-end gap-2 flex-wrap mb-4 no-print">
                        {resultado.tipo === 'quiz' && <Boton variante="ia" tam="sm" onClick={() => setPublicar({ tipo: 'quiz' })}>🚀 Publicar quiz</Boton>}
                        {resultado.tipo === 'actividad' && <Boton variante="ia" tam="sm" onClick={() => setPublicar({ tipo: 'actividad' })}>🚀 Publicar actividad</Boton>}
                        <Boton variante="secundario" tam="sm" onClick={guardar}>💾 Guardar</Boton>
                        <Boton variante="secundario" tam="sm" onClick={async () => toast(await copiar(comoMarkdown()) ? 'Copiado' : 'No se pudo copiar')}>📋 Copiar</Boton>
                        <Boton variante="secundario" tam="sm" onClick={() => descargarArchivo(titulo().slice(0, 60) + '.md', comoMarkdown())}>⬇️</Boton>
                        <Boton variante="secundario" tam="sm" onClick={() => window.print()}>🖨️</Boton>
                        <Boton variante="fantasma" tam="sm" onClick={generar}>🔄 Otra versión</Boton>
                      </div>
                      {resultado.tipo === 'md' && <Markdown>{resultado.contenido}</Markdown>}
                      {resultado.tipo === 'quiz' && <VistaQuiz quiz={resultado} onChange={q => setResultado({ ...resultado, ...q })} />}
                      {resultado.tipo === 'actividad' && <VistaActividad act={resultado} onChange={a => setResultado({ ...resultado, ...a })} />}
                      {resultado.tipo === 'rubrica' && <RubricaEditor value={resultado.rubrica} onChange={rubrica => setResultado({ ...resultado, rubrica })} titulo={resultado.titulo} compacto />}
                    </Card>
                  )}
            </div>
          </div>
        )}
      </div>

      <Modal abierto={!!recursoVer} onCerrar={() => setRecursoVer(null)} titulo={recursoVer?.titulo} ancho={860}
        pie={<>
          <Boton variante="peligro" onClick={async () => { await iaPro.eliminarRecurso(recursoVer.id); setRecursoVer(null); cargarBiblioteca(); toast('Recurso eliminado') }}>Eliminar</Boton>
          <Boton variante="secundario" onClick={async () => toast(await copiar(recursoVer.contenido) ? 'Copiado' : 'No se pudo copiar')}>📋 Copiar</Boton>
          <Boton variante="secundario" onClick={() => descargarArchivo(recursoVer.titulo.slice(0, 60) + '.md', recursoVer.contenido)}>⬇️ Descargar</Boton>
        </>}>
        {recursoVer && <Markdown>{recursoVer.contenido}</Markdown>}
      </Modal>

      {publicar && <ModalPublicar tipo={publicar.tipo} recurso={resultado} onCerrar={() => setPublicar(null)} />}
    </Layout>
  )
}

function VistaQuiz({ quiz, onChange }) {
  return (
    <div className="space-y-4">
      <input className="es-input text-lg font-bold" value={quiz.titulo} onChange={e => onChange({ titulo: e.target.value })} />
      {quiz.preguntas.map((p, i) => (
        <div key={i} className="rounded-xl p-4" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(124,58,237,0.15)' }}>
          <div className="flex justify-between gap-2">
            <p className="font-semibold text-white text-sm">{i + 1}. {p.texto}</p>
            <button className="text-red-400 text-xs" onClick={() => onChange({ preguntas: quiz.preguntas.filter((_, j) => j !== i) })}>Quitar</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2 mt-3">
            {p.opciones.map((o, j) => (
              <button key={j} onClick={() => onChange({ preguntas: quiz.preguntas.map((x, k) => k === i ? { ...x, correcta: j } : x) })}
                className="text-left text-sm px-3 py-2 rounded-lg" title="Marcar como correcta"
                style={j === p.correcta ? { background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.4)', color: '#6EE7B7' } : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#D1D5DB' }}>
                {j === p.correcta ? '✅ ' : ''}{o}
              </button>
            ))}
          </div>
          {p.explicacion && <p className="text-xs mt-2" style={{ color: '#A1A1AA' }}>💡 {p.explicacion}</p>}
        </div>
      ))}
    </div>
  )
}

function VistaActividad({ act, onChange }) {
  return (
    <div className="space-y-4">
      <Campo label="Título"><input className="es-input font-bold" value={act.titulo} onChange={e => onChange({ titulo: e.target.value })} /></Campo>
      <Campo label="Descripción"><textarea className="es-input resize-none" rows={2} value={act.descripcion} onChange={e => onChange({ descripcion: e.target.value })} /></Campo>
      <Campo label={'Instrucciones' + (act.duracionMinutos ? ' · ' + act.duracionMinutos + ' min aprox.' : '')}><textarea className="es-input" rows={8} value={act.instrucciones} onChange={e => onChange({ instrucciones: e.target.value })} /></Campo>
      <RubricaEditor value={act.rubrica || []} onChange={rubrica => onChange({ rubrica })} titulo={act.titulo} descripcion={act.descripcion} compacto />
    </div>
  )
}

function ModalPublicar({ tipo, recurso, onCerrar }) {
  const toast = useToast()
  const { cargarEstructura } = useProfesor()
  const { materias, materiaId, setMateriaId } = useMateriasProfesor()
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaLimite, setFechaLimite] = useState('')
  const [enviando, setEnviando] = useState(false)

  const publicar = async () => {
    setEnviando(true)
    try {
      if (tipo === 'quiz') {
        await quizService.crearQuiz({ materiaId, titulo: recurso.titulo, preguntas: recurso.preguntas, fechaInicio: toBogotaISO(fechaInicio), fechaLimite: toBogotaISO(fechaLimite) })
      } else {
        await academicService.crearActividad({
          materiaId, titulo: recurso.titulo, descripcion: recurso.descripcion,
          fechaInicio: toBogotaISO(fechaInicio), fechaLimite: toBogotaISO(fechaLimite),
          rubrica: recurso.rubrica,
          contenidos: recurso.instrucciones ? [{ tipo: 'explicacion', label: 'Instrucciones', icon: '📋', texto: recurso.instrucciones }] : []
        })
        cargarEstructura()
      }
      toast((tipo === 'quiz' ? 'Quiz' : 'Actividad') + ' publicada. Tus estudiantes ya fueron notificados.', 'ia')
      onCerrar()
    } catch (e) { toast(errorMsg(e, 'No se pudo publicar'), 'error') }
    finally { setEnviando(false) }
  }

  return (
    <Modal abierto onCerrar={onCerrar} titulo={'Publicar ' + (tipo === 'quiz' ? 'quiz' : 'actividad')} ancho={480}
      pie={<><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton variante="ia" cargando={enviando} disabled={!materiaId || (tipo === 'actividad' && !fechaLimite)} onClick={publicar}>🚀 Publicar</Boton></>}>
      <div className="space-y-4">
        <Campo label="Materia"><SelectorMateria materias={materias} value={materiaId} onChange={setMateriaId} ancho="100%" /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Disponible desde"><input type="datetime-local" className="es-input" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} /></Campo>
          <Campo label={'Fecha límite' + (tipo === 'actividad' ? ' *' : '')}><input type="datetime-local" className="es-input" value={fechaLimite} onChange={e => setFechaLimite(e.target.value)} /></Campo>
        </div>
      </div>
    </Modal>
  )
}
