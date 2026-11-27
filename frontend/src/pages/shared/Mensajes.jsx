import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Layout from '../../components/Layout'
import { useAuth } from '../../context/AuthContext'
import { comunicacionService, iaPro, errorMsg } from '../../services/api'
import { useMateriasProfesor } from '../../hooks/useMaterias'
import SelectorMateria from '../../components/ia/SelectorMateria'
import { PageHeader, Card, Boton, Vacio, Badge, Tabs, Modal, Campo, useToast, fmtFecha, Spinner } from '../../components/ui'

const PLANTILLAS_PROF = [
  '¡Excelente trabajo! Se nota tu esfuerzo 👏',
  'Vi que no entregaste la última actividad. ¿Todo bien? ¿Necesitas ayuda?',
  'Te espero en el horario de asesoría para repasar el tema.',
]
const PLANTILLAS_EST = [
  'Profe, tengo una duda sobre la última actividad.',
  '¿Podría explicarme mi nota, por favor?',
  '¿Puedo entregar la actividad un poco más tarde?',
]

export default function Mensajes() {
  const { usuario } = useAuth()
  const esProf = usuario?.rol === 'PROFESOR'
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') === 'anuncios' ? 'anuncios' : 'chats')

  return (
    <Layout rol={usuario?.rol}>
      <div className="max-w-6xl mx-auto">
        <PageHeader icono="💬" titulo="Mensajes" subtitulo={esProf ? 'Comunícate con cada estudiante o con todo el grupo. La IA te ayuda a escribir con el tono justo.' : 'Habla directamente con tus profesores y entérate de los anuncios.'}
          acciones={<Tabs activa={tab} onCambiar={t => { setTab(t); setParams(t === 'anuncios' ? { tab: 'anuncios' } : {}) }} tabs={[{ id: 'chats', label: 'Chats', icono: '💬' }, { id: 'anuncios', label: 'Anuncios', icono: '📢' }]} />} />
        {tab === 'chats' ? <Chats esProf={esProf} conInicial={parseInt(params.get('con')) || null} /> : <Anuncios esProf={esProf} />}
      </div>
    </Layout>
  )
}

function Chats({ esProf, conInicial }) {
  const { usuario } = useAuth()
  const toast = useToast()
  const [contactos, setContactos] = useState(null)
  const [sel, setSel] = useState(conInicial)
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [buscar, setBuscar] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [mejorando, setMejorando] = useState(false)
  const [grupal, setGrupal] = useState(false)
  const finRef = useRef(null)

  const cargarContactos = async () => { try { setContactos((await comunicacionService.contactos()).data) } catch { setContactos([]) } }
  useEffect(() => { cargarContactos(); const t = setInterval(cargarContactos, 15000); return () => clearInterval(t) }, [])

  const cargarConversacion = async () => {
    if (!sel) return
    try {
      const r = await comunicacionService.conversacion(sel)
      setMensajes(prev => (prev.length === r.data.length && prev.at(-1)?.id === r.data.at(-1)?.id) ? prev : r.data)
    } catch {}
  }
  useEffect(() => {
    setMensajes([])
    if (!sel) return
    cargarConversacion().then(cargarContactos)
    const t = setInterval(cargarConversacion, 5000)
    return () => clearInterval(t)
  }, [sel])
  useEffect(() => { finRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [mensajes.length])

  const contacto = contactos?.find(c => c.usuario.id === sel)
  const filtrados = useMemo(() => (contactos || []).filter(c => !buscar || c.usuario.nombre.toLowerCase().includes(buscar.toLowerCase()) || c.materias.some(m => m.nombre.toLowerCase().includes(buscar.toLowerCase()))), [contactos, buscar])

  const enviar = async (t = texto) => {
    if (!t.trim()) return
    setEnviando(true)
    try {
      const r = await comunicacionService.enviar({ destinatarioId: sel, texto: t.trim(), materiaId: contacto?.materias?.[0]?.id })
      setMensajes(m => [...m, r.data]); setTexto(''); cargarContactos()
    } catch (e) { toast(errorMsg(e, 'No se pudo enviar'), 'error') }
    finally { setEnviando(false) }
  }

  const mejorar = async () => {
    setMejorando(true)
    try {
      const r = await iaPro.redactarMensaje({ borrador: texto, estudiante: contacto?.usuario.nombre, tono: 'cálido, claro y profesional' })
      setTexto(r.data.texto)
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setMejorando(false) }
  }

  if (contactos === null) return <Spinner />

  return (
    <>
      <Card className="overflow-hidden grid md:grid-cols-[300px_minmax(0,1fr)]" style={{ height: 'calc(100vh - 220px)', minHeight: 480 }}>
        {/* Contactos */}
        <div className="flex flex-col min-h-0" style={{ borderRight: '1px solid rgba(124,58,237,0.15)' }}>
          <div className="p-3 space-y-2" style={{ borderBottom: '1px solid rgba(124,58,237,0.15)' }}>
            <input className="es-input" style={{ padding: '8px 12px', fontSize: 13 }} placeholder={esProf ? 'Buscar estudiante o materia...' : 'Buscar profesor...'} value={buscar} onChange={e => setBuscar(e.target.value)} />
            {esProf && <Boton variante="secundario" tam="sm" className="w-full" onClick={() => setGrupal(true)}>📣 Mensaje a todo un grupo</Boton>}
          </div>
          <div className="flex-1 overflow-y-auto">
            {!filtrados.length && <p className="text-sm text-center p-6" style={{ color: '#71717A' }}>{esProf ? 'Cuando tengas estudiantes inscritos aparecerán aquí.' : 'Inscríbete en una materia para hablar con tu profesor.'}</p>}
            {filtrados.map(c => (
              <button key={c.usuario.id} onClick={() => setSel(c.usuario.id)} className="w-full text-left px-3 py-3 flex items-center gap-3 transition-colors"
                style={{ background: sel === c.usuario.id ? 'rgba(124,58,237,0.22)' : 'transparent', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                <div className="relative">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center font-black" style={{ background: esProf ? 'rgba(16,185,129,0.18)' : 'linear-gradient(135deg,#7C3AED,#A855F7)', color: esProf ? '#6EE7B7' : '#fff' }}>{c.usuario.nombre.charAt(0)}</div>
                  {c.noLeidos > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full text-[10px] font-bold flex items-center justify-center px-1 bg-pink-600 text-white">{c.noLeidos}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <p className={'text-sm truncate ' + (c.noLeidos ? 'font-bold text-white' : 'font-semibold text-gray-200')}>{c.usuario.nombre}</p>
                    {c.ultimo && <span className="text-[10px] flex-shrink-0" style={{ color: '#71717A' }}>{fmtFecha(c.ultimo.createdAt)}</span>}
                  </div>
                  <p className="text-xs truncate" style={{ color: c.noLeidos ? '#C4B5FD' : '#71717A' }}>
                    {c.ultimo ? (c.ultimo.mio ? 'Tú: ' : '') + c.ultimo.texto : c.materias.map(m => m.icono + ' ' + m.nombre).join(' · ')}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Conversación */}
        <div className="flex flex-col min-h-0">
          {!contacto ? <div className="flex-1 flex items-center justify-center"><Vacio icono="💬" titulo="Elige una conversación" texto={esProf ? 'Un mensaje a tiempo puede cambiar el rumbo de un estudiante.' : 'Tus profesores están aquí para ayudarte.'} /></div> : (
            <>
              <div className="px-5 py-3 flex items-center gap-3" style={{ borderBottom: '1px solid rgba(124,58,237,0.15)' }}>
                <div className="w-9 h-9 rounded-full flex items-center justify-center font-black" style={{ background: 'rgba(124,58,237,0.25)', color: '#C4B5FD' }}>{contacto.usuario.nombre.charAt(0)}</div>
                <div className="min-w-0">
                  <p className="font-bold text-white text-sm">{contacto.usuario.nombre}</p>
                  <div className="flex gap-1 flex-wrap">{contacto.materias.map(m => <span key={m.id} className="text-[10px]" style={{ color: '#A78BFA' }}>{m.icono} {m.nombre} · {m.grado}</span>)}</div>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
                {!mensajes.length && <p className="text-center text-sm py-8" style={{ color: '#71717A' }}>Inicia la conversación 👋</p>}
                {mensajes.map((m, i) => {
                  const mio = m.remitenteId === usuario.id
                  const nuevoDia = i === 0 || new Date(m.createdAt).toDateString() !== new Date(mensajes[i - 1].createdAt).toDateString()
                  return (
                    <div key={m.id}>
                      {nuevoDia && <p className="text-center text-[10px] my-3" style={{ color: '#71717A' }}>{new Date(m.createdAt).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}</p>}
                      <div className={'flex ' + (mio ? 'justify-end' : 'justify-start')}>
                        <div className="max-w-[75%] px-3.5 py-2 text-sm whitespace-pre-wrap" style={{
                          background: mio ? 'linear-gradient(135deg,#7C3AED,#6D28D9)' : 'rgba(255,255,255,0.07)', color: mio ? '#fff' : '#E5E7EB',
                          borderRadius: mio ? '16px 16px 4px 16px' : '16px 16px 16px 4px'
                        }}>
                          {m.texto}
                          <span className="block text-[10px] mt-1 text-right" style={{ opacity: 0.6 }}>{new Date(m.createdAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}{mio && (m.leido ? ' ✓✓' : ' ✓')}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={finRef} />
              </div>
              <div className="p-3" style={{ borderTop: '1px solid rgba(124,58,237,0.15)' }}>
                {!texto && (
                  <div className="flex gap-1.5 mb-2 overflow-x-auto no-scroll">
                    {(esProf ? PLANTILLAS_PROF : PLANTILLAS_EST).map(p => (
                      <button key={p} onClick={() => setTexto(p)} className="text-[11px] px-2.5 py-1 rounded-full whitespace-nowrap" style={{ background: 'rgba(124,58,237,0.12)', color: '#C4B5FD', border: '1px solid rgba(124,58,237,0.25)' }}>{p}</button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 items-end">
                  <textarea className="es-input resize-none" rows={texto.split('\n').length > 2 ? 4 : 2} placeholder="Escribe un mensaje..." value={texto}
                    onChange={e => setTexto(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }} />
                  {esProf && <Boton variante="ia" title="Mejorar con IA" cargando={mejorando} disabled={!texto.trim()} onClick={mejorar}>✨</Boton>}
                  <Boton cargando={enviando} disabled={!texto.trim()} onClick={() => enviar()}>Enviar</Boton>
                </div>
              </div>
            </>
          )}
        </div>
      </Card>
      {grupal && <ModalGrupal onCerrar={() => setGrupal(false)} onEnviado={cargarContactos} />}
    </>
  )
}

function ModalGrupal({ onCerrar, onEnviado }) {
  const toast = useToast()
  const { materias, materiaId, setMateriaId, materia } = useMateriasProfesor()
  const [texto, setTexto] = useState('')
  const [cargando, setCargando] = useState(false)
  const [mejorando, setMejorando] = useState(false)
  const enviar = async () => {
    setCargando(true)
    try {
      const r = await comunicacionService.grupal({ materiaId, texto })
      toast('Mensaje enviado a ' + r.data.enviados + ' estudiantes'); onEnviado?.(); onCerrar()
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setCargando(false) }
  }
  const mejorar = async () => {
    setMejorando(true)
    try { setTexto((await iaPro.redactarMensaje({ borrador: texto, estudiante: 'todo el grupo de ' + (materia?.nombre || ''), tono: 'cercano y motivador' })).data.texto) }
    catch (e) { toast(errorMsg(e), 'error') } finally { setMejorando(false) }
  }
  return (
    <Modal abierto onCerrar={onCerrar} titulo="📣 Mensaje a todo un grupo" ancho={540}
      pie={<><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton variante="ia" cargando={mejorando} disabled={!texto.trim()} onClick={mejorar}>✨ Mejorar</Boton><Boton cargando={cargando} disabled={!texto.trim() || !materiaId} onClick={enviar}>Enviar a {materia?.estudiantes ?? 0}</Boton></>}>
      <div className="space-y-3">
        <Campo label="Grupo"><SelectorMateria materias={materias} value={materiaId} onChange={setMateriaId} ancho="100%" /></Campo>
        <Campo label="Mensaje" ayuda="Cada estudiante lo recibe en su chat privado contigo."><textarea className="es-input" rows={5} value={texto} onChange={e => setTexto(e.target.value)} /></Campo>
      </div>
    </Modal>
  )
}

function Anuncios({ esProf }) {
  const toast = useToast()
  const [lista, setLista] = useState(null)
  const [nuevo, setNuevo] = useState(false)
  const cargar = async () => { try { setLista((await comunicacionService.anuncios()).data) } catch { setLista([]) } }
  useEffect(() => { cargar() }, [])

  if (lista === null) return <Spinner />
  return (
    <div className="space-y-3">
      {esProf && <div className="flex justify-end"><Boton onClick={() => setNuevo(true)}>📢 Nuevo anuncio</Boton></div>}
      {!lista.length && <Card><Vacio icono="📢" titulo="Sin anuncios" texto={esProf ? 'Publica avisos importantes para tus grupos: llegan como notificación a cada estudiante.' : 'Aquí verás los avisos de tus profesores.'} /></Card>}
      {lista.map(a => (
        <Card key={a.id} className="p-5" style={a.importante ? { borderColor: 'rgba(245,158,11,0.45)', background: 'linear-gradient(135deg,rgba(245,158,11,0.08),#1C1535 40%)' } : undefined}>
          <div className="flex items-start gap-3">
            <span className="text-2xl">{a.importante ? '📌' : '📢'}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-bold text-white">{a.titulo}</p>
                {a.importante && <Badge color="ambar">Importante</Badge>}
                <Badge color="morado">{a.materia.icono} {a.materia.nombre} · {a.materia.grado.nombre}</Badge>
              </div>
              <p className="text-sm mt-2 whitespace-pre-wrap" style={{ color: '#D1D5DB' }}>{a.texto}</p>
              <p className="text-[11px] mt-2" style={{ color: '#71717A' }}>{a.autor.nombre} · {new Date(a.createdAt).toLocaleString('es-CO')}</p>
            </div>
            {esProf && <button className="text-xs text-red-400" onClick={async () => { await comunicacionService.eliminarAnuncio(a.id); cargar(); toast('Anuncio eliminado') }}>Eliminar</button>}
          </div>
        </Card>
      ))}
      {nuevo && <ModalAnuncio onCerrar={() => setNuevo(false)} onCreado={cargar} />}
    </div>
  )
}

function ModalAnuncio({ onCerrar, onCreado }) {
  const toast = useToast()
  const { materias, materiaId, setMateriaId } = useMateriasProfesor()
  const [f, setF] = useState({ titulo: '', texto: '', importante: false })
  const [cargando, setCargando] = useState(false)
  const [mejorando, setMejorando] = useState(false)
  const publicar = async () => {
    setCargando(true)
    try { await comunicacionService.crearAnuncio({ ...f, materiaId }); toast('Anuncio publicado y notificado'); onCreado(); onCerrar() }
    catch (e) { toast(errorMsg(e), 'error') } finally { setCargando(false) }
  }
  const mejorar = async () => {
    setMejorando(true)
    try { const r = await iaPro.redactarMensaje({ borrador: f.titulo + '\n' + f.texto, estudiante: 'todo el grupo', tono: 'claro, breve y amable' }); setF(p => ({ ...p, texto: r.data.texto })) }
    catch (e) { toast(errorMsg(e), 'error') } finally { setMejorando(false) }
  }
  return (
    <Modal abierto onCerrar={onCerrar} titulo="📢 Nuevo anuncio" ancho={560}
      pie={<><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton variante="ia" cargando={mejorando} disabled={!f.texto.trim() && !f.titulo.trim()} onClick={mejorar}>✨ Redactar mejor</Boton><Boton cargando={cargando} disabled={!f.titulo.trim() || !f.texto.trim()} onClick={publicar}>Publicar</Boton></>}>
      <div className="space-y-3">
        <Campo label="Materia"><SelectorMateria materias={materias} value={materiaId} onChange={setMateriaId} ancho="100%" /></Campo>
        <Campo label="Título"><input className="es-input" value={f.titulo} onChange={e => setF(p => ({ ...p, titulo: e.target.value }))} placeholder="Ej: Cambio de fecha del examen" /></Campo>
        <Campo label="Mensaje"><textarea className="es-input" rows={5} value={f.texto} onChange={e => setF(p => ({ ...p, texto: e.target.value }))} /></Campo>
        <label className="flex items-center gap-2 text-sm" style={{ color: '#D1D5DB' }}><input type="checkbox" checked={f.importante} onChange={e => setF(p => ({ ...p, importante: e.target.checked }))} /> 📌 Marcar como importante (aparece primero)</label>
      </div>
    </Modal>
  )
}
