import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const FUNCIONES = [
  { i: '🧑‍⚖️', t: 'Califica en minutos, no en fines de semana', d: 'La IA lee cada entrega (texto, PDF o Word), la evalúa con tu rúbrica criterio por criterio y te propone nota y retroalimentación. Tú apruebas con un clic.', tag: 'Calificador IA' },
  { i: '📒', t: 'Planilla de notas que se llena sola', d: 'Las notas aprobadas pasan directo a la planilla con promedios ponderados. Exporta a Excel cuando quieras.', tag: 'Planilla' },
  { i: '🪄', t: '13 herramientas pedagógicas con IA', d: 'Planes de clase, unidades, exámenes con clave, quizzes publicables, rúbricas, lecturas niveladas, gamificación y comunicados.', tag: 'Estudio IA' },
  { i: '♿', t: 'Inclusión de verdad', d: 'Adapta cualquier material para TDAH, dislexia, baja visión, TEA o altas capacidades con enfoque DUA, en segundos.', tag: 'Adaptaciones NEE' },
  { i: '🔭', t: 'Detecta a quién perder antes de perderlo', d: 'Alertas tempranas de estudiantes en riesgo, temas débiles del grupo y acciones concretas para la próxima semana.', tag: 'Insights IA' },
  { i: '💬', t: 'Comunicación directa y cálida', d: 'Chat privado con cada estudiante, mensajes a todo el grupo y anuncios. La IA te ayuda a escribir con el tono justo.', tag: 'Mensajes' },
]
const ESTUDIANTE = [
  { i: '🤔', t: 'Tutor socrático 24/7', d: 'Guía con preguntas, no regala respuestas. Recuerda lo que hablaron.' },
  { i: '🗺️', t: 'Ruta de estudio personal', d: 'Un plan de 7 días basado en sus notas y en lo que su profesor le pidió mejorar.' },
  { i: '📝', t: 'Revisión antes de entregar', d: 'Checklist contra la rúbrica y preguntas guía, sin hacerle el trabajo.' },
  { i: '🃏', t: 'Flashcards y práctica adaptativa', d: 'Sube o baja de nivel según sus aciertos. XP, niveles y rachas.' },
]
const COMPARA = [
  ['Califica entregas con tu rúbrica', true, false],
  ['Lee PDF y Word de los estudiantes', true, false],
  ['Planilla de notas integrada', true, true],
  ['Alertas tempranas de riesgo académico', true, false],
  ['Adaptaciones para NEE en segundos', true, false],
  ['Tutor IA que no hace la tarea', true, false],
  ['Plan de estudio personalizado por estudiante', true, false],
  ['Chat profesor–estudiante y anuncios', true, true],
  ['100% en español, pensado para Latinoamérica', true, false],
]
const FAQ = [
  ['¿La IA pone las notas sola?', 'No, a menos que tú lo decidas. La IA propone nota y retroalimentación; tú revisas, editas y apruebas. Siempre tienes la última palabra.'],
  ['¿Los estudiantes pueden usar la IA para copiar?', 'El tutor está diseñado para guiar con preguntas y nunca resolver tareas completas. Además, el calificador marca alertas como posible texto generado por IA o instrucciones sospechosas.'],
  ['¿Cuánto cuesta para los estudiantes?', 'Nada. Los estudiantes se inscriben gratis con la clave de matrícula de tu materia.'],
  ['¿Puedo exportar mis notas?', 'Sí, la planilla se exporta a Excel/Google Sheets en un clic y también se puede imprimir.'],
]

export default function Landing() {
  const navigate = useNavigate()
  const [paso, setPaso] = useState(0)
  useEffect(() => { const t = setInterval(() => setPaso(p => (p + 1) % 4), 2200); return () => clearInterval(t) }, [])

  return (
    <div style={{ background: '#0B0718', minHeight: '100vh', fontFamily: 'Poppins,sans-serif', color: '#E5E7EB', overflowX: 'hidden' }}>
      {/* Glow de fondo */}
      <div style={{ position: 'absolute', top: -200, left: '50%', transform: 'translateX(-50%)', width: 1100, height: 700, background: 'radial-gradient(ellipse at center, rgba(124,58,237,0.35), rgba(219,39,119,0.12) 45%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Nav */}
      <nav className="relative max-w-6xl mx-auto flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>🧠</div>
          <span className="font-extrabold text-lg text-white">EduSmart <span style={{ color: '#C4B5FD' }}>AI+</span></span>
        </div>
        <div className="flex items-center gap-2">
          <a href="#precios" className="hidden sm:block text-sm px-3 py-2" style={{ color: '#C4B5FD' }}>Precios</a>
          <button onClick={() => navigate('/login')} className="text-sm font-semibold px-4 py-2 rounded-xl" style={{ color: '#E5E7EB', border: '1px solid rgba(255,255,255,0.15)' }}>Iniciar sesión</button>
          <button onClick={() => navigate('/register')} className="text-sm font-semibold px-4 py-2 rounded-xl text-white" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)' }}>Empezar</button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative max-w-6xl mx-auto px-6 pt-14 pb-20 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <span className="inline-block text-xs font-bold px-3 py-1.5 rounded-full mb-5" style={{ background: 'rgba(219,39,119,0.15)', color: '#F9A8D4', border: '1px solid rgba(236,72,153,0.35)' }}>✨ La plataforma docente con IA en cada rincón</span>
          <h1 className="text-4xl md:text-6xl font-black leading-[1.05] text-white">Enseña más.<br /><span className="es-grad-text">Califica menos.</span></h1>
          <p className="text-lg mt-6 leading-relaxed" style={{ color: 'rgba(209,213,219,0.85)' }}>
            EduSmart AI+ califica entregas con tu rúbrica, llena tu planilla, crea material en segundos, detecta estudiantes en riesgo y le da a cada estudiante un tutor personal que <b className="text-white">guía sin hacer la tarea</b>.
          </p>
          <div className="flex gap-3 mt-8 flex-wrap">
            <button onClick={() => navigate('/register')} className="font-bold px-6 py-3.5 rounded-2xl text-white transition-transform hover:scale-[1.03]" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)', boxShadow: '0 12px 40px rgba(219,39,119,0.4)' }}>Crear mi cuenta docente →</button>
            <button onClick={() => navigate('/register')} className="font-semibold px-6 py-3.5 rounded-2xl" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}>Soy estudiante (gratis)</button>
          </div>
          <p className="text-xs mt-4" style={{ color: '#71717A' }}>Estudiantes siempre gratis · Cancela cuando quieras</p>
        </div>

        {/* Demo animada del calificador */}
        <div className="es-ai-border p-5" style={{ boxShadow: '0 40px 100px rgba(124,58,237,0.25)' }}>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-3 h-3 rounded-full bg-red-400/70" /><span className="w-3 h-3 rounded-full bg-yellow-400/70" /><span className="w-3 h-3 rounded-full bg-green-400/70" />
            <span className="text-xs ml-2" style={{ color: '#A1A1AA' }}>Calificador IA · Explica la fotosíntesis</span>
          </div>
          <div className="rounded-xl p-4 text-sm" style={{ background: 'rgba(0,0,0,0.3)', color: '#D1D5DB' }}>
            <p className="text-xs mb-1" style={{ color: '#A78BFA' }}>Entrega de Valentina R.</p>
            "La fotosíntesis transforma la luz en energía química. Las plantas usan CO₂ y agua y producen glucosa y oxígeno…"
          </div>
          <div className="mt-4 space-y-2.5">
            {[['Comprensión del concepto', 4, 4], ['Ecuación y elementos', 2.5, 3], ['Ejemplo de la vida real', 2, 2], ['Redacción', 1, 1]].map(([c, p, m], k) => (
              <div key={c} style={{ opacity: paso > k - 1 ? 1 : 0.25, transition: 'opacity .5s' }}>
                <div className="flex justify-between text-xs mb-1"><span className="text-white">{c}</span><span style={{ color: '#34D399' }} className="font-bold">{paso > k - 1 ? p : '…'}/{m}</span></div>
                <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}><div className="h-1.5 rounded-full" style={{ width: paso > k - 1 ? (p / m * 100) + '%' : '0%', background: '#34D399', transition: 'width .8s ease' }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl p-3" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)' }}>
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: '#6EE7B7' }}>Nota sugerida</p>
              <p className="text-3xl font-black" style={{ color: '#34D399' }}>9.5</p>
            </div>
            <span className="text-xs font-bold px-3 py-2 rounded-lg text-white" style={{ background: 'linear-gradient(135deg,#059669,#10B981)' }}>✅ Aprobar y pasar a planilla</span>
          </div>
        </div>
      </section>

      {/* Funciones docentes */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <p className="text-center text-xs font-bold uppercase tracking-[.2em]" style={{ color: '#F0ABFC' }}>Para docentes</p>
        <h2 className="text-center text-3xl md:text-4xl font-black text-white mt-2">Tu copiloto para todo el ciclo de enseñanza</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-10">
          {FUNCIONES.map(f => (
            <div key={f.t} className="es-card es-card-hover p-6">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl mb-4" style={{ background: 'linear-gradient(135deg,rgba(124,58,237,0.35),rgba(219,39,119,0.2))' }}>{f.i}</div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#A78BFA' }}>{f.tag}</p>
              <p className="font-bold text-white text-lg mt-1">{f.t}</p>
              <p className="text-sm mt-2 leading-relaxed" style={{ color: 'rgba(209,213,219,0.75)' }}>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Estudiantes */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="es-ai-border p-8 md:p-12">
          <div className="grid lg:grid-cols-[1fr_1.3fr] gap-10 items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: '#6EE7B7' }}>Para estudiantes · gratis</p>
              <h2 className="text-3xl font-black text-white mt-2">Cada estudiante con un tutor que lo conoce</h2>
              <p className="mt-4 leading-relaxed" style={{ color: 'rgba(209,213,219,0.8)' }}>Aprenden a su ritmo, con la retroalimentación de su profesor integrada, y sin atajos que les quiten el aprendizaje.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {ESTUDIANTE.map(e => (
                <div key={e.t} className="rounded-2xl p-4" style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.22)' }}>
                  <p className="text-2xl">{e.i}</p>
                  <p className="font-bold text-white mt-2">{e.t}</p>
                  <p className="text-sm mt-1" style={{ color: 'rgba(209,213,219,0.75)' }}>{e.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Comparación */}
      <section className="max-w-4xl mx-auto px-6 py-16">
        <h2 className="text-center text-3xl font-black text-white">Lo que no vas a encontrar en otro lado</h2>
        <div className="es-card mt-8 overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr style={{ background: 'rgba(124,58,237,0.12)' }}>
              <th className="text-left px-5 py-3 text-white">Función</th>
              <th className="px-4 py-3 es-grad-text font-black">EduSmart AI+</th>
              <th className="px-4 py-3" style={{ color: '#A1A1AA' }}>Aulas virtuales tradicionales</th>
            </tr></thead>
            <tbody>
              {COMPARA.map(([f, a, b]) => (
                <tr key={f} style={{ borderTop: '1px solid rgba(124,58,237,0.12)' }}>
                  <td className="px-5 py-3" style={{ color: '#D1D5DB' }}>{f}</td>
                  <td className="text-center text-lg">{a ? '✅' : '—'}</td>
                  <td className="text-center" style={{ color: '#52525B' }}>{b ? '✓' : '✕'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Precios */}
      <section id="precios" className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="text-center text-3xl md:text-4xl font-black text-white">Un precio simple</h2>
        <p className="text-center mt-2" style={{ color: '#A1A1AA' }}>Todo incluido. Los estudiantes nunca pagan.</p>
        <div className="grid md:grid-cols-2 gap-5 mt-10 max-w-3xl mx-auto">
          {[
            { n: 'Mensual', p: '70.000', per: '/ mes', d: 'Ideal para empezar', dest: false },
            { n: 'Anual', p: '700.000', per: '/ año', d: 'Ahorras 2 meses', dest: true },
          ].map(pl => (
            <div key={pl.n} className={(pl.dest ? 'es-ai-border' : 'es-card') + ' p-8'} style={pl.dest ? { boxShadow: '0 30px 80px rgba(219,39,119,0.2)' } : {}}>
              <div className="flex items-center justify-between">
                <p className="font-bold text-white text-lg">{pl.n}</p>
                {pl.dest && <span className="text-[10px] font-black px-2.5 py-1 rounded-full text-white" style={{ background: 'linear-gradient(90deg,#7C3AED,#DB2777)' }}>MÁS ELEGIDO</span>}
              </div>
              <p className="mt-4"><span className="text-sm align-top" style={{ color: '#A1A1AA' }}>COP $</span><span className="text-5xl font-black text-white">{pl.p}</span><span style={{ color: '#A1A1AA' }}> {pl.per}</span></p>
              <p className="text-sm mt-1" style={{ color: pl.dest ? '#F9A8D4' : '#A1A1AA' }}>{pl.d}</p>
              <ul className="mt-6 space-y-2 text-sm" style={{ color: '#D1D5DB' }}>
                {['Calificador IA ilimitado*', 'Planilla de notas y exportación', 'Estudio IA: 13 herramientas', 'Insights y alertas de riesgo', 'Mensajes y anuncios', 'Estudiantes ilimitados y gratis'].map(x => <li key={x}>✓ {x}</li>)}
              </ul>
              <button onClick={() => navigate('/register')} className="w-full mt-8 font-bold py-3.5 rounded-2xl text-white" style={{ background: pl.dest ? 'linear-gradient(135deg,#7C3AED,#DB2777)' : 'rgba(124,58,237,0.25)', border: pl.dest ? 'none' : '1px solid rgba(124,58,237,0.4)' }}>Elegir {pl.n.toLowerCase()}</button>
            </div>
          ))}
        </div>
        <p className="text-center text-[11px] mt-4" style={{ color: '#52525B' }}>*Sujeto a uso razonable.</p>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-6 py-16">
        <h2 className="text-center text-3xl font-black text-white mb-8">Preguntas frecuentes</h2>
        <div className="space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="es-card p-5 group">
              <summary className="font-semibold text-white cursor-pointer list-none flex justify-between">{q}<span style={{ color: '#A78BFA' }}>+</span></summary>
              <p className="text-sm mt-3 leading-relaxed" style={{ color: 'rgba(209,213,219,0.8)' }}>{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-24 text-center">
        <h2 className="text-3xl md:text-5xl font-black text-white">Recupera tus fines de semana.</h2>
        <button onClick={() => navigate('/register')} className="mt-8 font-bold px-8 py-4 rounded-2xl text-white text-lg transition-transform hover:scale-[1.03]" style={{ background: 'linear-gradient(135deg,#7C3AED,#DB2777)', boxShadow: '0 12px 40px rgba(219,39,119,0.4)' }}>Empezar ahora →</button>
      </section>

      <footer className="text-center text-xs py-8" style={{ color: '#52525B', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        © {new Date().getFullYear()} EduSmart AI+ · Inteligencia que educa
      </footer>
    </div>
  )
}
