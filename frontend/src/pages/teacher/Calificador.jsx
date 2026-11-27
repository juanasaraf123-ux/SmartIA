import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../../components/Layout'
import { academicService, planillaService, iaPro, errorMsg } from '../../services/api'
import { useMateriasProfesor } from '../../hooks/useMaterias'
import SelectorMateria from '../../components/ia/SelectorMateria'
import RubricaEditor from '../../components/ia/RubricaEditor'
import AnalisisIA from '../../components/ia/AnalisisIA'
import { PageHeader, Card, Boton, Spinner, Vacio, NotaChip, Badge, useToast, fmtFecha, Modal } from '../../components/ui'

export default function Calificador() {
  const navigate = useNavigate()
  const toast = useToast()
  const { materias, materiaId, setMateriaId, materia } = useMateriasProfesor()
  const [actividades, setActividades] = useState([])
  const [actividadId, setActividadId] = useState(() => parseInt(new URLSearchParams(window.location.search).get('actividad')) || null)
  const [detalle, setDetalle] = useState(null)
  const [entregaSel, setEntregaSel] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [lote, setLote] = useState(null) // { procesadas, total }
  const [guardando, setGuardando] = useState(false)
  const [rubrica, setRubrica] = useState([])
  const [verRubrica, setVerRubrica] = useState(false)
  const [filtro, setFiltro] = useState('pendientes')

  const cargarActividades = async () => {
    if (!materiaId) return
    try {
      const r = await academicService.getActividades(materiaId)
      const lista = (r.data || []).filter(a => !a.soloForo)
      setActividades(lista)
      if (!lista.some(a => a.id === actividadId)) setActividadId(lista.find(a => a.entregas.some(e => e.entregado && e.calificacion == null))?.id || lista[0]?.id || null)
    } catch (e) { toast(errorMsg(e), 'error') }
  }
  useEffect(() => { cargarActividades() }, [materiaId])

  const cargarDetalle = async (silencioso = false) => {
    if (!actividadId) { setDetalle(null); return }
    if (!silencioso) setCargando(true)
    try {
      const r = await planillaService.entregas(actividadId)
      setDetalle(r.data)
      setRubrica(r.data.rubrica || [])
      setEntregaSel(sel => sel ? r.data.entregas.find(e => e.id === sel.id) || null : null)
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setCargando(false) }
  }
  useEffect(() => { setEntregaSel(null); cargarDetalle() }, [actividadId])

  const entregas = useMemo(() => {
    const todas = (detalle?.entregas || []).filter(e => e.entregado)
    if (filtro === 'pendientes') return todas.filter(e => e.calificacion == null)
    if (filtro === 'calificadas') return todas.filter(e => e.calificacion != null)
    return todas
  }, [detalle, filtro])

  const stats = useMemo(() => {
    const e = detalle?.entregas || []
    return {
      total: e.length,
      entregadas: e.filter(x => x.entregado).length,
      pendientes: e.filter(x => x.entregado && x.calificacion == null).length,
      conSugerencia: e.filter(x => x.entregado && x.calificacion == null && x.analisisIA?.nota != null).length,
      sinAnalisis: e.filter(x => x.entregado && x.calificacion == null && !x.analisisIA).length,
    }
  }, [detalle])

  const calificarTodas = async () => {
    setLote({ procesadas: 0, total: stats.pendientes })
    try {
      const r = await iaPro.calificarActividad(actividadId, { aplicar: false })
      toast(`La IA analizó ${r.data.procesadas} de ${r.data.total} entregas. Revisa y aprueba.`, 'ia')
      await cargarDetalle(true)
    } catch (e) { toast(errorMsg(e, 'No se pudo completar el análisis'), 'error') }
    finally { setLote(null) }
  }

  const aprobarTodas = async () => {
    try {
      const r = await planillaService.aprobarIA(actividadId)
      toast(r.data.aprobadas + ' notas pasaron a la planilla y los estudiantes fueron notificados', 'ia')
      await Promise.all([cargarDetalle(true), cargarActividades()])
    } catch (e) { toast(errorMsg(e), 'error') }
  }

  const guardarRubrica = async () => {
    try {
      await planillaService.configurar(actividadId, { rubrica: rubrica.length ? rubrica : null })
      toast('Rúbrica guardada'); setVerRubrica(false); cargarDetalle(true)
    } catch (e) { toast(errorMsg(e), 'error') }
  }

  const guardarNota = async (nota, retro, desdeIA) => {
    setGuardando(true)
    try {
      await planillaService.guardarNota({ actividadId, estudianteId: entregaSel.estudianteId, calificacion: nota, retroalimentacion: retro, desdeIA })
      toast('Nota guardada en la planilla · ' + entregaSel.estudiante.nombre + ' fue notificado')
      // pasar a la siguiente pendiente
      const siguientes = (detalle.entregas || []).filter(e => e.entregado && e.calificacion == null && e.id !== entregaSel.id)
      await cargarDetalle(true)
      cargarActividades()
      if (filtro === 'pendientes') setEntregaSel(siguientes[0] || null)
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setGuardando(false) }
  }

  const act = actividades.find(a => a.id === actividadId)

  return (
    <Layout rol="PROFESOR">
      <div className="max-w-[1400px] mx-auto">
        <PageHeader ia icono="🧑‍⚖️" titulo="Calificador IA" subtitulo="La IA lee cada entrega, la evalúa con tu rúbrica y te propone nota y retroalimentación. Tú apruebas con un clic."
          acciones={<SelectorMateria materias={materias} value={materiaId} onChange={id => { setMateriaId(id); setActividadId(null) }} />} />

        {!materias.length ? (
          <Card><Vacio icono="📚" titulo="Aún no tienes materias" accion={<Boton onClick={() => navigate('/profesor/cursos')}>Ir a Mis Cursos</Boton>} /></Card>
        ) : !actividades.length ? (
          <Card><Vacio icono="📝" titulo="Esta materia no tiene actividades" texto="Crea una actividad (puedes generarla con IA en Mis Cursos)." /></Card>
        ) : (
          <div className="grid lg:grid-cols-[320px_minmax(0,1fr)] gap-5">
            {/* Columna izquierda: actividades */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: '#C4B5FD' }}>Actividades de {materia?.nombre}</p>
              {actividades.map(a => {
                const pend = a.entregas.filter(e => e.entregado && e.calificacion == null).length
                const ent = a.entregas.filter(e => e.entregado).length
                const sel = a.id === actividadId
                return (
                  <button key={a.id} onClick={() => setActividadId(a.id)} className="w-full text-left p-3.5 rounded-2xl transition-all"
                    style={{ background: sel ? 'linear-gradient(135deg,rgba(124,58,237,0.35),rgba(219,39,119,0.18))' : '#1C1535', border: '1px solid ' + (sel ? 'rgba(236,72,153,0.5)' : 'rgba(124,58,237,0.18)') }}>
                    <p className="font-semibold text-white text-sm truncate">{a.titulo}</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-[11px]" style={{ color: '#A1A1AA' }}>⏰ {fmtFecha(a.fechaLimite)}</span>
                      <span className="text-[11px]" style={{ color: '#A1A1AA' }}>📬 {ent}/{a.entregas.length}</span>
                      {pend > 0 ? <Badge color="rosa">{pend} por calificar</Badge> : ent > 0 && <Badge color="verde">Al día</Badge>}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Columna derecha */}
            <div className="min-w-0">
              {cargando || !detalle ? <Spinner /> : (
                <div className="space-y-4">
                  <Card className="p-5">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="min-w-0">
                        <h2 className="text-lg font-black text-white">{detalle.titulo}</h2>
                        {detalle.descripcion && <p className="text-sm mt-1" style={{ color: 'rgba(209,213,219,0.75)' }}>{detalle.descripcion}</p>}
                        <div className="flex gap-2 mt-2 flex-wrap">
                          <Badge color={detalle.rubrica?.length ? 'verde' : 'ambar'}>{detalle.rubrica?.length ? '📐 Rúbrica de ' + detalle.rubrica.length + ' criterios' : '📐 Rúbrica general'}</Badge>
                          <Badge color="morado">📬 {stats.entregadas}/{stats.total} entregaron</Badge>
                          {stats.conSugerencia > 0 && <Badge color="rosa">✨ {stats.conSugerencia} sugerencias listas</Badge>}
                        </div>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <Boton variante="secundario" tam="sm" onClick={() => setVerRubrica(true)}>📐 Rúbrica</Boton>
                        {stats.pendientes > 0 && <Boton variante="ia" tam="sm" cargando={!!lote} onClick={calificarTodas}>✨ Analizar {stats.sinAnalisis > 0 ? stats.sinAnalisis + ' nuevas' : 'todas otra vez'}</Boton>}
                        {stats.conSugerencia > 0 && <Boton variante="exito" tam="sm" onClick={aprobarTodas}>✅ Aprobar {stats.conSugerencia}</Boton>}
                      </div>
                    </div>
                    {lote && (
                      <div className="mt-4 rounded-xl p-3" style={{ background: 'rgba(219,39,119,0.1)', border: '1px solid rgba(236,72,153,0.3)' }}>
                        <p className="text-sm text-white font-semibold">✨ La IA está calificando {lote.total} entregas...</p>
                        <div className="es-shimmer mt-2" style={{ height: 8 }} />
                        <p className="text-xs mt-1" style={{ color: '#F9A8D4' }}>Esto toma unos segundos por entrega. Puedes esperar aquí.</p>
                      </div>
                    )}
                  </Card>

                  <div className="grid xl:grid-cols-[280px_minmax(0,1fr)] gap-4">
                    {/* Lista de entregas */}
                    <div>
                      <div className="flex gap-1 mb-2 text-xs">
                        {[['pendientes', 'Por calificar'], ['calificadas', 'Calificadas'], ['todas', 'Todas']].map(([id, l]) => (
                          <button key={id} onClick={() => setFiltro(id)} className="px-2.5 py-1 rounded-lg font-semibold"
                            style={filtro === id ? { background: '#7C3AED', color: '#fff' } : { color: '#A78BFA', background: 'rgba(124,58,237,0.1)' }}>{l}</button>
                        ))}
                      </div>
                      <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
                        {!entregas.length && <Card className="p-6 text-center text-sm" style={{ color: '#A1A1AA' }}>{filtro === 'pendientes' ? '🎉 Nada pendiente' : 'Sin entregas'}</Card>}
                        {entregas.map(e => {
                          const sel = entregaSel?.id === e.id
                          return (
                            <button key={e.id} onClick={() => setEntregaSel(e)} className="w-full text-left p-3 rounded-xl flex items-center gap-3 transition-all"
                              style={{ background: sel ? 'rgba(124,58,237,0.28)' : '#1C1535', border: '1px solid ' + (sel ? 'rgba(167,139,250,0.6)' : 'rgba(124,58,237,0.15)') }}>
                              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0" style={{ background: 'rgba(124,58,237,0.2)', color: '#C4B5FD' }}>{e.estudiante.nombre.charAt(0)}</div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-white truncate">{e.estudiante.nombre}</p>
                                <p className="text-[11px]" style={{ color: '#71717A' }}>{e.fechaEntrega ? fmtFecha(e.fechaEntrega, true) : 'Entregada'}{e.archivoUrl ? ' · 📎' : ''}</p>
                              </div>
                              {e.calificacion != null ? <NotaChip nota={e.calificacion} />
                                : e.analisisIA?.nota != null ? <span className="text-[11px] font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(219,39,119,0.18)', color: '#F9A8D4' }}>✨ {e.analisisIA.nota}</span>
                                : e.analisisIA?.alertas?.length ? <span>🚩</span> : <span className="text-[11px]" style={{ color: '#71717A' }}>nuevo</span>}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Detalle de entrega */}
                    <div className="min-w-0">
                      {!entregaSel ? (
                        <Card><Vacio icono="👈" titulo="Elige una entrega" texto="Verás lo que escribió el estudiante y el análisis de la IA criterio por criterio." /></Card>
                      ) : (
                        <div className="space-y-4 es-pop" key={entregaSel.id}>
                          <Card className="p-5">
                            <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                              <p className="font-bold text-white">📄 Entrega de {entregaSel.estudiante.nombre}</p>
                              <Boton variante="fantasma" tam="sm" onClick={() => navigate('/profesor/mensajes?con=' + entregaSel.estudianteId)}>✉️ Escribirle</Boton>
                            </div>
                            {entregaSel.texto && <div className="rounded-xl p-4 text-sm whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto" style={{ background: 'rgba(0,0,0,0.25)', color: '#E5E7EB' }}>{entregaSel.texto}</div>}
                            {entregaSel.archivoUrl && (
                              <a href={entregaSel.archivoUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl p-3 mt-3" style={{ background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.3)' }}>
                                <span className="text-xl">📎</span><span className="text-sm font-semibold" style={{ color: '#C4B5FD' }}>{entregaSel.archivoNombre || 'Archivo adjunto'}</span>
                              </a>
                            )}
                            {!entregaSel.texto && !entregaSel.archivoUrl && <p className="text-sm" style={{ color: '#A1A1AA' }}>Sin contenido.</p>}
                          </Card>
                          <AnalisisIA entrega={entregaSel} onGuardar={guardarNota} guardando={guardando} onAnalizado={() => cargarDetalle(true)} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <Modal abierto={verRubrica} onCerrar={() => setVerRubrica(false)} titulo={'Rúbrica · ' + (act?.titulo || '')} ancho={760}
        pie={<><Boton variante="fantasma" onClick={() => setVerRubrica(false)}>Cancelar</Boton><Boton onClick={guardarRubrica}>Guardar rúbrica</Boton></>}>
        <RubricaEditor value={rubrica} onChange={setRubrica} titulo={detalle?.titulo} descripcion={detalle?.descripcion} materia={materia?.nombre} grado={materia?.grado} />
      </Modal>
    </Layout>
  )
}
