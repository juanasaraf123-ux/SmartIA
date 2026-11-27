// Motor de IA de EduSmart. Usa Groq (API compatible con OpenAI).
const Groq = require('groq-sdk')

const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
const FAST_MODEL = process.env.GROQ_FAST_MODEL || MODEL

let client = null
const getClient = () => {
  if (!process.env.GROQ_API_KEY) {
    const err = new Error('Falta GROQ_API_KEY en el archivo .env del backend')
    err.status = 503
    throw err
  }
  if (!client) client = new Groq({ apiKey: process.env.GROQ_API_KEY, ...(process.env.GROQ_BASE_URL ? { baseURL: process.env.GROQ_BASE_URL } : {}) })
  return client
}

const BASE = 'Eres EduSmart AI+, una IA educativa experta en pedagogía latinoamericana. Respondes SIEMPRE en español neutro, con calidez y precisión.'

/** Texto libre (markdown). */
async function generar({ system, messages = [], prompt, maxTokens = 1500, temperature = 0.6, fast = false }) {
  const msgs = [{ role: 'system', content: BASE + '\n' + (system || '') }, ...messages]
  if (prompt) msgs.push({ role: 'user', content: prompt })
  const r = await getClient().chat.completions.create({
    model: fast ? FAST_MODEL : MODEL,
    messages: msgs,
    max_tokens: maxTokens,
    temperature
  })
  return r.choices[0]?.message?.content?.trim() || ''
}

/** Respuesta estructurada en JSON. Reintenta una vez si el JSON llega roto. */
async function generarJSON({ system, prompt, maxTokens = 2000, temperature = 0.3 }) {
  const msgs = [
    { role: 'system', content: BASE + '\n' + (system || '') + '\nResponde ÚNICAMENTE con un objeto JSON válido, sin texto adicional ni bloques de código.' },
    { role: 'user', content: prompt }
  ]
  for (let intento = 0; intento < 2; intento++) {
    const r = await getClient().chat.completions.create({
      model: MODEL,
      messages: msgs,
      max_tokens: maxTokens,
      temperature,
      response_format: { type: 'json_object' }
    })
    const raw = r.choices[0]?.message?.content || ''
    const json = parseJSON(raw)
    if (json) return json
  }
  throw new Error('La IA no devolvió un formato válido. Intenta de nuevo.')
}

function parseJSON(raw) {
  try { return JSON.parse(raw) } catch {}
  const m = raw.match(/\{[\s\S]*\}/)
  if (m) { try { return JSON.parse(m[0]) } catch {} }
  return null
}

/** Manejo de errores uniforme para los endpoints de IA. */
function errorIA(res, err, contexto = 'IA') {
  console.error('ERROR ' + contexto + ':', err.message)
  const status = err.status === 503 ? 503 : err.status === 429 ? 429 : 500
  const message = status === 429
    ? 'La IA está muy ocupada en este momento. Espera unos segundos e intenta otra vez.'
    : status === 503 ? err.message : 'No se pudo completar la solicitud de IA: ' + err.message
  res.status(status).json({ message })
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const redondear = n => Math.round(n * 10) / 10

module.exports = { generar, generarJSON, errorIA, clamp, redondear, MODEL }
