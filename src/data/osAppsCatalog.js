// Catálogo unificado de San Buenaventura OS (Infantil y Primaria)
// Organizado en 4 dominios con control de visibilidad por rol y estado del Puente SSO

export const OS_DOMAINS = [
  {
    id: 'operativa',
    title: 'Operativa Diaria',
    subtitle: 'Comedor, recogida, sustituciones, dispositivos y TIC',
    accent: 'blue',
  },
  {
    id: 'pedagogia',
    title: 'Pedagogía y Aula',
    subtitle: 'Orientación DUA, programación digital, gamificación e IA',
    accent: 'emerald',
  },
  {
    id: 'direccion',
    title: 'Dirección y Calidad',
    subtitle: 'Actas, autoevaluación docente y evaluación 360º',
    accent: 'indigo',
  },
  {
    id: 'comunidad',
    title: 'Familias e Identidad',
    subtitle: 'Puertas abiertas, libros, uniformes, 60º aniversario y pastoral',
    accent: 'amber',
  },
];

export const OS_APPS_CATALOG = [
  // --- DOMINIO 1: OPERATIVA DIARIA ---
  {
    id: 'sustituciones-app',
    name: 'Sustituciones EI / EP',
    description: 'Asignación inteligente de bajas y guardias con Calendar y correo',
    url: 'https://sustituciones-san-buenaventura.onrender.com/',
    domain: 'operativa',
    roles: ['direccion', 'coordinacion_ei', 'coordinacion_ep'],
    badge: 'Coordinación',
  },
  {
    id: 'comedor',
    name: 'Comedor Escolar',
    description: 'Pase de lista diario de alumnos de comedor',
    url: 'https://comedor-san-buenaventura.vercel.app/',
    domain: 'operativa',
    roles: ['all'],
  },
  {
    id: 'incidencias-comedor',
    name: 'Incidencias de Comedor',
    description: 'Registro y partes del servicio de comedor Infantil',
    url: 'https://incidencias-comedor-infantil.vercel.app/',
    domain: 'operativa',
    roles: ['all'],
    stages: ['Infantil', 'Direccion'],
  },
  {
    id: 'recogida-infantil',
    name: 'Recogida Infantil',
    description: 'Control y entrega segura de alumnos de 3, 4 y 5 años',
    url: 'https://recogida-infantil.vercel.app/',
    domain: 'operativa',
    roles: ['all'],
    stages: ['Infantil', 'Direccion'],
  },
  {
    id: 'dispositivos',
    name: 'Gestión de Dispositivos',
    description: 'Reserva de carros de Chromebooks y iPads',
    url: 'https://gestion-dispositivos-three.vercel.app/#view-calendar',
    domain: 'operativa',
    roles: ['all'],
  },
  {
    id: 'incidencias-tic',
    name: 'Incidencias & TIC',
    description: 'Partes de mantenimiento y averías tecnológicas',
    url: 'https://incidencias-colegio-1wx3.vercel.app/',
    domain: 'operativa',
    roles: ['all'],
  },
  {
    id: 'alumnos-extraescolares',
    name: 'Alumnos Extraescolares',
    description: 'Control y listados de alumnos inscritos por tarde',
    url: 'https://alumnos-extraescolares-csb.vercel.app/',
    domain: 'operativa',
    roles: ['all'],
  },
  {
    id: 'extraescolares-sb',
    name: 'Extraescolares SB',
    description: 'Catálogo de deportes y talleres del centro',
    url: 'https://extraescolares-sanbuenaventura.vercel.app/',
    domain: 'operativa',
    roles: ['all'],
  },
  {
    id: 'enfermeria',
    name: 'Enfermería (SnappCare)',
    description: 'Registro médico y avisos sanitarios escolares',
    url: 'https://www.snapp.care/login',
    domain: 'operativa',
    roles: ['all'],
  },
  {
    id: 'educamos',
    name: 'Plataforma Educamos',
    description: 'Gestión escolar oficial HMC',
    url: 'https://sanbuenaventura-hmc-madrid.educamos.com/',
    domain: 'operativa',
    roles: ['all'],
  },

  // --- DOMINIO 2: PEDAGOGÍA Y AULA ---
  {
    id: 'orientacion',
    name: 'Orientación Escolar (DUA)',
    description: 'Gabinete psicopedagógico, derivaciones y medidas NEAE',
    url: 'https://orientacion.vercel.app/',
    domain: 'pedagogia',
    roles: ['all'],
    ssoAppId: 'orientacion',
    ssoReady: true,
    badge: 'SSO 1 clic',
  },
  {
    id: 'programacion-digital',
    name: 'Aula · Programación Digital',
    description: '78 propuestas de competencia digital para 1.º–6.º Primaria',
    url: 'https://aula-programa-san-buenaventura.josexu7.chatgpt.site/',
    domain: 'pedagogia',
    roles: ['all'],
    stages: ['Primaria', 'Direccion'],
  },
  {
    id: 'aiudateca',
    name: 'La AIudateca',
    description: 'Asistente IA DUA y biblioteca de prompts docentes',
    url: '/la-aiudateca.html',
    domain: 'pedagogia',
    roles: ['all'],
  },
  {
    id: 'avengers-6ep',
    name: 'Avengers: Protocolo Doomsday',
    description: 'Portal gamificado en vivo para 6.º A, B y C de Primaria',
    url: 'https://avengers-doomsday-deploy.vercel.app/',
    domain: 'pedagogia',
    roles: ['all'],
    stages: ['Primaria', 'Direccion'],
  },
  {
    id: 'pokequiz',
    name: 'PokéQuiz · Gimnasio Escolar',
    description: 'Quizzes gamificados para el aula (Laboratorio Oak docente)',
    url: 'https://pokequiz-9w2d.onrender.com/',
    domain: 'pedagogia',
    roles: ['all'],
    stages: ['Primaria', 'Direccion'],
  },

  // --- DOMINIO 3: DIRECCIÓN Y CALIDAD ---
  {
    id: 'sanbuenactas',
    name: 'SanBuenActas',
    description: 'Actas de evaluación, juntas y descarga oficial en PDF',
    url: 'https://sanbuenactas.vercel.app/',
    domain: 'direccion',
    roles: ['all'],
    ssoAppId: 'sanbuenactas',
    ssoReady: true,
    badge: 'SSO 1 clic',
  },
  {
    id: 'autoevaluacion-docente',
    name: 'Autoevaluación Docente',
    description: 'Autoevaluación y coevaluación competencial del claustro',
    url: 'https://autoevaluacion-docente-ep3g.vercel.app/',
    domain: 'direccion',
    roles: ['all'],
  },
  {
    id: 'evaluacion-360',
    name: 'Evaluación 360º Dirección',
    description: 'Encuesta 100% anónima del equipo directivo (sin pasar identidad)',
    url: 'https://evaluacion-direccion.vercel.app/',
    domain: 'direccion',
    roles: ['all'],
    badge: '100% Anónimo',
  },

  // --- DOMINIO 4: FAMILIAS E IDENTIDAD ---
  {
    id: 'puertas-abiertas',
    name: 'Puertas Abiertas 2027',
    description: 'Inscripciones, pases QR, puntos CAM y panel Centro',
    url: 'https://visitas-colegio-5v11.vercel.app/',
    domain: 'comunidad',
    roles: ['direccion', 'coordinacion_ei', 'coordinacion_ep', 'secretaria'],
    badge: 'Admisiones',
  },
  {
    id: 'reserva-libros',
    name: 'Reserva de Libros',
    description: 'Campaña de libros de texto y panel Acceso Colegio',
    url: 'https://school-book-reservations.vercel.app/',
    domain: 'comunidad',
    roles: ['direccion', 'secretaria'],
  },
  {
    id: 'uniformes',
    name: 'Reserva de Uniformes',
    description: 'Catálogo de uniformes escolares y panel Secretaría',
    url: 'https://uniformes-san-buenaventura.onrender.com/',
    domain: 'comunidad',
    roles: ['direccion', 'secretaria'],
  },
  {
    id: 'aniversario-60',
    name: '60.º Aniversario (1966–2026)',
    description: 'Campus 3D, archivo histórico y censo de antiguos alumnos',
    url: 'https://aniversario-60-san-buenaventura.vercel.app/',
    domain: 'comunidad',
    roles: ['all'],
  },
  {
    id: 'pastoral-ei',
    name: "10' con Dios · Infantil y 1.º–2.º",
    description: 'Oración y recursos de Pastoral para Infantil y primer ciclo',
    url: 'https://drive.google.com/drive/folders/15qGrFAKvoaryKB-G4IAt-Cszpz4A_ZBm?usp=drive_link',
    domain: 'comunidad',
    roles: ['all'],
  },
  {
    id: 'pastoral-ep',
    name: "10' con Dios · 3.º–6.º Primaria",
    description: 'Oración y recursos de Pastoral para segundo y tercer ciclo',
    url: 'https://drive.google.com/drive/folders/1_CfO0u-CuZOS6ruUUL0HHl9omeWhvYhF?usp=drive_link',
    domain: 'comunidad',
    roles: ['all'],
  },
];

export function filterAppsForUser(osUser, showAllForTesting = false) {
  if (!osUser || showAllForTesting || osUser.role === 'direccion') {
    return OS_APPS_CATALOG;
  }
  return OS_APPS_CATALOG.filter((app) => {
    const roleOk = app.roles.includes('all') || app.roles.includes(osUser.role);
    const stageOk = !app.stages || app.stages.includes(osUser.stage);
    return roleOk && stageOk;
  });
}
