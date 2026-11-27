const prisma = require('../utils/prisma')
const { materiaDelProfesor } = require('../utils/permisos')

const usuarioSel = { id: true, nombre: true, email: true, rol: true }

/** Materias que comparten profesor y estudiante (para validar que pueden hablar). */
async function materiasCompartidas(profesorId, estudianteId) {
  const ins = await prisma.inscripcion.findMany({
    where: { estudianteId, materia: { grado: { periodo: { profesorId } } } },
    include: { materia: { select: { id: true, nombre: true, icono: true } } }
  })
  return ins.map(i => i.materia)
}

// Lista de contactos con último mensaje y no leídos
const getContactos = async (req, res) => {
  try {
    const yo = req.usuario.id
    const esProf = req.usuario.rol === 'PROFESOR'
    const mapa = new Map()

    if (esProf) {
      const ins = await prisma.inscripcion.findMany({
        where: { materia: { grado: { periodo: { profesorId: yo } } } },
        include: { estudiante: { select: usuarioSel }, materia: { select: { id: true, nombre: true, icono: true, grado: { select: { nombre: true } } } } }
      })
      for (const i of ins) {
        const c = mapa.get(i.estudianteId) || { usuario: i.estudiante, materias: [] }
        c.materias.push({ id: i.materia.id, nombre: i.materia.nombre, icono: i.materia.icono, grado: i.materia.grado.nombre })
        mapa.set(i.estudianteId, c)
      }
    } else {
      const ins = await prisma.inscripcion.findMany({
        where: { estudianteId: yo },
        include: { materia: { select: { id: true, nombre: true, icono: true, grado: { select: { nombre: true, periodo: { select: { profesor: { select: usuarioSel } } } } } } } }
      })
      for (const i of ins) {
        const prof = i.materia.grado.periodo.profesor
        const c = mapa.get(prof.id) || { usuario: prof, materias: [] }
        c.materias.push({ id: i.materia.id, nombre: i.materia.nombre, icono: i.materia.icono, grado: i.materia.grado.nombre })
        mapa.set(prof.id, c)
      }
    }

    const ids = [...mapa.keys()]
    if (ids.length) {
      const mensajes = await prisma.mensajeDirecto.findMany({
        where: { OR: [{ remitenteId: yo, destinatarioId: { in: ids } }, { destinatarioId: yo, remitenteId: { in: ids } }] },
        orderBy: { createdAt: 'desc' }
      })
      for (const m of mensajes) {
        const otro = m.remitenteId === yo ? m.destinatarioId : m.remitenteId
        const c = mapa.get(otro)
        if (!c.ultimo) c.ultimo = { texto: m.texto, createdAt: m.createdAt, mio: m.remitenteId === yo }
        if (m.destinatarioId === yo && !m.leido) c.noLeidos = (c.noLeidos || 0) + 1
      }
    }

    const contactos = [...mapa.values()]
      .map(c => ({ ...c, noLeidos: c.noLeidos || 0 }))
      .sort((a, b) => (b.ultimo ? new Date(b.ultimo.createdAt) : 0) - (a.ultimo ? new Date(a.ultimo.createdAt) : 0) || a.usuario.nombre.localeCompare(b.usuario.nombre))
    res.json(contactos)
  } catch (err) {
    console.error('ERROR CONTACTOS:', err)
    res.status(500).json({ message: 'Error obteniendo contactos', error: err.message })
  }
}

async function puedenHablar(a, b) {
  const [ua, ub] = await Promise.all([
    prisma.user.findUnique({ where: { id: a }, select: { rol: true } }),
    prisma.user.findUnique({ where: { id: b }, select: { rol: true } })
  ])
  if (!ua || !ub) return false
  if (ua.rol === 'PROFESOR' && ub.rol === 'ESTUDIANTE') return (await materiasCompartidas(a, b)).length > 0
  if (ua.rol === 'ESTUDIANTE' && ub.rol === 'PROFESOR') return (await materiasCompartidas(b, a)).length > 0
  return false
}

const getConversacion = async (req, res) => {
  try {
    const yo = req.usuario.id
    const otro = parseInt(req.params.userId)
    if (!await puedenHablar(yo, otro)) return res.status(403).json({ message: 'No puedes conversar con este usuario' })
    const desde = req.query.desde ? new Date(req.query.desde) : null
    const mensajes = await prisma.mensajeDirecto.findMany({
      where: {
        OR: [{ remitenteId: yo, destinatarioId: otro }, { remitenteId: otro, destinatarioId: yo }],
        ...(desde ? { createdAt: { gt: desde } } : {})
      },
      orderBy: { createdAt: 'asc' },
      take: 300
    })
    await prisma.mensajeDirecto.updateMany({ where: { remitenteId: otro, destinatarioId: yo, leido: false }, data: { leido: true } })
    res.json(mensajes)
  } catch (err) {
    res.status(500).json({ message: 'Error obteniendo conversación', error: err.message })
  }
}

const enviarMensaje = async (req, res) => {
  try {
    const yo = req.usuario.id
    const { destinatarioId, texto, materiaId } = req.body
    if (!texto?.trim()) return res.status(400).json({ message: 'El mensaje está vacío' })
    if (texto.length > 4000) return res.status(400).json({ message: 'El mensaje es demasiado largo' })
    const dest = parseInt(destinatarioId)
    if (!await puedenHablar(yo, dest)) return res.status(403).json({ message: 'No puedes escribirle a este usuario' })

    const mensaje = await prisma.mensajeDirecto.create({
      data: { texto: texto.trim(), remitenteId: yo, destinatarioId: dest, materiaId: materiaId ? parseInt(materiaId) : null }
    })
    // Una notificación por conversación mientras haya mensajes sin leer
    const pendientes = await prisma.mensajeDirecto.count({ where: { remitenteId: yo, destinatarioId: dest, leido: false } })
    if (pendientes === 1) {
      const remitente = await prisma.user.findUnique({ where: { id: yo }, select: { nombre: true, rol: true } })
      await prisma.notificacion.create({
        data: {
          userId: dest,
          tipo: 'mensaje',
          titulo: 'Nuevo mensaje de ' + remitente.nombre,
          mensaje: texto.trim().slice(0, 120),
          ruta: (remitente.rol === 'PROFESOR' ? '/estudiante/mensajes?con=' : '/profesor/mensajes?con=') + yo
        }
      })
    }
    res.status(201).json(mensaje)
  } catch (err) {
    res.status(500).json({ message: 'Error enviando mensaje', error: err.message })
  }
}

// Profesor: mismo mensaje a todos los estudiantes de una materia (o a una lista)
const mensajeGrupal = async (req, res) => {
  try {
    const { materiaId, texto, estudianteIds } = req.body
    if (!texto?.trim()) return res.status(400).json({ message: 'El mensaje está vacío' })
    const materia = await materiaDelProfesor(materiaId, req.usuario.id, { inscripciones: true })
    if (!materia) return res.status(403).json({ message: 'Sin permiso' })
    let destinos = materia.inscripciones.map(i => i.estudianteId)
    if (Array.isArray(estudianteIds) && estudianteIds.length) destinos = destinos.filter(id => estudianteIds.map(Number).includes(id))
    await prisma.mensajeDirecto.createMany({
      data: destinos.map(d => ({ texto: texto.trim(), remitenteId: req.usuario.id, destinatarioId: d, materiaId: materia.id }))
    })
    await prisma.notificacion.createMany({
      data: destinos.map(d => ({
        userId: d, tipo: 'mensaje', titulo: 'Mensaje de tu profesor · ' + materia.nombre,
        mensaje: texto.trim().slice(0, 120), ruta: '/estudiante/mensajes?con=' + req.usuario.id
      }))
    })
    res.json({ enviados: destinos.length })
  } catch (err) {
    res.status(500).json({ message: 'Error enviando mensaje grupal', error: err.message })
  }
}

const noLeidos = async (req, res) => {
  try {
    const total = await prisma.mensajeDirecto.count({ where: { destinatarioId: req.usuario.id, leido: false } })
    res.json({ total })
  } catch (err) {
    res.status(500).json({ message: 'Error', error: err.message })
  }
}

// ── ANUNCIOS ────────────────────────────────────────────────────────────────

const crearAnuncio = async (req, res) => {
  try {
    const { materiaId, titulo, texto, importante = false } = req.body
    if (!titulo?.trim() || !texto?.trim()) return res.status(400).json({ message: 'Título y texto requeridos' })
    const materia = await materiaDelProfesor(materiaId, req.usuario.id, { inscripciones: true })
    if (!materia) return res.status(403).json({ message: 'Sin permiso' })
    const anuncio = await prisma.anuncio.create({
      data: { titulo: titulo.trim(), texto: texto.trim(), importante: !!importante, materiaId: materia.id, autorId: req.usuario.id }
    })
    if (materia.inscripciones.length) {
      await prisma.notificacion.createMany({
        data: materia.inscripciones.map(i => ({
          userId: i.estudianteId,
          tipo: 'anuncio',
          titulo: (importante ? '📌 Importante: ' : '📢 ') + titulo.trim(),
          mensaje: materia.nombre + ' · ' + texto.trim().slice(0, 100),
          ruta: '/estudiante/mensajes?tab=anuncios'
        }))
      })
    }
    res.status(201).json(anuncio)
  } catch (err) {
    res.status(500).json({ message: 'Error creando anuncio', error: err.message })
  }
}

const getAnuncios = async (req, res) => {
  try {
    const esProf = req.usuario.rol === 'PROFESOR'
    const where = esProf
      ? { autorId: req.usuario.id }
      : { materia: { inscripciones: { some: { estudianteId: req.usuario.id } } } }
    const anuncios = await prisma.anuncio.findMany({
      where,
      orderBy: [{ importante: 'desc' }, { createdAt: 'desc' }],
      take: 100,
      include: { materia: { select: { id: true, nombre: true, icono: true, grado: { select: { nombre: true } } } }, autor: { select: { id: true, nombre: true } } }
    })
    res.json(anuncios)
  } catch (err) {
    res.status(500).json({ message: 'Error obteniendo anuncios', error: err.message })
  }
}

const eliminarAnuncio = async (req, res) => {
  try {
    const a = await prisma.anuncio.findUnique({ where: { id: parseInt(req.params.id) } })
    if (!a || a.autorId !== req.usuario.id) return res.status(404).json({ message: 'No encontrado' })
    await prisma.anuncio.delete({ where: { id: a.id } })
    res.json({ message: 'Anuncio eliminado' })
  } catch (err) {
    res.status(500).json({ message: 'Error eliminando anuncio', error: err.message })
  }
}

module.exports = { getContactos, getConversacion, enviarMensaje, mensajeGrupal, noLeidos, crearAnuncio, getAnuncios, eliminarAnuncio }
