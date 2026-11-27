import { useMemo, useState, useEffect } from 'react'
import { useProfesor } from '../context/ProfesorContext'

/** Lista plana de las materias del profesor + selección recordada. */
export function useMateriasProfesor(claveMemoria = 'materia_sel') {
  const { periodos, loading } = useProfesor()
  const materias = useMemo(() => periodos.flatMap(p => (p.grados || []).flatMap(g => (g.materias || []).map(m => ({
    id: m.id, nombre: m.nombre, icono: m.icono || '📖', grado: g.nombre, periodo: p.nombre,
    estudiantes: m._count?.inscripciones ?? 0, actividades: m._count?.actividades ?? 0,
    etiqueta: (m.icono || '📖') + ' ' + m.nombre + ' · ' + g.nombre
  })))), [periodos])

  const params = new URLSearchParams(window.location.search)
  const [materiaId, setMateriaIdState] = useState(() => parseInt(params.get('materia')) || parseInt(localStorage.getItem(claveMemoria)) || null)

  useEffect(() => {
    if (materias.length && (!materiaId || !materias.some(m => m.id === materiaId))) setMateriaIdState(materias[0].id)
  }, [materias])

  const setMateriaId = id => { setMateriaIdState(id); if (id) localStorage.setItem(claveMemoria, id) }
  return { materias, materiaId, setMateriaId, materia: materias.find(m => m.id === materiaId) || null, loading }
}
