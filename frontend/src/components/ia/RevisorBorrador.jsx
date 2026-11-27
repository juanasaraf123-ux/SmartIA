import { useState } from 'react'
import { iaPro, errorMsg } from '../../services/api'
import { PensandoIA } from '../ui'

const ESTADO = { cumple: ['✅', '#34D399'], parcial: ['🟡', '#FBBF24'], falta: ['⭕', '#F87171'] }

/** El estudiante pide una revisión de su borrador ANTES de entregar (sin nota, sin respuestas). */
export default function RevisorBorrador({ actividadId, texto }) {
  const [r, setR] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const revisar = async () => {
    setCargando(true); setError('')
    try { setR((await iaPro.revisarBorrador(actividadId, texto)).data) }
    catch (e) { setError(errorMsg(e, 'No se pudo revisar')) }
    finally { setCargando(false) }
  }

  return (
    <div className="es-ai-border p-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-bold text-white">🧐 Revisa tu borrador con IA antes de entregar</p>
          <p className="text-xs" style={{ color: 'rgba(156,163,175,0.85)' }}>Te dice qué te falta según los criterios del profe. No te da la nota ni las respuestas.</p>
        </div>
        <button onClick={revisar} disabled={cargando || (texto || '').trim().length < 20}
          className="px-4 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-40" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>
          {cargando ? '⏳ Revisando...' : r ? '🔄 Revisar otra vez' : '✨ Revisar mi borrador'}
        </button>
      </div>
      {(texto || '').trim().length < 20 && !r && <p className="text-[11px] mt-2" style={{ color: '#71717A' }}>Escribe al menos un par de frases en el cuadro de arriba.</p>}
      {error && <p className="text-xs mt-2" style={{ color: '#FCA5A5' }}>{error}</p>}
      {cargando && <div className="mt-4"><PensandoIA texto="Leyendo tu borrador..." lineas={3} /></div>}
      {r && !cargando && (
        <div className="mt-4 space-y-3 es-pop">
          <div className="space-y-2">
            {(r.checklist || []).map((c, i) => {
              const [ic, col] = ESTADO[c.estado] || ESTADO.parcial
              return (
                <div key={i} className="flex gap-2.5 text-sm">
                  <span>{ic}</span>
                  <div><p className="font-semibold" style={{ color: col }}>{c.criterio}</p><p className="text-xs" style={{ color: '#D1D5DB' }}>{c.sugerencia}</p></div>
                </div>
              )
            })}
          </div>
          {r.preguntasGuia?.length > 0 && (
            <div className="rounded-xl p-3" style={{ background: 'rgba(124,58,237,0.1)' }}>
              <p className="text-xs font-bold mb-1" style={{ color: '#C4B5FD' }}>🤔 Piensa en esto</p>
              {r.preguntasGuia.map((p, i) => <p key={i} className="text-xs mb-1" style={{ color: '#E5E7EB' }}>• {p}</p>)}
            </div>
          )}
          {r.ortografia?.length > 0 && <p className="text-xs" style={{ color: '#FBBF24' }}>✏️ Revisa: {r.ortografia.join(' · ')}</p>}
          {r.animo && <p className="text-sm font-semibold" style={{ color: '#F9A8D4' }}>💜 {r.animo}</p>}
        </div>
      )}
    </div>
  )
}
