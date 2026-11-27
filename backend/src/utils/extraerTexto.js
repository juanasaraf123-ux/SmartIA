// Extrae texto de los archivos entregados (PDF, Word, texto) para que la IA pueda leerlos.
const pdfParse = require('pdf-parse/lib/pdf-parse.js')
const mammoth = require('mammoth')

const MAX_BYTES = 15 * 1024 * 1024
const MAX_CHARS = 12000

async function extraerTextoArchivo(url, nombre = '') {
  if (!url) return null
  const ext = (nombre || url).split('?')[0].split('.').pop().toLowerCase()
  if (!['pdf', 'docx', 'txt', 'md', 'csv'].includes(ext)) return null
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (!r.ok) return null
    const buf = Buffer.from(await r.arrayBuffer())
    if (buf.length > MAX_BYTES) return null
    let texto = ''
    if (ext === 'pdf') texto = (await pdfParse(buf)).text
    else if (ext === 'docx') texto = (await mammoth.extractRawText({ buffer: buf })).value
    else texto = buf.toString('utf8')
    texto = texto.replace(/\n{3,}/g, '\n\n').trim()
    return texto.length > MAX_CHARS ? texto.slice(0, MAX_CHARS) + '\n[...texto recortado...]' : texto
  } catch (err) {
    console.error('No se pudo leer el archivo para la IA:', err.message)
    return null
  }
}

module.exports = { extraerTextoArchivo }
