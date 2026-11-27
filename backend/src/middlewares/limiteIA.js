// Límite simple en memoria para proteger el consumo de IA (por usuario).
const ventanas = new Map()
const VENTANA_MS = 60 * 1000
const MAX = parseInt(process.env.IA_LIMITE_POR_MINUTO || '30')

module.exports = function limiteIA(req, res, next) {
  const id = req.usuario?.id || req.ip
  const ahora = Date.now()
  const v = (ventanas.get(id) || []).filter(t => ahora - t < VENTANA_MS)
  if (v.length >= MAX) return res.status(429).json({ message: 'Estás usando la IA muy rápido. Espera un minuto 🙏' })
  v.push(ahora)
  ventanas.set(id, v)
  next()
}
