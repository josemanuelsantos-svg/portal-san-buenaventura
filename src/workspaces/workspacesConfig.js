// Espacios y Modos de Trabajo Configurables — San Buenaventura OS

export const PRESET_WORKSPACES = [
  {
    id: 'general',
    name: 'Escritorio Personal',
    shortName: 'Personal',
    icon: 'LayoutGrid',
    description: 'Tu distribución completa de iconos y widgets personalizados.',
    desktopAppIds: null, // null = mostrar toda la cuadrícula configurada por el docente
    widgetIds: null, // null = mostrar los widgets activos del docente
    muteNotifications: false,
    hideWidgets: false,
  },
  {
    id: 'aula',
    name: 'Modo Aula',
    shortName: 'Aula',
    icon: 'Presentation',
    description: 'Horario, Kit de Aula, Classroom y herramientas pedagógicas para la sesión lectiva.',
    desktopAppIds: [
      'sys-aula',
      'sys-radar',
      'sys-ai-bridge',
      'gemini-app',
      'notebooklm-app',
      'aiudateca',
      'dispositivos',
      'pokequiz',
      'avengers-6ep',
      'programacion-digital',
      'pastoral-ei',
      'pastoral-ep',
    ],
    widgetIds: ['my-schedule', 'gemini-notebook-bridge', 'rain-protocol', 'aiudateca-dua'],
    muteNotifications: false,
    hideWidgets: false,
  },
  {
    id: 'tutoria',
    name: 'Modo Tutoría',
    shortName: 'Tutoría',
    icon: 'Compass',
    description: 'Documentación, evaluación, Educamos, orientación, NotebookLM y seguimiento de grupo.',
    desktopAppIds: [
      'orientacion',
      'sanbuenactas',
      'educamos',
      'sys-ai-bridge',
      'notebooklm-app',
      'gemini-app',
      'comedor',
      'recogida-infantil',
      'sys-folders',
      'drive-listados',
      'drive-actas-juntas',
      'autoevaluacion-docente',
    ],
    widgetIds: ['calendar-month', 'weekly-activities', 'gemini-notebook-bridge', 'personal-todos'],
    muteNotifications: false,
    hideWidgets: false,
  },
  {
    id: 'direccion',
    name: 'Modo Dirección',
    shortName: 'Dirección',
    icon: 'Radio',
    description: 'Radar de 27 aulas, sustituciones, actas, incidencias y calendario institucional.',
    desktopAppIds: [
      'sys-radar',
      'sustituciones-app',
      'sanbuenactas',
      'incidencias-tic',
      'evaluacion-360',
      'autoevaluacion-docente',
      'puertas-abiertas',
      'sheet-registro-actividades',
      'drive-pga-rri',
    ],
    widgetIds: [
      'classroom-radar',
      'substitutions-general',
      'institutional-notices',
      'calendar-month',
    ],
    muteNotifications: false,
    hideWidgets: false,
  },
  {
    id: 'concentracion',
    name: 'Modo Concentración',
    shortName: 'Concentración',
    icon: 'Shield',
    description: 'Escritorio reducido a tus favoritas y silencio de notificaciones no prioritarias.',
    desktopAppIds: 'favorites', // especial: usa prefs.favorites
    widgetIds: ['quick-notes', 'personal-todos'],
    muteNotifications: true,
    hideWidgets: false,
  },
];

export function resolveAllWorkspaces(customWorkspaces = []) {
  return [...PRESET_WORKSPACES, ...(Array.isArray(customWorkspaces) ? customWorkspaces : [])];
}

export function getActiveWorkspace(prefs) {
  const all = resolveAllWorkspaces(prefs?.workspaces?.customWorkspaces);
  const targetId = prefs?.workspaces?.activeWorkspaceId || 'general';
  return all.find((w) => w.id === targetId) || PRESET_WORKSPACES[0];
}
