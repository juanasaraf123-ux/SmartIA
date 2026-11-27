import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Layout from '../../components/Layout'
import { useAuth } from '../../context/AuthContext'
import { useProfesor } from '../../context/ProfesorContext'
import { iaPro, errorMsg } from '../../services/api'
import { PageHeader, Card, Boton, Markdown, PensandoIA, Tabs, Vacio, Badge, useToast, Campo } from '../../components/ui'

/* ─── XP y racha (gamificación local) ───────────────── */
const hoy = () => new Date().toISOString().slice(0, 10)
function leerXP() { try { return JSON.parse(localStorage.getItem('aprende_xp') || '{}') } catch { return {} } }
export function sumarXP(puntos) {
  const d = leerXP()
  const ayer = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
  const racha = d.ultimo === hoy() ? d.racha || 1 : d.ultimo === ayer ? (d.racha || 0) + 1 : 1
  const n = { xp: (d.xp || 0) + puntos, racha, ultimo: hoy() }
  localStorage.setItem('aprende_xp', JSON.stringify(n))
  window.dispatchEvent(new Event('xp'))
  return n
}
function useXP() {
  const [d, setD] = useState(leerXP())
  useEffect(() => { const f = () => setD(leerXP()); window.addEventListener('xp', f); return () => window.removeEventListener('xp', f) }, [])
  const nivel = Math.floor((d.xp || 0) / 100) + 1
  return { xp: d.xp || 0, racha: d.ultimo === hoy() || d.ultimo === new Date(Date.now() - 864e5).toISOString().slice(0, 10) ? d.racha || 0 : 0, nivel, progreso: (d.xp || 0) % 100 }
}

export default function AprendeIA() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') || 'tutor')
  const { xp, racha, nivel, progreso } = useXP()

  return (
    <Layout rol="ESTUDIANTE">
      <div className="max-w-6xl mx-auto">
        <PageHeader ia icono="🧠" titulo="Aprende con IA" subtitulo="Tu tutor personal 24/7: te guía sin hacerte la tarea, arma tu plan de estudio y te pone a prueba."
          acciones={
            <div className="flex items-center gap-3 px-4 py-2 rounded-2xl" style={{ background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)' }}>
              <span title="Racha de días estudiando" className="text-sm font-bold" style={{ color: '#FBBF24' }}>🔥 {racha}</span>
              <div>
                <p className="text-[11px] font-bold" style={{ color: '#C4B5FD' }}>Nivel {nivel} · {xp} XP</p>
                <div className="h-1.5 w-28 rounded-full mt-0.5" style={{ background: 'rgba(255,255,255,0.1)' }}><div className="h-1.5 rounded-full" style={{ width: progreso + '%', background: 'linear-gradient(90deg,#7C3AED,#EC4899)' }} /></div>
              </div>
            </div>
          } />
        <div className="mb-5"><Tabs activa={tab} onCambiar={setTab} tabs={[
          { id: 'tutor', label: 'Tutor', icono: '🧑‍🏫' }, { id: 'ruta', label: 'Mi ruta', icono: '🗺️' },
          { id: 'flashcards', label: 'Flashcards', icono: '🃏' }, { id: 'practica', label: 'Práctica', icono: '🎯' },
        ]} /></div>
        {tab === 'tutor' && <Tutor temaInicial={params.get('tema')} />}
        {tab === 'ruta' && <Ruta />}
        {tab === 'flashcards' && <Flashcards />}
        {tab === 'practica' && <Practica />}
      </div>
    </Layout>
  )
}

/* ─── Tutor ─────────────────────────────────────────── */
const MODOS = [
  { id: 'socratico', icono: '🤔', l: 'Guíame', d: 'Te hace preguntas para que llegues tú a la respuesta' },
  { id: 'explicar', icono: '📖', l: 'Explícame', d: 'Paso a paso con ejemplos' },
  { id: 'simple', icono: '🧸', l: 'Fácil', d: 'Como si tuvieras 10 años' },
  { id: 'examen', icono: '🎯', l: 'Ponme a prueba', d: 'Preguntas de práctica una a una' },
]

function Tutor({ temaInicial }) {
  const toast = useToast()
  const { usuario } = useAuth()
  const { inscripciones } = useProfesor()
  const [materiaId, setMateriaId] = useState('')
  const [modo, setModo] = useState('socratico')
  const [msgs, setMsgs] = useState([])
  const [input, setInput] = useState(temaInicial ? 'Quiero entender mejor: ' + temaInicial : '')
  const [cargando, setCargando] = useState(false)
  const fin = useRef(null)
  const contexto = 'tutor-' + (materiaId || 'general')

  useEffect(() => { iaPro.conversacion(contexto).then(r => setMsgs(r.data.mensajes || [])).catch(() => setMsgs([])) }, [contexto])
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length, cargando])

  const enviar = async (txt = input) => {
    if (!txt.trim() || cargando) return
    setMsgs(m => [...m, { role: 'user', content: txt }]); setInput(''); setCargando(true)
    try {
      const r = await iaPro.tutor({ mensaje: txt, modo, materiaId: materiaId || null })
      setMsgs(m => [...m, { role: 'assistant', content: r.data.respuesta }])
      sumarXP(5)
    } catch (e) { toast(errorMsg(e, 'El tutor no pudo responder'), 'error'); setMsgs(m => m.slice(0, -1)); setInput(txt) }
    finally { setCargando(false) }
  }

  const reiniciar = async () => { await iaPro.borrarConversacion(contexto); setMsgs([]) }
  const materia = inscripciones.find(i => String(i.materiaId) === String(materiaId))
  const sugerencias = materia
    ? (materia.materia?.actividades || []).slice(0, 3).map(a => 'Ayúdame a entender el tema de "' + a.titulo + '"')
    : ['¿Cómo resuelvo ecuaciones de primer grado?', 'Explícame la fotosíntesis', '¿Qué es un sustantivo abstracto?']

  return (
    <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-5">
      <div className="space-y-4">
        <Card className="p-4">
          <Campo label="Materia">
            <select className="es-input" value={materiaId} onChange={e => setMateriaId(e.target.value)}>
              <option value="">🌎 General</option>
              {inscripciones.map(i => <option key={i.id} value={i.materiaId}>{(i.materia?.icono || '📖') + ' ' + i.materiaName}</option>)}
            </select>
          </Campo>
        </Card>
        <Card className="p-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: '#C4B5FD' }}>Modo del tutor</p>
          {MODOS.map(m => (
            <button key={m.id} onClick={() => setModo(m.id)} className="w-full text-left p-2.5 rounded-xl transition-all"
              style={modo === m.id ? { background: 'linear-gradient(135deg,rgba(124,58,237,0.4),rgba(219,39,119,0.25))', border: '1px solid rgba(236,72,153,0.45)' } : { background: 'rgba(255,255,255,0.03)', border: '1px solid transparent' }}>
              <p className="text-sm font-semibold text-white">{m.icono} {m.l}</p>
              <p className="text-[11px]" style={{ color: '#A1A1AA' }}>{m.d}</p>
            </button>
          ))}
        </Card>
      </div>

      <Card className="flex flex-col" style={{ height: 'calc(100vh - 260px)', minHeight: 460 }}>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid rgba(124,58,237,0.15)' }}>
          <p className="text-sm font-bold text-white">🧑‍🏫 Tutor {materia ? '· ' + materia.materiaName : ''}</p>
          {msgs.length > 0 && <button onClick={reiniciar} className="text-xs" style={{ color: '#A78BFA' }}>↺ Nueva conversación</button>}
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {!msgs.length && (
            <div className="text-center py-8">
              <div className="text-5xl mb-3">👋</div>
              <p className="font-bold text-white">¡Hola {usuario?.nombre?.split(' ')[0]}! ¿Qué quieres aprender hoy?</p>
              <p className="text-sm mt-1" style={{ color: '#A1A1AA' }}>Recuerdo lo que hablamos, así que puedes retomar cuando quieras.</p>
              <div className="flex flex-col gap-2 mt-5 max-w-md mx-auto">
                {sugerencias.map(s => <button key={s} onClick={() => enviar(s)} className="text-sm px-4 py-2.5 rounded-xl text-left" style={{ background: 'rgba(124,58,237,0.12)', color: '#E5E7EB', border: '1px solid rgba(124,58,237,0.25)' }}>✨ {s}</button>)}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={'flex gap-2 ' + (m.role === 'user' ? 'justify-end' : 'justify-start')}>
              {m.role !== 'user' && <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>🧠</div>}
              <div className="max-w-[80%] px-4 py-2.5" style={m.role === 'user'
                ? { background: 'linear-gradient(135deg,#059669,#047857)', color: '#fff', borderRadius: '16px 16px 4px 16px', fontSize: 14 }
                : { background: 'rgba(255,255,255,0.06)', borderRadius: '16px 16px 16px 4px' }}>
                {m.role === 'user' ? <span className="whitespace-pre-wrap">{m.content}</span> : <Markdown compact>{m.content}</Markdown>}
              </div>
            </div>
          ))}
          {cargando && <div className="flex gap-2"><div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>🧠</div><div className="px-4 py-3 rounded-2xl flex gap-1" style={{ background: 'rgba(255,255,255,0.06)' }}>{[0, 150, 300].map(d => <span key={d} className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: d + 'ms' }} />)}</div></div>}
          <div ref={fin} />
        </div>
        <div className="p-3 flex gap-2" style={{ borderTop: '1px solid rgba(124,58,237,0.15)' }}>
          <textarea className="es-input resize-none" rows={2} value={input} onChange={e => setInput(e.target.value)} placeholder="Pregunta lo que quieras... (Enter para enviar)"
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }} />
          <Boton variante="ia" disabled={!input.trim()} cargando={cargando} onClick={() => enviar()}>Enviar</Boton>
        </div>
      </Card>
    </div>
  )
}

/* ─── Ruta de aprendizaje ───────────────────────────── */
const TIPO_COLOR = { repaso: '#A78BFA', practica: '#F0ABFC', tarea: '#FBBF24', descanso: '#34D399', lectura: '#60A5FA' }

function Ruta() {
  const toast = useToast()
  const [ruta, setRuta] = useState(() => { try { return JSON.parse(localStorage.getItem('ruta_ia') || 'null') } catch { return null } })
  const [hechos, setHechos] = useState(() => { try { return JSON.parse(localStorage.getItem('ruta_hechos') || '{}') } catch { return {} } })
  const [cargando, setCargando] = useState(false)

  const generar = async () => {
    setCargando(true)
    try {
      const r = await iaPro.ruta()
      const d = { ...r.data, fecha: new Date().toISOString() }
      setRuta(d); setHechos({}); localStorage.setItem('ruta_ia', JSON.stringify(d)); localStorage.setItem('ruta_hechos', '{}')
    } catch (e) { toast(errorMsg(e, 'No se pudo crear tu ruta'), 'error') }
    finally { setCargando(false) }
  }

  const marcar = (k) => {
    const n = { ...hechos, [k]: !hechos[k] }
    setHechos(n); localStorage.setItem('ruta_hechos', JSON.stringify(n))
    if (n[k]) { sumarXP(10); toast('+10 XP · ¡Sigue así!', 'ia') }
  }

  const total = ruta?.plan?.reduce((s, d) => s + (d.bloques?.length || 0), 0) || 0
  const completados = Object.values(hechos).filter(Boolean).length

  if (cargando) return <Card className="p-6"><PensandoIA texto="Revisando tus notas, tareas pendientes y retroalimentaciones..." lineas={6} /></Card>
  if (!ruta) return (
    <Card ia className="p-2"><Vacio icono="🗺️" titulo="Tu plan de estudio personalizado" texto="La IA revisa tus notas, lo que tus profesores te recomendaron mejorar y tus tareas próximas, y arma un plan de 7 días hecho para ti."
      accion={<Boton variante="ia" tam="lg" onClick={generar}>✨ Crear mi ruta</Boton>} /></Card>
  )

  return (
    <div className="space-y-5 es-pop">
      <Card ia className="p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-[260px]">
            <p className="text-lg font-black text-white">{ruta.saludo}</p>
            <p className="text-sm mt-2" style={{ color: '#D1D5DB' }}>{ruta.diagnostico}</p>
            {ruta.meta && <p className="text-sm mt-3"><span className="font-bold" style={{ color: '#F0ABFC' }}>🎯 Meta de la semana:</span> <span className="text-white">{ruta.meta}</span></p>}
          </div>
          <div className="text-center">
            <p className="text-3xl font-black es-grad-text">{total ? Math.round(completados / total * 100) : 0}%</p>
            <p className="text-[11px]" style={{ color: '#A1A1AA' }}>{completados}/{total} bloques</p>
            <Boton variante="fantasma" tam="sm" className="mt-2" onClick={generar}>🔄 Actualizar</Boton>
          </div>
        </div>
      </Card>

      {ruta.prioridades?.length > 0 && (
        <div className="grid md:grid-cols-3 gap-3">
          {ruta.prioridades.map((p, i) => (
            <Card key={i} className="p-4">
              <div className="flex items-center gap-2 mb-1"><Badge color={p.urgencia === 'alta' ? 'rojo' : p.urgencia === 'media' ? 'ambar' : 'verde'}>{p.urgencia}</Badge><span className="text-xs" style={{ color: '#A78BFA' }}>{p.materia}</span></div>
              <p className="font-bold text-white text-sm">{p.tema}</p>
              <p className="text-xs mt-1" style={{ color: '#A1A1AA' }}>{p.porque}</p>
            </Card>
          ))}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {ruta.plan?.map((d, i) => (
          <Card key={i} className="p-3">
            <p className="text-xs font-black uppercase tracking-wider mb-2" style={{ color: '#C4B5FD' }}>{d.dia}</p>
            <div className="space-y-2">
              {d.bloques?.map((b, j) => {
                const k = i + '-' + j
                return (
                  <button key={j} onClick={() => marcar(k)} className="w-full text-left p-2 rounded-lg transition-all"
                    style={{ background: hechos[k] ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.03)', borderLeft: '3px solid ' + (TIPO_COLOR[b.tipo] || '#A78BFA'), opacity: hechos[k] ? 0.7 : 1 }}>
                    <p className="text-[10px] font-bold" style={{ color: TIPO_COLOR[b.tipo] || '#A78BFA' }}>{hechos[k] ? '✅ ' : '⬜ '}{b.minutos} min · {b.tipo}</p>
                    <p className={'text-xs mt-0.5 ' + (hechos[k] ? 'line-through' : '')} style={{ color: '#E5E7EB' }}>{b.actividad}</p>
                    {b.materia && <p className="text-[10px] mt-0.5" style={{ color: '#71717A' }}>{b.materia}</p>}
                  </button>
                )
              })}
            </div>
          </Card>
        ))}
      </div>

      {ruta.tecnicas?.length > 0 && (
        <Card className="p-5">
          <p className="font-bold text-white mb-2">🧪 Técnicas de estudio para ti</p>
          {ruta.tecnicas.map((t, i) => <p key={i} className="text-sm mb-1.5" style={{ color: '#D1D5DB' }}>• {t}</p>)}
        </Card>
      )}
    </div>
  )
}

/* ─── Flashcards ────────────────────────────────────── */
function Flashcards() {
  const toast = useToast()
  const [tema, setTema] = useState('')
  const [texto, setTexto] = useState('')
  const [cartas, setCartas] = useState([])
  const [i, setI] = useState(0)
  const [volteada, setVolteada] = useState(false)
  const [sabe, setSabe] = useState({})
  const [cargando, setCargando] = useState(false)

  const generar = async () => {
    setCargando(true)
    try {
      const r = await iaPro.flashcards({ tema, texto, cantidad: 10 })
      setCartas(r.data.tarjetas); setI(0); setVolteada(false); setSabe({})
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setCargando(false) }
  }
  const responder = (lo) => {
    setSabe(s => ({ ...s, [i]: lo }))
    if (lo) sumarXP(3)
    setVolteada(false)
    setTimeout(() => setI(x => Math.min(x + 1, cartas.length)), 180)
  }
  const c = cartas[i]
  const terminado = cartas.length > 0 && i >= cartas.length
  const aciertos = Object.values(sabe).filter(Boolean).length

  return (
    <div className="grid lg:grid-cols-[320px_minmax(0,1fr)] gap-5">
      <Card className="p-5 space-y-3 h-fit">
        <Campo label="¿Qué quieres memorizar?"><input className="es-input" placeholder="Ej: partes de la célula" value={tema} onChange={e => setTema(e.target.value)} onKeyDown={e => e.key === 'Enter' && (tema || texto) && generar()} /></Campo>
        <Campo label="O pega tus apuntes (opcional)"><textarea className="es-input resize-none" rows={5} value={texto} onChange={e => setTexto(e.target.value)} /></Campo>
        <Boton variante="ia" className="w-full" cargando={cargando} disabled={!tema.trim() && !texto.trim()} onClick={generar}>✨ Crear flashcards</Boton>
      </Card>
      <div>
        {cargando ? <Card className="p-6"><PensandoIA texto="Creando tus tarjetas..." /></Card>
          : !cartas.length ? <Card><Vacio icono="🃏" titulo="Memoriza con repetición activa" texto="La IA crea tarjetas con pregunta y respuesta. Voltéalas, evalúate y repasa las que fallaste." /></Card>
            : terminado ? (
              <Card ia className="p-8 text-center es-pop">
                <div className="text-5xl mb-2">{aciertos / cartas.length >= 0.8 ? '🏆' : '💪'}</div>
                <p className="text-xl font-black text-white">Sabías {aciertos} de {cartas.length}</p>
                <div className="flex gap-2 justify-center mt-5">
                  {aciertos < cartas.length && <Boton onClick={() => { setCartas(cartas.filter((_, k) => !sabe[k])); setI(0); setSabe({}) }}>Repasar las {cartas.length - aciertos} que fallé</Boton>}
                  <Boton variante="secundario" onClick={() => { setI(0); setSabe({}) }}>Empezar de nuevo</Boton>
                </div>
              </Card>
            ) : (
              <div className="max-w-xl mx-auto">
                <p className="text-center text-xs mb-3" style={{ color: '#A1A1AA' }}>Tarjeta {i + 1} de {cartas.length} · toca para voltear</p>
                <div className={'es-flip cursor-pointer ' + (volteada ? 'flipped' : '')} style={{ height: 300 }} onClick={() => setVolteada(v => !v)}>
                  <div className="es-flip-inner">
                    <div className="es-flip-face flex items-center justify-center p-8 text-center" style={{ background: 'linear-gradient(135deg,#4C1D95,#7C3AED)', boxShadow: '0 20px 50px rgba(124,58,237,0.35)' }}>
                      <p className="text-xl font-bold text-white">{c.frente}</p>
                    </div>
                    <div className="es-flip-face es-flip-back flex flex-col items-center justify-center p-8 text-center" style={{ background: 'linear-gradient(135deg,#831843,#DB2777)', boxShadow: '0 20px 50px rgba(219,39,119,0.35)' }}>
                      <p className="text-lg text-white">{c.reverso}</p>
                      {c.pista && <p className="text-sm mt-4" style={{ color: '#FBCFE8' }}>💡 {c.pista}</p>}
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 justify-center mt-5">
                  <Boton variante="peligro" onClick={() => responder(false)}>🔁 Repasar</Boton>
                  <Boton variante="exito" onClick={() => responder(true)}>✅ Me la sé</Boton>
                </div>
              </div>
            )}
      </div>
    </div>
  )
}

/* ─── Práctica adaptativa ───────────────────────────── */
const NIVELES = ['básico', 'medio', 'avanzado']

function Practica() {
  const toast = useToast()
  const [tema, setTema] = useState('')
  const [nivel, setNivel] = useState('medio')
  const [preguntas, setPreguntas] = useState([])
  const [i, setI] = useState(0)
  const [elegida, setElegida] = useState(null)
  const [aciertos, setAciertos] = useState(0)
  const [cargando, setCargando] = useState(false)

  const generar = async (nv = nivel) => {
    setCargando(true)
    try {
      const r = await iaPro.practica({ tema, nivel: nv, cantidad: 5 })
      setPreguntas(r.data.preguntas); setI(0); setElegida(null); setAciertos(0); setNivel(nv)
    } catch (e) { toast(errorMsg(e), 'error') }
    finally { setCargando(false) }
  }
  const elegir = (j) => {
    if (elegida != null) return
    setElegida(j)
    if (j === preguntas[i].correcta) { setAciertos(a => a + 1); sumarXP(10) }
  }
  const p = preguntas[i]
  const fin = preguntas.length > 0 && i >= preguntas.length
  const pct = preguntas.length ? aciertos / preguntas.length : 0
  const idx = NIVELES.indexOf(nivel)

  return (
    <div className="grid lg:grid-cols-[320px_minmax(0,1fr)] gap-5">
      <Card className="p-5 space-y-3 h-fit">
        <Campo label="Tema a practicar"><input className="es-input" placeholder="Ej: ecuaciones lineales" value={tema} onChange={e => setTema(e.target.value)} onKeyDown={e => e.key === 'Enter' && tema && generar()} /></Campo>
        <Campo label="Nivel">
          <div className="flex gap-1">{NIVELES.map(n => <button key={n} onClick={() => setNivel(n)} className="flex-1 text-xs py-2 rounded-lg font-semibold capitalize" style={nivel === n ? { background: '#7C3AED', color: '#fff' } : { background: 'rgba(124,58,237,0.1)', color: '#C4B5FD' }}>{n}</button>)}</div>
        </Campo>
        <Boton variante="ia" className="w-full" cargando={cargando} disabled={!tema.trim()} onClick={() => generar()}>✨ Generar práctica</Boton>
        <p className="text-[11px]" style={{ color: '#71717A' }}>La dificultad se adapta: si aciertas 80% o más te proponemos subir de nivel.</p>
      </Card>
      <div>
        {cargando ? <Card className="p-6"><PensandoIA texto="Preparando tus preguntas..." /></Card>
          : !preguntas.length ? <Card><Vacio icono="🎯" titulo="Practica sin miedo a equivocarte" texto="Cada respuesta viene con una explicación para que aprendas del error. +10 XP por acierto." /></Card>
            : fin ? (
              <Card ia className="p-8 text-center es-pop">
                <div className="text-5xl mb-2">{pct >= 0.8 ? '🚀' : pct >= 0.5 ? '👍' : '📚'}</div>
                <p className="text-xl font-black text-white">{aciertos} de {preguntas.length} correctas</p>
                <p className="text-sm mt-1" style={{ color: '#A1A1AA' }}>{pct >= 0.8 ? '¡Dominas este nivel!' : pct >= 0.5 ? 'Vas bien, un poco más de práctica.' : 'Repasemos con preguntas más sencillas.'}</p>
                <div className="flex gap-2 justify-center mt-5 flex-wrap">
                  {pct >= 0.8 && idx < 2 && <Boton variante="ia" onClick={() => generar(NIVELES[idx + 1])}>⬆️ Subir a {NIVELES[idx + 1]}</Boton>}
                  {pct < 0.5 && idx > 0 && <Boton onClick={() => generar(NIVELES[idx - 1])}>⬇️ Practicar nivel {NIVELES[idx - 1]}</Boton>}
                  <Boton variante="secundario" onClick={() => generar()}>🔄 Otra ronda</Boton>
                </div>
              </Card>
            ) : (
              <Card className="p-6 es-pop" key={i}>
                <div className="flex justify-between items-center mb-4">
                  <Badge color="morado">Pregunta {i + 1}/{preguntas.length} · {nivel}</Badge>
                  <span className="text-sm font-bold" style={{ color: '#34D399' }}>✓ {aciertos}</span>
                </div>
                <p className="text-lg font-bold text-white mb-5">{p.texto}</p>
                <div className="space-y-2">
                  {p.opciones.map((o, j) => {
                    const correcta = elegida != null && j === p.correcta
                    const mal = elegida === j && j !== p.correcta
                    return (
                      <button key={j} onClick={() => elegir(j)} className="w-full text-left px-4 py-3 rounded-xl transition-all text-sm"
                        style={{ background: correcta ? 'rgba(16,185,129,0.15)' : mal ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.04)', border: '1px solid ' + (correcta ? 'rgba(16,185,129,0.5)' : mal ? 'rgba(239,68,68,0.5)' : 'rgba(124,58,237,0.2)'), color: '#E5E7EB', cursor: elegida != null ? 'default' : 'pointer' }}>
                        <b className="mr-2" style={{ color: '#A78BFA' }}>{String.fromCharCode(65 + j)}</b>{o} {correcta && '✅'} {mal && '❌'}
                      </button>
                    )
                  })}
                </div>
                {elegida != null && (
                  <div className="mt-4 rounded-xl p-4 es-pop" style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)' }}>
                    <p className="text-sm" style={{ color: '#E5E7EB' }}>💡 {p.explicacion}</p>
                    <Boton className="mt-3" onClick={() => { setI(x => x + 1); setElegida(null) }}>{i + 1 < preguntas.length ? 'Siguiente →' : 'Ver resultado'}</Boton>
                  </div>
                )}
              </Card>
            )}
      </div>
    </div>
  )
}
