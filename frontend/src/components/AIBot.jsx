import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { iaPro, errorMsg } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Markdown } from './ui'

const SUGERENCIAS = {
  PROFESOR: [
    { t: 'Dame 3 ideas para iniciar una clase de forma motivadora', i: '💡' },
    { t: '¿Cómo califico más rápido con la IA?', i: '⚡' },
    { t: 'Redacta un mensaje para un estudiante que no entrega tareas', i: '✉️' },
    { t: 'Dame estrategias para un grupo con bajo rendimiento', i: '📉' },
  ],
  ESTUDIANTE: [
    { t: '¿Cómo me organizo para estudiar esta semana?', i: '🗓️' },
    { t: 'Dame técnicas para memorizar mejor', i: '🧠' },
    { t: '¿Cómo mejoro mi nota en una materia?', i: '📈' },
    { t: 'Tengo una duda de un tema, ¿me ayudas?', i: '🙋' },
  ],
}

const ATAJOS = {
  PROFESOR: [['🧑‍⚖️ Calificar', '/profesor/calificar'], ['🪄 Crear material', '/profesor/estudio'], ['🔭 Ver riesgos', '/profesor/insights']],
  ESTUDIANTE: [['🧠 Tutor', '/estudiante/aprende'], ['🗺️ Mi ruta', '/estudiante/aprende?tab=ruta'], ['🎯 Practicar', '/estudiante/aprende?tab=practica']],
}

export default function AIBot() {
  const { usuario } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState(() => { try { return JSON.parse(sessionStorage.getItem('aibot_msgs') || '[]') } catch { return [] } })
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef(null)
  const rol = usuario?.rol === 'PROFESOR' ? 'PROFESOR' : 'ESTUDIANTE'
  const nombre = usuario?.nombre?.split(' ')[0]

  useEffect(() => { sessionStorage.setItem('aibot_msgs', JSON.stringify(msgs.slice(-30))) }, [msgs])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, open, loading])

  const enviar = async (txt = input) => {
    if (!txt.trim() || loading) return
    const historial = msgs.map(m => ({ role: m.de === 'yo' ? 'user' : 'assistant', content: m.texto }))
    setMsgs(p => [...p, { de: 'yo', texto: txt.trim() }])
    setInput(''); setLoading(true)
    try {
      const r = await iaPro.chat({ mensaje: txt.trim(), historial, pagina: location.pathname })
      setMsgs(p => [...p, { de: 'ia', texto: r.data.respuesta }])
    } catch (e) {
      setMsgs(p => [...p, { de: 'ia', texto: '⚠️ ' + errorMsg(e, 'Hubo un error. Intenta de nuevo.'), error: true }])
    } finally { setLoading(false) }
  }

  // El tutor de estudiantes ya es un chat completo: no duplicamos la burbuja ahí
  if (location.pathname.startsWith('/estudiante/aprende') || location.pathname.endsWith('/mensajes')) return null

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex flex-col es-pop" style={{ width: 400, maxWidth: 'calc(100vw - 40px)', height: 560, maxHeight: 'calc(100vh - 130px)', background: '#140E2A', borderRadius: 22, border: '1px solid rgba(167,139,250,0.3)', boxShadow: '0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(219,39,119,0.15)' }}>
          <div className="flex items-center gap-3 px-4 py-3" style={{ background: 'linear-gradient(135deg,#4C1D95,#7C3AED 60%,#DB2777)', borderRadius: '22px 22px 0 0' }}>
            <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-lg">🤖</div>
            <div className="flex-1">
              <p className="text-white font-bold text-sm leading-none">EduSmart IA</p>
              <div className="flex items-center gap-1 mt-1">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                <p className="text-purple-100 text-[11px]">{rol === 'PROFESOR' ? 'Copiloto docente' : 'Asistente de estudio'} · en línea</p>
              </div>
            </div>
            {msgs.length > 0 && <button onClick={() => setMsgs([])} title="Nueva conversación" className="text-white/70 hover:text-white text-sm">↺</button>}
            <button onClick={() => setOpen(false)} className="text-white/70 hover:text-white text-xl w-6 h-6 flex items-center justify-center">×</button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 min-h-0">
            {!msgs.length && (
              <div className="pt-2">
                <p className="text-white font-bold text-center">¡Hola{nombre ? ' ' + nombre : ''}! 👋</p>
                <p className="text-xs text-center mt-1 mb-4" style={{ color: '#A1A1AA' }}>{rol === 'PROFESOR' ? 'Soy tu copiloto. Pregúntame lo que necesites para tu clase.' : 'Pregúntame lo que quieras. Te ayudo a entender, no a copiar 😉'}</p>
                <div className="space-y-1.5">
                  {SUGERENCIAS[rol].map(s => (
                    <button key={s.t} onClick={() => enviar(s.t)} className="w-full text-left text-[13px] px-3 py-2 rounded-xl transition-colors hover:brightness-125"
                      style={{ background: 'rgba(124,58,237,0.12)', color: '#E5E7EB', border: '1px solid rgba(124,58,237,0.22)' }}>{s.i} {s.t}</button>
                  ))}
                </div>
                <div className="flex gap-1.5 justify-center mt-4 flex-wrap">
                  {ATAJOS[rol].map(([l, r]) => <button key={r} onClick={() => { setOpen(false); navigate(r) }} className="text-[11px] px-2.5 py-1 rounded-full" style={{ background: 'rgba(219,39,119,0.15)', color: '#F9A8D4' }}>{l}</button>)}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.de === 'yo' ? 'justify-end' : 'justify-start'}`}>
                {m.de === 'ia' && <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs mr-1.5 mt-0.5 flex-shrink-0" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>🤖</div>}
                <div className={'max-w-[85%] px-3 py-2 text-sm ' + (m.de === 'yo' ? 'text-white' : '')}
                  style={m.de === 'yo' ? { background: 'linear-gradient(135deg,#7C3AED,#6D28D9)', borderRadius: '14px 14px 4px 14px' } : { background: m.error ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.06)', borderRadius: '14px 14px 14px 4px' }}>
                  {m.de === 'yo' ? <span className="whitespace-pre-wrap">{m.texto}</span> : <Markdown compact>{m.texto}</Markdown>}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs mr-1.5" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>🤖</div>
                <div className="px-3 py-2.5 rounded-xl flex gap-1 items-center" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  {[0, 150, 300].map(d => <span key={d} className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="px-3 py-2.5" style={{ borderTop: '1px solid rgba(124,58,237,0.2)' }}>
            <div className="flex gap-2">
              <input value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }}
                placeholder="Escribe tu pregunta..." className="es-input" style={{ padding: '9px 12px', fontSize: 13 }} />
              <button onClick={() => enviar()} disabled={loading || !input.trim()} className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-40 flex-shrink-0" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <button onClick={() => setOpen(o => !o)} title="Asistente IA"
        className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-110 active:scale-95 no-print"
        style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)', boxShadow: '0 10px 34px rgba(219,39,119,0.45)' }}>
        <span className="text-2xl">{open ? '✕' : '🤖'}</span>
        {!open && <span className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ background: '#DB2777' }} />}
      </button>
    </>
  )
}
