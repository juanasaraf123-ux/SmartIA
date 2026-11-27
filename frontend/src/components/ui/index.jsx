import { useEffect, useState, createContext, useContext, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/* ─── Markdown seguro (sin HTML crudo) ───────────────── */
export function Markdown({ children, compact = false, className = '' }) {
  return (
    <div className={'es-md ' + (compact ? 'compact ' : '') + className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: props => <a {...props} target="_blank" rel="noreferrer" /> }}>
        {children || ''}
      </ReactMarkdown>
    </div>
  )
}

/* ─── Botón ───────────────────────────────────────────── */
const VARIANTES = {
  primario: { background: 'linear-gradient(135deg,#7C3AED,#6D28D9)', color: '#fff', border: '1px solid transparent', boxShadow: '0 6px 20px rgba(124,58,237,0.35)' },
  ia: { background: 'linear-gradient(135deg,#7C3AED,#DB2777)', color: '#fff', border: '1px solid transparent', boxShadow: '0 6px 22px rgba(219,39,119,0.3)' },
  secundario: { background: 'rgba(124,58,237,0.12)', color: '#C4B5FD', border: '1px solid rgba(124,58,237,0.3)' },
  fantasma: { background: 'transparent', color: '#A1A1AA', border: '1px solid rgba(255,255,255,0.1)' },
  exito: { background: 'linear-gradient(135deg,#059669,#10B981)', color: '#fff', border: '1px solid transparent', boxShadow: '0 6px 18px rgba(16,185,129,0.3)' },
  peligro: { background: 'rgba(239,68,68,0.12)', color: '#FCA5A5', border: '1px solid rgba(239,68,68,0.3)' },
}
export function Boton({ children, variante = 'primario', cargando = false, disabled, className = '', style = {}, tam = 'md', ...props }) {
  const pad = tam === 'sm' ? '6px 12px' : tam === 'lg' ? '13px 22px' : '9px 16px'
  const fs = tam === 'sm' ? 12 : tam === 'lg' ? 15 : 13.5
  return (
    <button {...props} disabled={disabled || cargando}
      className={'inline-flex items-center justify-center gap-2 font-semibold transition-all hover:brightness-110 active:scale-[.98] disabled:opacity-45 disabled:cursor-not-allowed ' + className}
      style={{ borderRadius: 12, padding: pad, fontSize: fs, cursor: 'pointer', fontFamily: 'Poppins,sans-serif', ...VARIANTES[variante], ...style }}>
      {cargando && <span className="w-3.5 h-3.5 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />}
      {children}
    </button>
  )
}

/* ─── Tarjeta / encabezados ──────────────────────────── */
export function Card({ children, className = '', ia = false, hover = false, style, ...props }) {
  return <div {...props} style={style} className={(ia ? 'es-ai-border ' : 'es-card ') + (hover ? 'es-card-hover ' : '') + className}>{children}</div>
}

export function PageHeader({ icono, titulo, subtitulo, acciones, ia = false }) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
      <div className="flex items-center gap-4">
        {icono && (
          <div className="flex items-center justify-center text-2xl flex-shrink-0"
            style={{ width: 54, height: 54, borderRadius: 16, background: ia ? 'linear-gradient(135deg,#7C3AED,#DB2777)' : 'rgba(124,58,237,0.18)', boxShadow: ia ? '0 8px 28px rgba(219,39,119,0.35)' : 'none' }}>
            {icono}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2 flex-wrap">
            {titulo} {ia && <IABadge />}
          </h1>
          {subtitulo && <p className="text-sm mt-0.5" style={{ color: 'rgba(209,213,219,0.7)' }}>{subtitulo}</p>}
        </div>
      </div>
      {acciones && <div className="flex gap-2 flex-wrap items-center">{acciones}</div>}
    </div>
  )
}

export function IABadge({ texto = 'IA' }) {
  return (
    <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.06em', padding: '3px 8px', borderRadius: 999, background: 'linear-gradient(90deg,#7C3AED,#DB2777)', color: '#fff', textTransform: 'uppercase' }}>
      ✨ {texto}
    </span>
  )
}

export function Badge({ children, color = 'morado' }) {
  const c = {
    morado: ['rgba(124,58,237,0.15)', '#C4B5FD', 'rgba(124,58,237,0.3)'],
    verde: ['rgba(16,185,129,0.12)', '#34D399', 'rgba(16,185,129,0.3)'],
    rojo: ['rgba(239,68,68,0.12)', '#F87171', 'rgba(239,68,68,0.3)'],
    ambar: ['rgba(245,158,11,0.12)', '#FBBF24', 'rgba(245,158,11,0.3)'],
    azul: ['rgba(59,130,246,0.12)', '#60A5FA', 'rgba(59,130,246,0.3)'],
    gris: ['rgba(255,255,255,0.06)', '#A1A1AA', 'rgba(255,255,255,0.12)'],
    rosa: ['rgba(236,72,153,0.14)', '#F9A8D4', 'rgba(236,72,153,0.3)'],
  }[color] || []
  return <span style={{ background: c[0], color: c[1], border: '1px solid ' + c[2], fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}>{children}</span>
}

export const colorNota = n => n == null ? '#71717A' : n >= 8 ? '#34D399' : n >= 6 ? '#FBBF24' : '#F87171'

export function NotaChip({ nota, grande = false }) {
  const c = colorNota(nota)
  return (
    <span style={{ color: c, background: c + '1f', border: '1px solid ' + c + '55', fontWeight: 800, borderRadius: 10, padding: grande ? '6px 14px' : '3px 9px', fontSize: grande ? 20 : 13, display: 'inline-block', minWidth: grande ? 70 : 44, textAlign: 'center' }}>
      {nota == null ? '—' : Number(nota).toFixed(1)}
    </span>
  )
}

/* ─── Estados de carga ───────────────────────────────── */
export function PensandoIA({ texto = 'La IA está pensando...', lineas = 4 }) {
  const frases = ['Analizando...', 'Conectando ideas...', 'Aplicando pedagogía...', 'Casi listo...']
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI(x => (x + 1) % frases.length), 1600); return () => clearInterval(t) }, [])
  return (
    <div className="es-pop">
      <div className="flex items-center gap-3 mb-4">
        <div className="relative w-9 h-9">
          <div className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(219,39,119,0.35)' }} />
          <div className="relative w-9 h-9 rounded-full flex items-center justify-center text-lg" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>✨</div>
        </div>
        <div>
          <p className="text-sm font-bold text-white">{texto}</p>
          <p className="text-xs" style={{ color: '#A78BFA' }}>{frases[i]}</p>
        </div>
      </div>
      <div className="space-y-2">
        {Array.from({ length: lineas }).map((_, k) => <div key={k} className="es-shimmer" style={{ height: 12, width: (95 - k * 13) + '%' }} />)}
      </div>
    </div>
  )
}

export function Spinner({ texto }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-9 h-9 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      {texto && <p className="text-sm" style={{ color: '#A78BFA' }}>{texto}</p>}
    </div>
  )
}

export function Vacio({ icono = '📭', titulo, texto, accion }) {
  return (
    <div className="text-center py-14 px-6">
      <div className="text-5xl mb-3">{icono}</div>
      <p className="font-bold text-white">{titulo}</p>
      {texto && <p className="text-sm mt-1 max-w-md mx-auto" style={{ color: 'rgba(156,163,175,0.8)' }}>{texto}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  )
}

/* ─── Modal ──────────────────────────────────────────── */
export function Modal({ abierto, onCerrar, titulo, children, ancho = 640, pie }) {
  useEffect(() => {
    if (!abierto) return
    const fn = e => e.key === 'Escape' && onCerrar?.()
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [abierto, onCerrar])
  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(5,3,15,0.72)', backdropFilter: 'blur(6px)' }} onMouseDown={e => e.target === e.currentTarget && onCerrar?.()}>
      <div className="es-card es-pop w-full flex flex-col" style={{ maxWidth: ancho, maxHeight: '90vh', background: '#1A1335', boxShadow: '0 30px 80px rgba(0,0,0,0.6)' }}>
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid rgba(124,58,237,0.18)' }}>
          <h3 className="font-bold text-white text-lg">{titulo}</h3>
          <button onClick={onCerrar} className="text-2xl leading-none" style={{ color: '#A1A1AA' }}>×</button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
        {pie && <div className="px-6 py-4 flex justify-end gap-2" style={{ borderTop: '1px solid rgba(124,58,237,0.18)' }}>{pie}</div>}
      </div>
    </div>
  )
}

/* ─── Toasts ─────────────────────────────────────────── */
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const toast = useCallback((texto, tipo = 'ok') => {
    const id = Math.random()
    setToasts(t => [...t, { id, texto, tipo }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800)
  }, [])
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed top-20 right-5 z-[300] flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className="es-pop text-sm font-semibold px-4 py-3 rounded-xl shadow-2xl max-w-sm"
            style={{ background: t.tipo === 'error' ? '#7F1D1D' : t.tipo === 'ia' ? 'linear-gradient(135deg,#7C3AED,#DB2777)' : '#065F46', color: '#fff', border: '1px solid rgba(255,255,255,0.12)' }}>
            {t.tipo === 'error' ? '⚠️ ' : t.tipo === 'ia' ? '✨ ' : '✅ '}{t.texto}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ─── Campos ─────────────────────────────────────────── */
export function Campo({ label, children, ayuda }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: '#C4B5FD' }}>{label}</span>}
      {children}
      {ayuda && <span className="block text-xs mt-1" style={{ color: 'rgba(156,163,175,0.7)' }}>{ayuda}</span>}
    </label>
  )
}

export function Tabs({ tabs, activa, onCambiar }) {
  return (
    <div className="flex gap-1.5 flex-wrap p-1.5 rounded-2xl" style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.18)', width: 'fit-content' }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onCambiar(t.id)}
          className="px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2"
          style={activa === t.id ? { background: 'linear-gradient(135deg,#7C3AED,#6D28D9)', color: '#fff', boxShadow: '0 4px 14px rgba(124,58,237,0.35)' } : { color: 'rgba(196,181,253,0.8)' }}>
          {t.icono && <span>{t.icono}</span>}{t.label}
          {t.badge ? <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-pink-600 text-white">{t.badge}</span> : null}
        </button>
      ))}
    </div>
  )
}

/* ─── Utilidades ─────────────────────────────────────── */
export const copiar = async (texto) => { try { await navigator.clipboard.writeText(texto); return true } catch { return false } }

export function descargarArchivo(nombre, contenido, tipo = 'text/plain;charset=utf-8') {
  const blob = new Blob([contenido], { type: tipo })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = nombre; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const fmtFecha = (iso, conHora = false) => iso ? new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', ...(conHora ? { hour: '2-digit', minute: '2-digit' } : {}) }) : ''
