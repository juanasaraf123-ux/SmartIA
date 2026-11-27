const express = require('express')
const router = express.Router()
const ia = require('../controllers/iaController')
const { verificarToken, soloProfesor, soloEstudiante } = require('../middlewares/authMiddleware')
const limiteIA = require('../middlewares/limiteIA')

router.use(verificarToken)

// Asistente global
router.post('/chat', limiteIA, ia.chat)

// Profesor · calificación
router.post('/calificar/entrega/:entregaId', soloProfesor, limiteIA, ia.calificarEntrega)
router.post('/calificar/actividad/:actividadId', soloProfesor, ia.calificarActividad)

// Profesor · generadores
router.post('/rubrica', soloProfesor, limiteIA, ia.generarRubrica)
router.post('/actividad', soloProfesor, limiteIA, ia.generarActividad)
router.post('/quiz', soloProfesor, limiteIA, ia.generarQuiz)
router.post('/herramienta', soloProfesor, limiteIA, ia.herramienta)
router.post('/redactar-mensaje', soloProfesor, limiteIA, ia.redactarMensaje)
router.post('/insights/:materiaId', soloProfesor, limiteIA, ia.insights)
router.post('/resumen-foro/:foroTemaId', soloProfesor, limiteIA, ia.resumenForo)

// Profesor · biblioteca
router.get('/recursos', soloProfesor, ia.listarRecursos)
router.post('/recursos', soloProfesor, ia.guardarRecurso)
router.delete('/recursos/:id', soloProfesor, ia.eliminarRecurso)

// Estudiante · aprende con IA
router.post('/tutor', soloEstudiante, limiteIA, ia.tutor)
router.get('/conversacion/:contexto', ia.getConversacion)
router.delete('/conversacion/:contexto', ia.borrarConversacion)
router.post('/ruta', soloEstudiante, limiteIA, ia.rutaAprendizaje)
router.post('/flashcards', limiteIA, ia.flashcards)
router.post('/practica', limiteIA, ia.practica)
router.post('/revisar-borrador/:actividadId', soloEstudiante, limiteIA, ia.revisarBorrador)

module.exports = router
