import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../../components/Layout'
import { planillaService, errorMsg } from '../../services/api'
import { useMateriasProfesor } from '../../hooks/useMaterias'
import SelectorMateria from '../../components/ia/SelectorMateria'
import { PageHeader, Card, Boton, Spinner, Vacio, NotaChip, colorNota, useToast, descargarArchivo, fmtFecha, Modal, Campo } from '../../components/ui'

export default function Planilla() {
  const navigate = useNavigate()
  const toast = useToast()
  const { materias, materiaId, setMateriaId, loading: cargandoMaterias } = useMateriasProfesor()
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [editando, setEditando] = useState(null) // { key, estudianteId, valor }
  const [aprobando, setAprobando] = useState(false)
  const [pesoModal, setPesoModal] = useState(null)
  const [orden, setOrden] = useState('nombre')

  const cargar = async (silencioso = false) => {
    if (!materiaId) return
    if (!silencioso) setCargando(true)
    try { setDatos((await planillaService.get(materiaId)).data) }
    catch (e) { toast(errorMsg(e, 'No se pudo cargar la planilla'), 'error') }
    finally { setCargando(false) }
  }
  useEffect(() => { cargar() }, [materiaId])

  const sugerencias = useMemo(() => {
    if (!datos) return []
    const lista = []
    datos.filas.forEach(f => datos.columnas.forEach(c => {
      const cel = f.celdas[c.key]
      if (c.tipo === 'actividad' && cel?.sugerenciaIA != null) lista.push({ actividadId: c.id, entregaId: cel.entregaId })
    }))
    return lista
  }, [datos])

  const filas = useMemo(() => {
    if (!datos) return []
    const f = [...datos.filas]
    if (orden === 'promedio') f.sort((a, b) => (b.promedio ?? -1) - (a.promedio ?? -1))
    if (orden === 'riesgo') f.sort((a, b) => (a.promedio ?? 11) - (b.promedio ?? 11))
    return f
  }, [datos, orden])

  const guardar = async (actividadId, estudianteId, valor, desdeIA = false) => {
    const limpio = valor === '' || valor == null ? null : parseFloat(String(valor).replace(',', '.'))
    if (limpio != null && (isNaN(limpio) || limpio < 0 || limpio > 10)) { toast('La nota debe estar entre 0 y 10', 'error'); return }
    try {
      await planillaService.guardarNota({ actividadId, estudianteId, calificacion: limpio, desdeIA })
      await cargar(true)
    } catch (e) { toast(errorMsg(e, 'No se pudo guardar'), 'error') }
  }

  const aprobarTodas = async () => {
    setAprobando(true)
    try {
      const porActividad = [...new Set(sugerencias.map(s => s.actividadId))]
      let total = 0
      for (const id of porActividad) total += (await planillaService.aprobarIA(id)).data.aprobadas
      toast(total + ' notas sugeridas por la IA pasaron a la planilla', 'ia')
      await cargar(true)
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setAprobando(false) }
  }

  const exportar = () => {
    if (!datos) return
    const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
    const enc = ['Estudiante', 'Email', ...datos.columnas.map(c => c.titulo + (c.tipo === 'quiz' ? ' (quiz)' : '') + (c.peso !== 1 ? ' x' + c.peso : '')), 'Promedio']
    const lineas = datos.filas.map(f => [f.estudiante.nombre, f.estudiante.email, ...datos.columnas.map(c => f.celdas[c.key]?.calificacion ?? ''), f.promedio ?? ''])
    const csv = '﻿' + [enc, ...lineas].map(l => l.map(esc).join(';')).join('\n')
    descargarArchivo('Planilla - ' + datos.materia.nombre + ' - ' + datos.materia.grado + '.csv', csv, 'text/csv;charset=utf-8')
    toast('Planilla exportada (ábrela con Excel o Google Sheets)')
  }

  const guardarPeso = async () => {
    try {
      await planillaService.configurar(pesoModal.id, { peso: pesoModal.peso })
      setPesoModal(null); await cargar(true); toast('Peso actualizado')
    } catch (e) { toast(errorMsg(e), 'error') }
  }

  const aprobados = datos ? datos.filas.filter(f => f.promedio != null && f.promedio >= 6).length : 0
  const conNota = datos ? datos.filas.filter(f => f.promedio != null).length : 0

  return (
    <Layout rol="PROFESOR">
      <div className="max-w-[1400px] mx-auto">
        <PageHeader icono="📒" titulo="Planilla de notas" subtitulo="Todas las notas del curso en un solo lugar. Edita directo en la celda; la IA te deja sugerencias listas para aprobar."
          acciones={<>
            <SelectorMateria materias={materias} value={materiaId} onChange={setMateriaId} />
            <Boton variante="secundario" onClick={exportar} disabled={!datos}>⬇️ Exportar Excel</Boton>
            <Boton variante="fantasma" onClick={() => window.print()} disabled={!datos}>🖨️</Boton>
          </>} />

        {cargandoMaterias || cargando ? <Spinner texto="Cargando planilla..." /> : !materias.length ? (
          <Card><Vacio icono="📚" titulo="Aún no tienes materias" texto="Crea un periodo, un grado y una materia para empezar." accion={<Boton onClick={() => navigate('/profesor/cursos')}>Ir a Mis Cursos</Boton>} /></Card>
        ) : datos && (
          <>
            {/* Resumen */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              {[
                { l: 'Promedio del curso', v: datos.promedioCurso ?? '—', c: colorNota(datos.promedioCurso), i: '📊' },
                { l: 'Estudiantes', v: datos.filas.length, c: '#C4B5FD', i: '🎓' },
                { l: 'Aprobando (≥ 6)', v: conNota ? Math.round(aprobados / conNota * 100) + '%' : '—', c: '#34D399', i: '✅' },
                { l: 'Sugerencias IA listas', v: sugerencias.length, c: '#F0ABFC', i: '✨' },
              ].map(s => (
                <Card key={s.l} className="p-4">
                  <p className="text-xs" style={{ color: 'rgba(156,163,175,0.85)' }}>{s.i} {s.l}</p>
                  <p className="text-2xl font-black mt-1" style={{ color: s.c }}>{s.v}</p>
                </Card>
              ))}
            </div>

            {sugerencias.length > 0 && (
              <Card ia className="p-4 mb-5 flex items-center gap-4 flex-wrap no-print">
                <span className="text-2xl">✨</span>
                <div className="flex-1 min-w-[220px]">
                  <p className="font-bold text-white">La IA ya revisó {sugerencias.length} entrega{sugerencias.length !== 1 && 's'}</p>
                  <p className="text-xs" style={{ color: 'rgba(209,213,219,0.75)' }}>Las notas sugeridas aparecen en rosado. Haz clic en una para aceptarla, o revísalas en detalle en el calificador.</p>
                </div>
                <Boton variante="secundario" onClick={() => navigate('/profesor/calificar?materia=' + materiaId)}>🔍 Revisar en detalle</Boton>
                <Boton variante="ia" cargando={aprobando} onClick={aprobarTodas}>Aprobar todas</Boton>
              </Card>
            )}

            {!datos.filas.length ? (
              <Card><Vacio icono="🎓" titulo="Sin estudiantes inscritos" texto="Comparte la clave de matrícula de la materia con tus estudiantes." /></Card>
            ) : !datos.columnas.length ? (
              <Card><Vacio icono="📝" titulo="Sin actividades todavía" texto="Cuando crees actividades o quizzes aparecerán como columnas." /></Card>
            ) : (
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 no-print" style={{ borderBottom: '1px solid rgba(124,58,237,0.15)' }}>
                  <p className="text-sm font-bold text-white">{datos.materia.icono} {datos.materia.nombre} · {datos.materia.grado} <span style={{ color: '#A1A1AA', fontWeight: 400 }}>· {datos.materia.periodo}</span></p>
                  <div className="flex gap-1 text-xs">
                    {[['nombre', 'A-Z'], ['promedio', 'Mejores'], ['riesgo', 'En riesgo']].map(([id, l]) => (
                      <button key={id} onClick={() => setOrden(id)} className="px-3 py-1 rounded-lg font-semibold"
                        style={orden === id ? { background: '#7C3AED', color: '#fff' } : { color: '#A78BFA', background: 'rgba(124,58,237,0.1)' }}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                      <tr>
                        <th className="text-left px-4 py-3 sticky left-0 z-10" style={{ background: '#211A3D', minWidth: 210, color: '#C4B5FD', fontSize: 11, textTransform: 'uppercase' }}>Estudiante</th>
                        {datos.columnas.map(c => (
                          <th key={c.key} className="px-2 py-2 text-center align-bottom" style={{ background: '#211A3D', minWidth: 112, maxWidth: 140 }}>
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] px-1.5 rounded" style={{ background: c.tipo === 'quiz' ? 'rgba(59,130,246,0.2)' : 'rgba(124,58,237,0.2)', color: c.tipo === 'quiz' ? '#93C5FD' : '#C4B5FD' }}>{c.tipo === 'quiz' ? 'QUIZ' : 'ACTIVIDAD'}</span>
                              <span className="text-xs font-semibold text-white leading-tight line-clamp-2" title={c.titulo}>{c.titulo}</span>
                              <span className="text-[10px]" style={{ color: '#71717A' }}>{fmtFecha(c.fechaLimite)}</span>
                              {c.tipo === 'actividad' && (
                                <div className="flex gap-1 no-print">
                                  <button title="Peso en el promedio" onClick={() => setPesoModal({ id: c.id, titulo: c.titulo, peso: c.peso })} className="text-[10px] px-1.5 rounded" style={{ color: '#A78BFA', background: 'rgba(124,58,237,0.12)' }}>×{c.peso}</button>
                                  <button title="Calificar con IA" onClick={() => navigate('/profesor/calificar?materia=' + materiaId + '&actividad=' + c.id)} className="text-[10px] px-1.5 rounded" style={{ color: '#F0ABFC', background: 'rgba(219,39,119,0.15)' }}>✨ IA</button>
                                </div>
                              )}
                            </div>
                          </th>
                        ))}
                        <th className="px-4 py-3 text-center sticky right-0" style={{ background: '#211A3D', color: '#C4B5FD', fontSize: 11, textTransform: 'uppercase', minWidth: 110 }}>Promedio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.map((f, idx) => (
                        <tr key={f.estudiante.id} style={{ background: idx % 2 ? 'rgba(255,255,255,0.015)' : 'transparent' }}>
                          <td className="px-4 py-2.5 sticky left-0 z-10" style={{ background: '#1C1535', borderTop: '1px solid rgba(124,58,237,0.1)' }}>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0" style={{ background: 'rgba(124,58,237,0.2)', color: '#C4B5FD' }}>{f.estudiante.nombre.charAt(0)}</div>
                              <div className="min-w-0">
                                <p className="font-semibold text-white truncate">{f.estudiante.nombre}</p>
                                <button className="text-[11px] no-print" style={{ color: '#A78BFA' }} onClick={() => navigate('/profesor/mensajes?con=' + f.estudiante.id)}>✉️ Escribirle</button>
                              </div>
                            </div>
                          </td>
                          {datos.columnas.map(c => {
                            const cel = f.celdas[c.key] || {}
                            const editandoEsta = editando?.key === c.key && editando?.estudianteId === f.estudiante.id
                            return (
                              <td key={c.key} className="px-2 py-2 text-center" style={{ borderTop: '1px solid rgba(124,58,237,0.1)' }}>
                                {c.tipo === 'quiz' ? (
                                  cel.calificacion != null ? <NotaChip nota={cel.calificacion} /> : <span className="text-xs" style={{ color: '#52525B' }}>{c.vencida ? 'No presentó' : '—'}</span>
                                ) : editandoEsta ? (
                                  <input autoFocus type="number" min="0" max="10" step="0.1" defaultValue={cel.calificacion ?? ''}
                                    className="es-input text-center font-bold" style={{ width: 72, padding: '5px 6px' }}
                                    onBlur={e => { const v = e.target.value; setEditando(null); if (String(v) !== String(cel.calificacion ?? '')) guardar(c.id, f.estudiante.id, v) }}
                                    onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') setEditando(null) }} />
                                ) : (
                                  <div className="flex flex-col items-center gap-0.5">
                                    <button onClick={() => setEditando({ key: c.key, estudianteId: f.estudiante.id })} title="Clic para editar" className="hover:scale-105 transition-transform">
                                      {cel.calificacion != null ? <NotaChip nota={cel.calificacion} />
                                        : <span className="text-xs px-2 py-1 rounded-lg" style={{ color: cel.entregado ? '#C4B5FD' : c.vencida ? '#F87171' : '#52525B', background: cel.entregado ? 'rgba(124,58,237,0.12)' : 'transparent' }}>
                                          {cel.entregado ? 'Por calificar' : c.vencida ? 'No entregó' : '—'}
                                        </span>}
                                    </button>
                                    {cel.sugerenciaIA != null && (
                                      <button title="Aceptar nota sugerida por la IA" onClick={() => guardar(c.id, f.estudiante.id, cel.sugerenciaIA, true)}
                                        className="text-[10px] font-bold px-1.5 py-0.5 rounded no-print" style={{ background: 'rgba(219,39,119,0.18)', color: '#F9A8D4', border: '1px dashed rgba(236,72,153,0.5)' }}>
                                        ✨ {cel.sugerenciaIA} ✓
                                      </button>
                                    )}
                                    {cel.calificadoPorIA && cel.calificacion != null && <span className="text-[9px]" style={{ color: '#A78BFA' }}>con IA</span>}
                                  </div>
                                )}
                              </td>
                            )
                          })}
                          <td className="px-4 py-2 text-center sticky right-0" style={{ background: '#1C1535', borderTop: '1px solid rgba(124,58,237,0.1)' }}>
                            <NotaChip nota={f.promedio} />
                            {f.promedio != null && (
                              <div className="h-1 rounded-full mt-1.5 mx-auto" style={{ width: 60, background: 'rgba(255,255,255,0.08)' }}>
                                <div className="h-1 rounded-full" style={{ width: (f.promedio * 10) + '%', background: colorNota(f.promedio) }} />
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] px-4 py-3 no-print" style={{ color: '#71717A', borderTop: '1px solid rgba(124,58,237,0.1)' }}>
                  El promedio es ponderado por el peso de cada actividad. Las actividades vencidas sin entregar cuentan como 0. Escala 0–10, aprobación desde 6.
                </p>
              </Card>
            )}
          </>
        )}
      </div>

      <Modal abierto={!!pesoModal} onCerrar={() => setPesoModal(null)} titulo="Peso en el promedio" ancho={420}
        pie={<><Boton variante="fantasma" onClick={() => setPesoModal(null)}>Cancelar</Boton><Boton onClick={guardarPeso}>Guardar</Boton></>}>
        <Campo label={pesoModal?.titulo} ayuda="Ej: 2 hace que esta actividad cuente el doble que las demás.">
          <input type="number" min="0.1" max="10" step="0.5" className="es-input" value={pesoModal?.peso ?? 1} onChange={e => setPesoModal(p => ({ ...p, peso: e.target.value }))} />
        </Campo>
      </Modal>
    </Layout>
  )
}
