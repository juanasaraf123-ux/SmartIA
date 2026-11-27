import { useEffect, useState } from 'react'
import { iaPro, errorMsg } from '../../services/api'
import { Boton, Badge, NotaChip, PensandoIA, colorNota } from '../ui'

/**
 * Panel de calificación asistida por IA para una entrega.
 * Props: entrega (con id, analisisIA, calificacion, retroalimentacion), onGuardar(nota, retro, desdeIA)
 */
export default function AnalisisIA({ entrega, onGuardar, onAnalizado, guardando = false }) {
  const [analisis, setAnalisis] = useState(entrega?.analisisIA || null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [nota, setNota] = useState('')
  const [retro, setRetro] = useState('')

  useEffect(() => {
    setAnalisis(entrega?.analisisIA || null)
    setNota(entrega?.calificacion ?? entrega?.analisisIA?.nota ?? '')
    setRetro(entrega?.retroalimentacion ?? entrega?.analisisIA?.retroalimentacion ?? '')
    setError('')
  }, [entrega?.id])

  const analizar = async () => {
    setCargando(true); setError('')
    try {
      const r = await iaPro.calificarEntrega(entrega.id)
      setAnalisis(r.data.analisis)
      if (r.data.analisis.nota != null) setNota(r.data.analisis.nota)
      if (r.data.analisis.retroalimentacion) setRetro(r.data.analisis.retroalimentacion)
      onAnalizado?.(r.data.analisis)
    } catch (e) { setError(errorMsg(e, 'No se pudo analizar')) }
    finally { setCargando(false) }
  }

  const n = parseFloat(nota)
  const notaValida = !isNaN(n) && n >= 0 && n <= 10
  const coincideIA = analisis?.nota != null && notaValida && Math.abs(n - analisis.nota) < 0.01

  return (
    <div className="space-y-4">
      {/* Análisis */}
      <div className="es-ai-border p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <p className="font-bold text-white">Análisis de la IA</p>
            {analisis?.confianza != null && <Badge color={analisis.confianza >= 0.75 ? 'verde' : 'ambar'}>Confianza {Math.round(analisis.confianza * 100)}%</Badge>}
            {analisis?.leyoArchivo && <Badge color="azul">📎 Leyó el archivo</Badge>}
          </div>
          <Boton variante={analisis ? 'secundario' : 'ia'} tam="sm" cargando={cargando} onClick={analizar}>
            ✨ {analisis ? 'Volver a analizar' : 'Analizar con IA'}
          </Boton>
        </div>

        {error && <p className="text-sm mb-2" style={{ color: '#FCA5A5' }}>{error}</p>}
        {cargando && <PensandoIA texto="Evaluando con la rúbrica..." />}

        {!cargando && !analisis && (
          <p className="text-sm" style={{ color: 'rgba(156,163,175,0.85)' }}>
            La IA leerá la entrega (texto, PDF o Word), la evaluará con la rúbrica y te propondrá una nota con retroalimentación. Tú decides si la apruebas.
          </p>
        )}

        {!cargando && analisis && analisis.sinContenidoLegible && (
          <p className="text-sm" style={{ color: '#FBBF24' }}>⚠️ {analisis.resumen}</p>
        )}

        {!cargando && analisis && !analisis.sinContenidoLegible && (
          <div className="space-y-4 es-pop">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: '#A78BFA' }}>Nota sugerida</p>
                <NotaChip nota={analisis.nota} grande />
              </div>
              <p className="text-sm flex-1" style={{ color: '#D1D5DB' }}>{analisis.resumen}</p>
            </div>

            {analisis.alertas?.length > 0 && (
              <div className="rounded-xl p-3" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
                {analisis.alertas.map((a, i) => <p key={i} className="text-xs" style={{ color: '#FCA5A5' }}>🚩 {a}</p>)}
              </div>
            )}

            <div className="space-y-2.5">
              {analisis.criterios?.map((c, i) => {
                const pct = c.maximo ? (c.puntaje / c.maximo) * 100 : 0
                return (
                  <div key={i}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-white">{c.criterio}</span>
                      <span style={{ color: colorNota(pct / 10) }} className="font-bold">{c.puntaje}/{c.maximo}</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}>
                      <div className="h-1.5 rounded-full transition-all" style={{ width: pct + '%', background: colorNota(pct / 10) }} />
                    </div>
                    {c.comentario && <p className="text-xs mt-1" style={{ color: 'rgba(156,163,175,0.9)' }}>{c.comentario}</p>}
                  </div>
                )
              })}
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div className="rounded-xl p-3" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
                <p className="text-xs font-bold mb-1.5" style={{ color: '#34D399' }}>💪 Fortalezas</p>
                {analisis.fortalezas?.map((f, i) => <p key={i} className="text-xs mb-1" style={{ color: '#D1D5DB' }}>• {f}</p>)}
              </div>
              <div className="rounded-xl p-3" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
                <p className="text-xs font-bold mb-1.5" style={{ color: '#FBBF24' }}>🎯 Para mejorar</p>
                {analisis.mejoras?.map((f, i) => <p key={i} className="text-xs mb-1" style={{ color: '#D1D5DB' }}>• {f}</p>)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Decisión del profesor */}
      {onGuardar && (
        <div className="es-card p-5 space-y-3">
          <p className="font-bold text-white">✍️ Tu calificación final</p>
          <div className="flex items-center gap-3 flex-wrap">
            <input type="number" min="0" max="10" step="0.1" value={nota} onChange={e => setNota(e.target.value)}
              className="es-input text-center font-black" style={{ width: 110, fontSize: 24, color: notaValida ? colorNota(n) : '#F3F4F6' }} placeholder="0.0" />
            <span style={{ color: '#A1A1AA' }}>/ 10</span>
            {analisis?.nota != null && !coincideIA && (
              <button className="text-xs underline" style={{ color: '#F0ABFC' }} onClick={() => setNota(analisis.nota)}>Usar nota de la IA ({analisis.nota})</button>
            )}
          </div>
          <textarea value={retro} onChange={e => setRetro(e.target.value)} rows={4} className="es-input resize-none"
            placeholder="Retroalimentación para el estudiante (la verá junto a su nota)" />
          <div className="flex gap-2 justify-end flex-wrap">
            <Boton variante="exito" cargando={guardando} disabled={!notaValida} onClick={() => onGuardar(n, retro, coincideIA)}>
              ✅ {entrega?.calificacion != null ? 'Actualizar nota' : 'Aprobar y pasar a planilla'}
            </Boton>
          </div>
        </div>
      )}
    </div>
  )
}
