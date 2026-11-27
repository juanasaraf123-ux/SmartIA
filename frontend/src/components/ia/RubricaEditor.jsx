import { useState } from 'react'
import { iaPro, errorMsg } from '../../services/api'
import { Boton } from '../ui'

/** Editor de rúbrica con generación por IA. value: [{criterio, descripcion, puntos}] */
export default function RubricaEditor({ value = [], onChange, titulo, descripcion, materia, grado, compacto = false }) {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const total = value.reduce((s, c) => s + (Number(c.puntos) || 0), 0)

  const generar = async () => {
    if (!titulo) { setError('Escribe primero el título de la actividad'); return }
    setCargando(true); setError('')
    try {
      const r = await iaPro.rubrica({ titulo, descripcion, materia, grado })
      onChange(r.data.rubrica)
    } catch (e) { setError(errorMsg(e, 'No se pudo generar la rúbrica')) }
    finally { setCargando(false) }
  }

  const set = (i, campo, v) => onChange(value.map((c, j) => j === i ? { ...c, [campo]: campo === 'puntos' ? v : v } : c))

  return (
    <div className="rounded-2xl p-4" style={{ background: 'rgba(124,58,237,0.07)', border: '1px solid rgba(124,58,237,0.22)' }}>
      <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
        <div>
          <p className="text-sm font-bold text-white">📐 Rúbrica de evaluación</p>
          {!compacto && <p className="text-xs" style={{ color: 'rgba(156,163,175,0.8)' }}>La IA califica con estos criterios. Si la dejas vacía usa una rúbrica general.</p>}
        </div>
        <div className="flex gap-2">
          <Boton variante="ia" tam="sm" cargando={cargando} onClick={generar}>✨ {value.length ? 'Regenerar' : 'Generar'} con IA</Boton>
          <Boton variante="secundario" tam="sm" onClick={() => onChange([...value, { criterio: '', descripcion: '', puntos: 1 }])}>+ Criterio</Boton>
        </div>
      </div>
      {error && <p className="text-xs mb-2" style={{ color: '#FCA5A5' }}>{error}</p>}
      {value.length > 0 && (
        <div className="space-y-2">
          {value.map((c, i) => (
            <div key={i} className="grid gap-2 items-start" style={{ gridTemplateColumns: '1fr 1.6fr 70px 28px' }}>
              <input className="es-input" style={{ padding: '7px 10px', fontSize: 13 }} value={c.criterio} placeholder="Criterio" onChange={e => set(i, 'criterio', e.target.value)} />
              <input className="es-input" style={{ padding: '7px 10px', fontSize: 13 }} value={c.descripcion} placeholder="Qué se espera" onChange={e => set(i, 'descripcion', e.target.value)} />
              <input className="es-input" style={{ padding: '7px 8px', fontSize: 13, textAlign: 'center' }} type="number" min="0.5" step="0.5" value={c.puntos} onChange={e => set(i, 'puntos', parseFloat(e.target.value) || 0)} />
              <button onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-300 pt-2">✕</button>
            </div>
          ))}
          <p className="text-xs text-right" style={{ color: total === 10 ? '#34D399' : '#FBBF24' }}>
            Total: {total} pts {total !== 10 && '· la nota se escala automáticamente a 10'}
          </p>
        </div>
      )}
    </div>
  )
}
