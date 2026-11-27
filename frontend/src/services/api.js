import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

// ── Auth ────────────────────────────────────────────────────────────────────
export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  pagarMembresia: (data, token) => axios.post(API_URL + '/auth/pagar-membresia', data, {
    headers: { Authorization: 'Bearer ' + token }
  }),
  renovarMembresia: (data, token) => axios.post(API_URL + '/auth/renovar-membresia', data, {
    headers: { Authorization: 'Bearer ' + token }
  }),
  miPerfil: () => api.get('/auth/perfil'),
  cambiarPassword: (data) => api.put('/auth/cambiar-password', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  verifyResetCode: (data) => api.post('/auth/verify-reset-code', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
}

// ── Admin ───────────────────────────────────────────────────────────────────
export const adminService = {
  getStats: () => api.get('/admin/stats'),
  getProfesores: () => api.get('/admin/profesores'),
  getEstudiantes: () => api.get('/admin/estudiantes'),
  getPagos: () => api.get('/admin/pagos'),
  toggleUsuario: (id) => api.put('/admin/usuarios/' + id + '/toggle'),
  eliminarUsuario: (id) => api.delete('/admin/usuarios/' + id),
  renovarMembresia: (data, token) => axios.post(API_URL + '/auth/renovar-membresia', data, {
  headers: { Authorization: 'Bearer ' + token }
}),
}

// ── Estructura académica ────────────────────────────────────────────────────
export const academicService = {
  // Profesor - Estructura
  getEstructura: () => api.get('/academic/estructura'),

  // Profesor - Periodos
  crearPeriodo: (data) => api.post('/academic/periodos', data),
  editarPeriodo: (id, data) => api.put('/academic/periodos/' + id, data),
  eliminarPeriodo: (id) => api.delete('/academic/periodos/' + id),

  // Profesor - Grados
  crearGrado: (data) => api.post('/academic/grados', data),
  editarGrado: (id, data) => api.put('/academic/grados/' + id, data),
  eliminarGrado: (id) => api.delete('/academic/grados/' + id),

  // Profesor - Materias
  crearMateria: (data) => api.post('/academic/materias', data),
  editarMateria: (id, data) => api.put('/academic/materias/' + id, data),
  eliminarMateria: (id) => api.delete('/academic/materias/' + id),
  setCodigo: (id, codigo) => api.put('/academic/materias/' + id + '/codigo', { codigo }),

  // Profesor - Actividades
  crearActividad: (data) => api.post('/academic/actividades', data),
  editarActividad: (id, data) => api.put('/academic/actividades/' + id, data),
  eliminarActividad: (id) => api.delete('/academic/actividades/' + id),
  getActividades: (materiaId) => api.get('/academic/materias/' + materiaId + '/actividades'),
  calificarEntrega: (actividadId, estudianteId, calificacion, retroalimentacion) => api.put('/academic/actividades/' + actividadId + '/calificar/' + estudianteId, { calificacion, retroalimentacion }),

  // Estudiante
  inscribirseConCodigo: (codigo) => api.post('/academic/inscribirse', { codigo }),
  getMisInscripciones: () => api.get('/academic/mis-inscripciones'),
  entregarActividad: (actividadId, data) => api.post('/academic/actividades/' + actividadId + '/entregar', data),
  responderForo: (actividadId, respuesta) => api.post('/academic/actividades/' + actividadId + '/foro', { respuesta }),

  getEstadisticas: () => api.get('/academic/estadisticas'),
}



// ── IA ──────────────────────────────────────────────────────────────────────
export const iaService = {
  chat: (data) => api.post('/ia/chat', data),
}

// ── Cursos (legacy) ─────────────────────────────────────────────────────────
export const cursoService = {
  misCursos: () => api.get('/academic/estructura'),
  cursosInscritos: () => api.get('/academic/mis-inscripciones'),
}

// ── Foro ──────────────────────────────────────────────────────────────────
export const foroService = {
  crearForo: (data) => api.post('/foros', data),
  getForosMateria: (materiaId) => api.get('/foros/materia/' + materiaId),
  editarForo: (id, data) => api.put('/foros/' + id, data),
  eliminarForo: (id) => api.delete('/foros/' + id),
  publicar: (foroTemaId, texto) => api.post('/foros/' + foroTemaId + '/publicar', { texto }),
  editarPublicacion: (id, texto) => api.put('/foros/publicacion/' + id, { texto }),
  eliminarPublicacion: (id, motivo) => api.delete('/foros/publicacion/' + id, { data: { motivo } }),
  comentar: (publicacionId, texto) => api.post('/foros/publicacion/' + publicacionId + '/comentar', { texto }),
  getNotificaciones: () => api.get('/foros/notificaciones/mias'),
  marcarNotiLeida: (id) => api.put('/foros/notificaciones/' + id + '/leida'),
}

export const quizService = {
  crearQuiz: (data) => api.post('/quiz', data),
  getQuizzesMateria: (materiaId) => api.get('/quiz/materia/' + materiaId),
  eliminarQuiz: (id) => api.delete('/quiz/' + id),
  responderQuiz: (id, respuestas) => api.post('/quiz/' + id + '/responder', { respuestas }),
}
export default api
// ── IA avanzada ─────────────────────────────────────────────────────────────
export const iaPro = {
  chat: (data) => api.post('/ia/chat', data),
  // Profesor
  calificarEntrega: (entregaId, aplicar = false) => api.post('/ia/calificar/entrega/' + entregaId, { aplicar }),
  calificarActividad: (actividadId, data = {}) => api.post('/ia/calificar/actividad/' + actividadId, data),
  rubrica: (data) => api.post('/ia/rubrica', data),
  actividad: (data) => api.post('/ia/actividad', data),
  quiz: (data) => api.post('/ia/quiz', data),
  herramienta: (herramienta, campos) => api.post('/ia/herramienta', { herramienta, campos }),
  redactarMensaje: (data) => api.post('/ia/redactar-mensaje', data),
  insights: (materiaId) => api.post('/ia/insights/' + materiaId),
  resumenForo: (foroTemaId) => api.post('/ia/resumen-foro/' + foroTemaId),
  recursos: () => api.get('/ia/recursos'),
  guardarRecurso: (data) => api.post('/ia/recursos', data),
  eliminarRecurso: (id) => api.delete('/ia/recursos/' + id),
  // Estudiante
  tutor: (data) => api.post('/ia/tutor', data),
  conversacion: (contexto) => api.get('/ia/conversacion/' + contexto),
  borrarConversacion: (contexto) => api.delete('/ia/conversacion/' + contexto),
  ruta: () => api.post('/ia/ruta'),
  flashcards: (data) => api.post('/ia/flashcards', data),
  practica: (data) => api.post('/ia/practica', data),
  revisarBorrador: (actividadId, texto) => api.post('/ia/revisar-borrador/' + actividadId, { texto }),
}

// ── Planilla de notas ───────────────────────────────────────────────────────
export const planillaService = {
  get: (materiaId) => api.get('/planilla/materia/' + materiaId),
  guardarNota: (data) => api.put('/planilla/nota', data),
  entregas: (actividadId) => api.get('/planilla/actividad/' + actividadId + '/entregas'),
  configurar: (actividadId, data) => api.put('/planilla/actividad/' + actividadId, data),
  aprobarIA: (actividadId, entregaIds) => api.post('/planilla/actividad/' + actividadId + '/aprobar-ia', { entregaIds }),
}

// ── Comunicación ────────────────────────────────────────────────────────────
export const comunicacionService = {
  contactos: () => api.get('/comunicacion/contactos'),
  noLeidos: () => api.get('/comunicacion/no-leidos'),
  conversacion: (userId, desde) => api.get('/comunicacion/conversacion/' + userId, { params: desde ? { desde } : {} }),
  enviar: (data) => api.post('/comunicacion/mensajes', data),
  grupal: (data) => api.post('/comunicacion/mensaje-grupal', data),
  anuncios: () => api.get('/comunicacion/anuncios'),
  crearAnuncio: (data) => api.post('/comunicacion/anuncios', data),
  eliminarAnuncio: (id) => api.delete('/comunicacion/anuncios/' + id),
}

export const errorMsg = (err, def = 'Ocurrió un error') => err?.response?.data?.message || def
