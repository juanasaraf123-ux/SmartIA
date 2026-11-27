import { useNavigate } from 'react-router-dom'

/** Muestra al estudiante la retroalimentación de su profesor y el desglose por criterios. */
export default function Retroalimentacion({ entrega, tema }) {
  const navigate = useNavigate()
  if (!entrega || entrega.calificacion == null) return null
  const a = entrega.analisisIA
  if (!entrega.retroalimentacion && !a?.criterios?.length) return null
  return (
    <div className="rounded-2xl p-5 space-y-4" style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.25)' }}>
      {entrega.retroalimentacion && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: '#C4B5FD' }}>💬 Retroalimentación de tu profesor</p>
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: '#E5E7EB' }}>{entrega.retroalimentacion}</p>
        </div>
      )}
      {a?.criterios?.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: '#C4B5FD' }}>📐 Cómo te fue en cada criterio</p>
          {a.criterios.map((c, i) => (
            <div key={i}>
              <div className="flex justify-between text-xs"><span className="text-white">{c.criterio}</span><span className="font-bold" style={{ color: '#A78BFA' }}>{c.puntaje}/{c.maximo}</span></div>
              <div className="h-1.5 rounded-full mt-1" style={{ background: 'rgba(255,255,255,0.08)' }}><div className="h-1.5 rounded-full" style={{ width: (c.maximo ? c.puntaje / c.maximo * 100 : 0) + '%', background: 'linear-gradient(90deg,#7C3AED,#EC4899)' }} /></div>
            </div>
          ))}
        </div>
      )}
      {a?.mejoras?.length > 0 && (
        <div>
          <p className="text-xs font-bold mb-1" style={{ color: '#FBBF24' }}>🎯 Para la próxima</p>
          {a.mejoras.map((m, i) => <p key={i} className="text-xs mb-1" style={{ color: '#D1D5DB' }}>• {m}</p>)}
        </div>
      )}
      <button onClick={() => navigate('/estudiante/aprende?tema=' + encodeURIComponent(tema || ''))}
        className="w-full py-2.5 rounded-xl text-white text-sm font-bold" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>
        🧠 Repasar este tema con mi tutor IA
      </button>
    </div>
  )
}
