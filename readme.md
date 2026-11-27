# 🎓 EduSmart AI+

Plataforma educativa full-stack con **inteligencia artificial integrada en toda la experiencia**: califica entregas con rúbrica, llena la planilla de notas, genera material pedagógico, detecta estudiantes en riesgo y le da a cada estudiante un tutor personal que guía sin hacer la tarea.

---

## ✨ Novedades v3 — IA en todo

### 👨‍🏫 Para el profesor
| Función | Qué hace |
|---|---|
| 🧑‍⚖️ **Calificador IA** (`/profesor/calificar`) | Lee cada entrega (texto, **PDF y Word**), la evalúa criterio por criterio con la rúbrica y propone nota + retroalimentación. El profesor aprueba una por una o todas a la vez. Marca alertas (posible copia, texto generado por IA, intentos de manipular la nota). |
| ⚡ **Pre-calificación automática** | Cuando un estudiante entrega, la IA la analiza en segundo plano: el profesor la encuentra lista para aprobar. |
| 📒 **Planilla de notas** (`/profesor/planilla`) | Estudiantes × actividades y quizzes, edición directa en la celda, promedios ponderados (peso por actividad), sugerencias IA en un clic, orden por riesgo y exportación a Excel/CSV. |
| 📐 **Rúbricas** | Editor de rúbricas con generación por IA, al crear la actividad o desde el calificador. |
| 🪄 **Estudio IA** (`/profesor/estudio`) | 13 herramientas: plan de clase, unidad didáctica, actividad evaluable, quiz, examen imprimible con clave, rúbrica, lectura nivelada, explicar de 3 formas, gamificación, preguntas para foro, **adaptación para NEE (DUA)**, comunicados y observaciones de boletín. Quizzes y actividades se **publican directo** en una materia. Biblioteca para guardar recursos. |
| 🔭 **Insights IA** (`/profesor/insights`) | Diagnóstico del grupo, índice de salud académica, alertas de estudiantes en riesgo con acción sugerida, temas débiles y recomendaciones. Botón para escribirle al estudiante con un mensaje redactado por IA. |
| ✨ **Crear actividad con IA** | En *Mis Cursos*, escribe un tema y la IA arma título, instrucciones y rúbrica. |
| 💬 **Resumen de foros** | La IA resume las participaciones: ideas clave, errores conceptuales y quién participó superficialmente. |

### 👨‍🎓 Para el estudiante
| Función | Qué hace |
|---|---|
| 🧠 **Aprende con IA** (`/estudiante/aprende`) | Tutor con memoria y 4 modos (socrático, explicar, fácil, ponme a prueba), **ruta de estudio de 7 días** basada en sus notas y la retroalimentación recibida, **flashcards** con volteo y repaso, **práctica adaptativa** que sube o baja de nivel. XP, niveles y rachas. |
| 🧐 **Revisar borrador** | Antes de entregar, checklist contra la rúbrica + preguntas guía. No da la nota ni las respuestas. |
| 💬 **Retroalimentación visible** | Ve la retroalimentación del profesor y su desempeño por criterio, con acceso directo al tutor para repasar. |

### 🤝 Comunicación
- **Mensajes directos** profesor ↔ estudiante (solo entre quienes comparten materia), confirmación de lectura, plantillas rápidas y botón ✨ para mejorar el mensaje con IA.
- **Mensaje a todo un grupo** y **anuncios** (con marca de importante), con notificaciones.
- **Asistente flotante 🤖** en todas las páginas: conoce la página donde estás y recuerda la conversación.

### 🌐 Página de ventas
`/` muestra una landing con funciones, comparación y precios para usuarios sin sesión.

---

## 🚀 Puesta en marcha rápida

```bash
cd backend
cp .env.example .env        # completa DATABASE_URL, DIRECT_URL, JWT_SECRET y GROQ_API_KEY
npm install
npx prisma db push          # crea las tablas nuevas
npm run seed                # (opcional) datos demo
npm run dev
```

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

**Usuarios demo** (después de `npm run seed`): `profe@demo.com` / `demo1234` y `estudiante1@demo.com` … `estudiante5@demo.com` / `demo1234`. Clave de matrícula: `CIEN10`.

Si prefieres aplicar los cambios de base de datos a mano (por ejemplo en el editor SQL de Supabase), el script está en `backend/prisma/sql/2026-11-ia-comunicacion.sql`.

---

## 📋 Descripción

EduSmart AI+ es una aplicación web que permite a los profesores gestionar periodos académicos, grados, materias y actividades, mientras los estudiantes se inscriben con claves de matrícula, entregan tareas, participan en foros y refuerzan su aprendizaje con juegos educativos. Incluye un panel administrativo, sistema de membresías para profesores y analíticas en tiempo real.

---

## ✨ Funcionalidades principales

### 👨‍🏫 Profesor
- Gestión completa de estructura académica (periodos, grados, materias)
- Creación de actividades con contenidos (documentos, videos, enlaces, instrucciones)
- Claves de matrícula para que los estudiantes se inscriban
- Foros de discusión (incluyendo actividades de "solo foro")
- Calificación de entregas y planilla de notas
- Analíticas con gráficas en tiempo real
- Sistema de membresía con pago, periodo de gracia y renovación

### 👨‍🎓 Estudiante
- Inscripción a materias mediante clave
- Entrega de tareas con texto y archivos adjuntos
- Visualización de calificaciones y progreso
- Participación en foros
- 4 juegos educativos (Trivia, Ahorcado, Memorama, Rapidfire) con niveles por materia
- Notificaciones automáticas de tareas y calificaciones
- Búsqueda global

### 🛡️ Administrador
- Gestión de usuarios (profesores y estudiantes)
- Control de membresías y pagos
- Estadísticas globales de la plataforma

---

## 🛠️ Tecnologías

### Frontend
- **React 18** + **Vite**
- **Tailwind CSS** para estilos
- **React Router** para navegación
- **Recharts** para gráficas
- **Axios** para peticiones HTTP

### Backend
- **Node.js** + **Express**
- **Prisma ORM**
- **PostgreSQL** (Supabase)
- **JWT** para autenticación
- **bcrypt** para encriptación de contraseñas

### Servicios
- **Supabase** — Base de datos PostgreSQL y almacenamiento de archivos
- **Groq** — Asistente de IA

---

## 🚀 Instalación local

### Requisitos previos
- Node.js 18 o superior
- Una cuenta de Supabase (base de datos y storage)

### 1. Clonar el repositorio
    git clone https://github.com/Jaranda5429/edusmart-ai.git
    cd edusmart-ai

### 2. Configurar el backend
    cd backend
    npm install

Crea un archivo `.env` en la carpeta `backend/` con:

    DATABASE_URL="tu_url_de_supabase_pooler"
    DIRECT_URL="tu_url_de_supabase_directa"
    JWT_SECRET="tu_clave_secreta"
    PORT=3000
    GROQ_API_KEY="tu_api_key_de_groq"

Sincroniza la base de datos:

    npx prisma db push

Inicia el servidor:

    npm run dev

### 3. Configurar el frontend
    cd frontend
    npm install

Crea un archivo `.env` en la carpeta `frontend/` con:

    VITE_API_URL="http://localhost:3000/api"

Inicia la aplicación:

    npm run dev

La app estará disponible en `http://localhost:5173`

---

## 📁 Estructura del proyecto

    edusmart-ai/
    ├── backend/
    │   ├── prisma/
    │   │   └── schema.prisma      # Modelos de la base de datos
    │   └── src/
    │       ├── controllers/       # Lógica de negocio
    │       ├── routes/            # Definición de rutas
    │       ├── middlewares/       # Autenticación y permisos
    │       └── index.js           # Punto de entrada
    │
    └── frontend/
        └── src/
            ├── pages/             # Vistas (auth, student, teacher, admin)
            ├── components/        # Componentes reutilizables
            ├── context/           # Estado global (Auth, Profesor, Admin)
            └── services/          # Conexión con API y Supabase

---

## 👤 Roles de usuario

| Rol | Acceso |
|-----|--------|
| **Administrador** | Gestión total de la plataforma |
| **Profesor** | Requiere membresía activa. Gestiona sus cursos |
| **Estudiante** | Gratuito. Se inscribe con claves de matrícula |

---

## 📝 Licencia

Proyecto académico desarrollado como trabajo de formación.

---

## 👨‍💻 Autor

Desarrollado por Juan Aranda y Sara Forero — Proyecto formativo SENA.