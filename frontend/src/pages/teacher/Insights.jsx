import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../../components/Layout'
import { iaPro, comunicacionService, errorMsg } from '../../services/api'
import { useMateriasProfesor } from '../../hooks/useMaterias'
import SelectorMateria from '../../components/ia/SelectorMateria'
import { PageHeader, Card, Boton, PensandoIA, Vacio, Badge, NotaChip, Modal, useToast, Campo } from '../../components/ui'

const NIVEL = { alto: ['rojo', '🔴 Riesgo alto'], medio: ['ambar', '🟠 Riesgo medio'], bajo: ['azul', '🟡 Atención'] }

function Gauge({ valor = 0 }) {
  const v = Math.max(0, Math.min(100, valor))
  const color = v >= 75 ? '#34D399' : v >= 50 ? '#FBBF24' : '#F87171'
  const r = 52, c = 2 * Math.PI * r
  return (
    <div className="relative w-36 h-36">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <circle cx="60" cy="60" r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
        <circle cx="60" cy="60" r={r} stroke={color} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black" style={{ color }}>{v}</span>
        <span className="text-[10px] uppercase tracking-wider" style={{ color: '#A1A1AA' }}>salud</span>
      </div>
    </div>
  )
}

export default function Insights() {
  const navigate = useNavigate()
  const toast = useToast()
  const { materias, materiaId, setMateriaId, materia } = useMateriasProfesor()
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [mensaje, setMensaje] = useState(null) // { estudianteId, nombre, texto }
  const [redactando, setRedactando] = useState(false)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    try { const c = JSON.parse(localStorage.getItem('insights_' + materiaId) || 'null'); setDatos(c) } catch { setDatos(null) }
  }, [materiaId])

  const analizar = async () => {
    setCargando(true)
    try {
      const r = await iaPro.insights(materiaId)
      const d = { ...r.data, fecha: new Date().toISOString() }
      setDatos(d); localStorage.setItem('insights_' + materiaId, JSON.stringify(d))
      if (r.data.message) toast(r.data.message)
    } catch (e) { toast(errorMsg(e, 'No se pudo analizar el grupo'), 'error') }
    finally { setCargando(false) }
  }

  const abrirMensaje = async (alerta) => {
    setMensaje({ estudianteId: alerta.estudianteId, nombre: alerta.nombre, texto: '' })
    setRedactando(true)
    try {
      const r = await iaPro.redactarMensaje({ estudiante: alerta.nombre, intencion: 'Acercarme al estudiante porque ' + alerta.motivo + '. Quiero motivarlo y ofrecerle ayuda concreta: ' + alerta.accion, tono: 'cálido, cercano y motivador' })
      setMensaje(m => m && { ...m, texto: r.data.texto })
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setRedactando(false) }
  }

  const enviar = async () => {
    setEnviando(true)
    try {
      await comunicacionService.enviar({ destinatarioId: mensaje.estudianteId, texto: mensaje.texto, materiaId })
      toast('Mensaje enviado a ' + mensaje.nombre); setMensaje(null)
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setEnviando(false) }
  }

  const a = datos?.analisis
  const statsPorId = Object.fromEntries((datos?.stats || []).map(s => [s.id, s]))

  return (
    <Layout rol="PROFESOR">
      <div className="max-w-6xl mx-auto">
        <PageHeader ia icono="🔭" titulo="Insights IA" subtitulo="Detecta a tiempo qué estudiantes necesitan ayuda, qué temas reforzar y qué hacer la próxima semana."
          acciones={<>
            <SelectorMateria materias={materias} value={materiaId} onChange={setMateriaId} />
            <Boton variante="ia" cargando={cargando} disabled={!materiaId} onClick={analizar}>✨ {datos ? 'Actualizar análisis' : 'Analizar grupo'}</Boton>
          </>} />

        {cargando ? <Card className="p-6"><PensandoIA texto={'Analizando a ' + (materia?.estudiantes || '') + ' estudiantes de ' + (materia?.nombre || '') + '...'} lineas={6} /></Card>
          : !a ? (
            <Card ia className="p-2">
              <Vacio icono="🔭" titulo="Descubre cómo va tu grupo" texto="La IA cruza notas, entregas, tendencias y los errores frecuentes detectados al calificar para darte un diagnóstico accionable."
                accion={<Boton variante="ia" tam="lg" disabled={!materiaId} onClick={analizar}>✨ Analizar {materia?.nombre || 'grupo'}</Boton>} />
            </Card>
          ) : (
            <div className="space-y-5 es-pop">
              <Card ia className="p-6 flex items-center gap-6 flex-wrap">
                <Gauge valor={a.salud} />
                <div className="flex-1 min-w-[260px]">
                  <p className="text-xs uppercase tracking-wider font-bold" style={{ color: '#F0ABFC' }}>Diagnóstico del grupo</p>
                  <p className="text-white mt-1 leading-relaxed">{a.resumen}</p>
                  {datos.fecha && <p className="text-[11px] mt-2" style={{ color: '#71717A' }}>Actualizado {new Date(datos.fecha).toLocaleString('es-CO')}</p>}
                </div>
              </Card>

              <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5">
                <div>
                  <p className="text-sm font-bold text-white mb-3">🚨 Estudiantes que necesitan atención ({a.alertas?.length || 0})</p>
                  {!a.alertas?.length ? <Card className="p-6 text-center text-sm" style={{ color: '#34D399' }}>🎉 Nadie en riesgo por ahora</Card> : (
                    <div className="space-y-3">
                      {a.alertas.map((al, i) => {
                        const s = statsPorId[al.estudianteId]
                        const [color, etiqueta] = NIVEL[al.nivel] || NIVEL.bajo
                        return (
                          <Card key={i} className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-full flex items-center justify-center font-black flex-shrink-0" style={{ background: 'rgba(239,68,68,0.15)', color: '#FCA5A5' }}>{al.nombre?.charAt(0)}</div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="font-bold text-white">{al.nombre}</p>
                                  <Badge color={color}>{etiqueta}</Badge>
                                  {s && <NotaChip nota={s.promedio} />}
                                  {s?.faltantes > 0 && <Badge color="rojo">{s.faltantes} sin entregar</Badge>}
                                  {s?.tendencia < 0 && <Badge color="ambar">↘ {s.tendencia}</Badge>}
                                </div>
                                <p className="text-sm mt-1.5" style={{ color: '#D1D5DB' }}>{al.motivo}</p>
                                <p className="text-sm mt-1.5" style={{ color: '#C4B5FD' }}>👉 {al.accion}</p>
                                <div className="flex gap-2 mt-3">
                                  <Boton variante="ia" tam="sm" disabled={!al.estudianteId} onClick={() => abrirMensaje(al)}>✉️ Escribirle (IA redacta)</Boton>
                                  <Boton variante="fantasma" tam="sm" onClick={() => navigate('/profesor/planilla?materia=' + materiaId)}>Ver notas</Boton>
                                </div>
                              </div>
                            </div>
                          </Card>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <Card className="p-5">
                    <p className="text-sm font-bold text-white mb-2">🎯 Recomendaciones para esta semana</p>
                    {a.recomendaciones?.map((r, i) => <p key={i} className="text-sm mb-2" style={{ color: '#D1D5DB' }}><span style={{ color: '#F0ABFC' }}>{i + 1}.</span> {r}</p>)}
                  </Card>
                  {a.temasDebiles?.length > 0 && (
                    <Card className="p-5">
                      <p className="text-sm font-bold text-white mb-2">🧱 Temas a reforzar</p>
                      <div className="flex gap-2 flex-wrap">{a.temasDebiles.map((t, i) => <Badge key={i} color="ambar">{t}</Badge>)}</div>
                      <Boton variante="secundario" tam="sm" className="mt-3" onClick={() => navigate('/profesor/estudio')}>🪄 Crear material de refuerzo</Boton>
                    </Card>
                  )}
                  {a.destacados?.length > 0 && (
                    <Card className="p-5">
                      <p className="text-sm font-bold text-white mb-2">🌟 Destacados</p>
                      {a.destacados.map((d, i) => <p key={i} className="text-sm mb-1.5" style={{ color: '#D1D5DB' }}><b className="text-white">{d.nombre}</b> — {d.motivo}</p>)}
                    </Card>
                  )}
                </div>
              </div>

              {datos.stats?.length > 0 && (
                <Card className="overflow-hidden">
                  <p className="text-sm font-bold text-white px-5 py-3" style={{ borderBottom: '1px solid rgba(124,58,237,0.15)' }}>📋 Datos usados en el análisis</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr style={{ color: '#A78BFA', fontSize: 11, textTransform: 'uppercase' }}>
                        <th className="text-left px-5 py-2">Estudiante</th><th className="px-3">Promedio</th><th className="px-3">Entregadas</th><th className="px-3">Sin entregar</th><th className="px-3">Tendencia</th>
                      </tr></thead>
                      <tbody>
                        {[...datos.stats].sort((x, y) => (x.promedio ?? 11) - (y.promedio ?? 11)).map(s => (
                          <tr key={s.id} style={{ borderTop: '1px solid rgba(124,58,237,0.1)' }}>
                            <td className="px-5 py-2 text-white">{s.nombre}</td>
                            <td className="text-center"><NotaChip nota={s.promedio} /></td>
                            <td className="text-center" style={{ color: '#D1D5DB' }}>{s.entregadas}</td>
                            <td className="text-center" style={{ color: s.faltantes ? '#F87171' : '#71717A' }}>{s.faltantes}</td>
                            <td className="text-center" style={{ color: s.tendencia > 0 ? '#34D399' : s.tendencia < 0 ? '#F87171' : '#71717A' }}>{s.tendencia > 0 ? '↗ +' + s.tendencia : s.tendencia < 0 ? '↘ ' + s.tendencia : '→'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </div>
          )}
      </div>

      <Modal abierto={!!mensaje} onCerrar={() => setMensaje(null)} titulo={'Mensaje para ' + (mensaje?.nombre || '')} ancho={540}
        pie={<><Boton variante="fantasma" onClick={() => setMensaje(null)}>Cancelar</Boton><Boton cargando={enviando} disabled={!mensaje?.texto?.trim()} onClick={enviar}>Enviar mensaje</Boton></>}>
        {redactando ? <PensandoIA texto="Redactando un mensaje cercano..." lineas={3} /> : (
          <Campo label="Mensaje (puedes editarlo)" ayuda="Le llegará como mensaje directo y notificación.">
            <textarea className="es-input" rows={7} value={mensaje?.texto || ''} onChange={e => setMensaje(m => ({ ...m, texto: e.target.value }))} />
          </Campo>
        )}
      </Modal>
    </Layout>
  )
}
