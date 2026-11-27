export default function SelectorMateria({ materias, value, onChange, ancho = 320 }) {
  return (
    <select className="es-input" style={{ width: ancho, maxWidth: '100%' }} value={value || ''} onChange={e => onChange(parseInt(e.target.value))}>
      {!materias.length && <option value="">Sin materias</option>}
      {materias.map(m => <option key={m.id} value={m.id}>{m.etiqueta}</option>)}
    </select>
  )
}
