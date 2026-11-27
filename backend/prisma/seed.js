// Datos de demostración: npm run seed
// Crea un profesor, 5 estudiantes, una materia con actividades, entregas y un quiz.
require('dotenv').config()
const bcrypt = require('bcryptjs')
const prisma = require('../src/utils/prisma')

const dias = n => new Date(Date.now() + n * 24 * 60 * 60 * 1000)

async function main() {
  const hash = await bcrypt.hash('demo1234', 10)

  const existe = await prisma.user.findUnique({ where: { email: 'profe@demo.com' } })
  if (existe) { console.log('Los datos demo ya existen (profe@demo.com).'); return }

  const profe = await prisma.user.create({
    data: { nombre: 'Laura Martínez', email: 'profe@demo.com', password: hash, rol: 'PROFESOR', membresiaActiva: true, membresiaTipo: 'anual', membresiaVence: dias(365) }
  })
  const nombres = ['Andrés Gómez', 'Valentina Ríos', 'Samuel Torres', 'Mariana López', 'Juan Pablo Díaz']
  const estudiantes = []
  for (let i = 0; i < nombres.length; i++) {
    estudiantes.push(await prisma.user.create({
      data: { nombre: nombres[i], email: `estudiante${i + 1}@demo.com`, password: hash, rol: 'ESTUDIANTE', membresiaActiva: true }
    }))
  }

  const periodo = await prisma.periodo.create({ data: { nombre: 'Periodo — 2026-II', profesorId: profe.id, fechaInicio: dias(-60), fechaFin: dias(60) } })
  const grado = await prisma.grado.create({ data: { nombre: 'Décimo A', periodoId: periodo.id } })
  const materia = await prisma.materia.create({ data: { nombre: 'Ciencias Naturales', icono: '🔬', codigo: 'CIEN10', gradoId: grado.id } })
  for (const e of estudiantes) await prisma.inscripcion.create({ data: { estudianteId: e.id, materiaId: materia.id } })

  const rubrica = [
    { criterio: 'Comprensión del concepto', descripcion: 'Explica correctamente qué es la fotosíntesis y su importancia', puntos: 4 },
    { criterio: 'Ecuación y elementos', descripcion: 'Identifica reactivos, productos y el papel de la luz y la clorofila', puntos: 3 },
    { criterio: 'Ejemplo de la vida real', descripcion: 'Relaciona el tema con un ejemplo cotidiano', puntos: 2 },
    { criterio: 'Redacción', descripcion: 'Escribe con claridad y buena ortografía', puntos: 1 },
  ]

  const a1 = await prisma.actividad.create({
    data: {
      titulo: 'Explica la fotosíntesis', descripcion: 'Escribe un texto corto explicando la fotosíntesis, su ecuación y un ejemplo de la vida real.',
      fechaInicio: dias(-20), fechaLimite: dias(-10), materiaId: materia.id, rubrica,
      contenidos: { create: [{ tipo: 'explicacion', label: 'Instrucciones', icono: '📋', texto: 'Mínimo un párrafo. Incluye la ecuación química y un ejemplo.' }] }
    }
  })
  const a2 = await prisma.actividad.create({
    data: { titulo: 'Informe: la célula', descripcion: 'Describe las partes de la célula animal y vegetal y sus diferencias.', fechaInicio: dias(-9), fechaLimite: dias(-2), materiaId: materia.id }
  })
  const a3 = await prisma.actividad.create({
    data: { titulo: 'Ecosistemas de Colombia', descripcion: 'Investiga un ecosistema colombiano y explica sus cadenas tróficas.', fechaInicio: dias(-1), fechaLimite: dias(5), materiaId: materia.id }
  })

  const textos1 = [
    'La fotosíntesis es el proceso por el cual las plantas convierten la luz del sol en energía química. Usan dióxido de carbono y agua y producen glucosa y oxígeno: 6CO2 + 6H2O + luz → C6H12O6 + 6O2. Ocurre en los cloroplastos gracias a la clorofila. Un ejemplo es el pasto del parque, que produce el oxígeno que respiramos.',
    'la fotosintesis es cuando las plantas comen luz. es importante porque si no las plantas se mueren',
    'Las plantas hacen fotosíntesis en las hojas. Toman agua de la raíz y CO2 del aire y con la luz del sol producen azúcar y liberan oxígeno. Por eso en la finca de mi abuelo las plantas crecen más donde hay sol.',
    null,
    'La fotosíntesis transforma energía lumínica en química. Reactivos: CO2 y H2O. Productos: glucosa y O2. La clorofila absorbe la luz. Sin fotosíntesis no habría cadenas alimenticias ni oxígeno en la atmósfera, por ejemplo los cultivos de café dependen de ella.',
  ]
  const notas1 = [9.5, 3.5, 7.5, null, 9]
  for (let i = 0; i < estudiantes.length; i++) {
    await prisma.entrega.create({
      data: {
        estudianteId: estudiantes[i].id, actividadId: a1.id, texto: textos1[i], entregado: !!textos1[i],
        fechaEntrega: textos1[i] ? dias(-12) : null,
        calificacion: notas1[i], calificadoEn: notas1[i] != null ? dias(-9) : null,
        retroalimentacion: notas1[i] != null ? (notas1[i] >= 7 ? '¡Muy buen trabajo! Explicaste con claridad el proceso.' : 'Te falta explicar la ecuación y los elementos. Repasa el tema y pregúntame si tienes dudas.') : null
      }
    })
  }
  const textos2 = [
    'La célula animal tiene membrana, citoplasma, núcleo y mitocondrias. La vegetal además tiene pared celular, cloroplastos y una vacuola grande.',
    null,
    'La célula es la unidad básica de la vida. Las vegetales tienen pared celular y cloroplastos, las animales no. Ambas tienen núcleo y mitocondrias.',
    'Celula animal: redonda. Celula vegetal: cuadrada.',
    'Ambas células son eucariotas. La vegetal tiene pared de celulosa, cloroplastos para la fotosíntesis y una vacuola central; la animal tiene centriolos y vacuolas pequeñas.',
  ]
  for (let i = 0; i < estudiantes.length; i++) {
    await prisma.entrega.create({ data: { estudianteId: estudiantes[i].id, actividadId: a2.id, texto: textos2[i], entregado: !!textos2[i], fechaEntrega: textos2[i] ? dias(-3) : null } })
  }
  for (const e of estudiantes) await prisma.entrega.create({ data: { estudianteId: e.id, actividadId: a3.id, entregado: false } })

  const quiz = await prisma.quiz.create({
    data: {
      titulo: 'Quiz: biomoléculas', materiaId: materia.id, fechaLimite: dias(-5),
      preguntas: { create: [
        { texto: '¿Cuál es la principal fuente de energía inmediata de la célula?', opciones: ['Glucosa', 'Agua', 'ADN', 'Sal'], correcta: 0 },
        { texto: '¿Qué biomolécula forma las enzimas?', opciones: ['Lípidos', 'Proteínas', 'Carbohidratos', 'Vitaminas'], correcta: 1 },
      ] }
    }
  })
  const notasQuiz = [10, 5, 7.5, 2.5, 10]
  for (let i = 0; i < estudiantes.length; i++) await prisma.intentoQuiz.create({ data: { estudianteId: estudiantes[i].id, quizId: quiz.id, nota: notasQuiz[i] } })

  await prisma.anuncio.create({ data: { titulo: 'Salida pedagógica al Jardín Botánico', texto: 'El próximo viernes visitaremos el Jardín Botánico. Traigan cuaderno de campo y gorra.', importante: true, materiaId: materia.id, autorId: profe.id } })
  await prisma.mensajeDirecto.create({ data: { texto: '¡Hola Valentina! Vi tu entrega de fotosíntesis. ¿Te gustaría que la repasemos juntos el jueves?', remitenteId: profe.id, destinatarioId: estudiantes[1].id, materiaId: materia.id } })

  console.log('✅ Datos demo creados')
  console.log('   Profesor:    profe@demo.com / demo1234')
  console.log('   Estudiantes: estudiante1@demo.com ... estudiante5@demo.com / demo1234')
  console.log('   Clave de matrícula: CIEN10')
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => prisma.$disconnect())
