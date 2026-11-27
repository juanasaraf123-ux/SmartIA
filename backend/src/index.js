const express = require('express')
const cors = require('cors')
require('dotenv').config()


const authRoutes     = require('./routes/authRoutes')
const academicRoutes = require('./routes/academicRoutes')
const iaRoutes       = require('./routes/iaRoutes')
const adminRoutes    = require('./routes/adminRoutes')
const foroRoutes     = require('./routes/foroRoutes')
const quizRoutes     = require('./routes/quizRoutes')
const planillaRoutes = require('./routes/planillaRoutes')
const comunicacionRoutes = require('./routes/comunicacionRoutes')


const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json({ limit: '2mb' }))

app.use('/api/auth',     authRoutes)
app.use('/api/admin',    adminRoutes)
app.use('/api/academic', academicRoutes)
app.use('/api/ia',       iaRoutes)
app.use('/api/foros',    foroRoutes)
app.use('/api/quiz',     quizRoutes)
app.use('/api/planilla', planillaRoutes)
app.use('/api/comunicacion', comunicacionRoutes)

app.get('/', (req, res) => res.json({ message: 'EduSmart API v3.0 🚀' }))

app.listen(PORT, () => console.log('Servidor en puerto ' + PORT))