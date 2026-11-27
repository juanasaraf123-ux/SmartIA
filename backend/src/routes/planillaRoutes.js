const express = require('express')
const router = express.Router()
const p = require('../controllers/planillaController')
const { verificarToken, soloProfesor } = require('../middlewares/authMiddleware')

router.use(verificarToken, soloProfesor)
router.get('/materia/:materiaId', p.getPlanilla)
router.put('/nota', p.guardarNota)
router.get('/actividad/:actividadId/entregas', p.getEntregasActividad)
router.put('/actividad/:actividadId', p.configurarActividad)
router.post('/actividad/:actividadId/aprobar-ia', p.aprobarSugerencias)

module.exports = router
