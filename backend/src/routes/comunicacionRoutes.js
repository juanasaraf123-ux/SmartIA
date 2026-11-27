const express = require('express')
const router = express.Router()
const c = require('../controllers/comunicacionController')
const { verificarToken, soloProfesor } = require('../middlewares/authMiddleware')

router.use(verificarToken)
router.get('/contactos', c.getContactos)
router.get('/no-leidos', c.noLeidos)
router.get('/conversacion/:userId', c.getConversacion)
router.post('/mensajes', c.enviarMensaje)
router.post('/mensaje-grupal', soloProfesor, c.mensajeGrupal)
router.get('/anuncios', c.getAnuncios)
router.post('/anuncios', soloProfesor, c.crearAnuncio)
router.delete('/anuncios/:id', soloProfesor, c.eliminarAnuncio)

module.exports = router
