const prisma = require('./prisma')

/** Devuelve la materia si pertenece al profesor, si no null. */
async function materiaDelProfesor(materiaId, profesorId, include = {}) {
  const materia = await prisma.materia.findUnique({
    where: { id: parseInt(materiaId) },
    include: { grado: { include: { periodo: true } }, ...include }
  })
  if (!materia || materia.grado.periodo.profesorId !== profesorId) return null
  return materia
}

/** Devuelve la actividad (con materia) si pertenece al profesor, si no null. */
async function actividadDelProfesor(actividadId, profesorId) {
  const actividad = await prisma.actividad.findUnique({
    where: { id: parseInt(actividadId) },
    include: { materia: { include: { grado: { include: { periodo: true } } } } }
  })
  if (!actividad || actividad.materia.grado.periodo.profesorId !== profesorId) return null
  return actividad
}

/** ¿El estudiante está inscrito en la materia? */
async function estaInscrito(estudianteId, materiaId) {
  const i = await prisma.inscripcion.findUnique({
    where: { estudianteId_materiaId: { estudianteId, materiaId: parseInt(materiaId) } }
  })
  return !!i
}

module.exports = { materiaDelProfesor, actividadDelProfesor, estaInscrito }
