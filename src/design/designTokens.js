// Sistema de Diseño Centralizado — San Buenaventura OS
// Controla fondos de escritorio, apariencia (claro/oscuro/auto), colores de acento institucionales,
// escalas de iconos, densidad visual, radios, sombras y accesibilidad.

export const OS_VERSION = '2.0.0';
export const OS_BUILD_DATE = '2026-12-31';

export const OS_WALLPAPERS = {
  arctic: {
    id: 'arctic',
    name: 'Brisa Ártica',
    subtitle: 'Cielo cristalino y bruma plateada',
    isDarkCanvas: false,
    preview: 'linear-gradient(135deg, #DCEBFE 0%, #F4F8FD 50%, #D9E8FA 100%)',
    style: {
      background:
        'radial-gradient(95% 85% at 12% 10%, rgba(210, 230, 255, 0.85) 0%, rgba(210, 230, 255, 0) 58%), radial-gradient(90% 80% at 88% 14%, rgba(222, 237, 255, 0.9) 0%, rgba(222, 237, 255, 0) 55%), radial-gradient(95% 85% at 70% 90%, rgba(214, 240, 248, 0.72) 0%, rgba(214, 240, 248, 0) 58%), linear-gradient(135deg, #EDF4FC 0%, #F6F9FD 48%, #E6EFF9 100%)',
    },
  },
  polar: {
    id: 'polar',
    name: 'Niebla Polar',
    subtitle: 'Alabastro puro y plata serena',
    isDarkCanvas: false,
    preview: 'linear-gradient(135deg, #E8EEF5 0%, #FAFBFD 50%, #E2E8F0 100%)',
    style: {
      background:
        'radial-gradient(90% 80% at 20% 15%, rgba(226, 232, 240, 0.82) 0%, rgba(226, 232, 240, 0) 60%), radial-gradient(85% 80% at 85% 85%, rgba(219, 234, 254, 0.6) 0%, rgba(219, 234, 254, 0) 55%), linear-gradient(135deg, #F2F5F9 0%, #FAFBFD 50%, #EBF0F6 100%)',
    },
  },
  nordic: {
    id: 'nordic',
    name: 'Salvia Nórdica',
    subtitle: 'Verde agua suave y luz matinal',
    isDarkCanvas: false,
    preview: 'linear-gradient(135deg, #D9F2EC 0%, #F4FAFA 50%, #E0EDF8 100%)',
    style: {
      background:
        'radial-gradient(90% 85% at 14% 16%, rgba(205, 240, 233, 0.74) 0%, rgba(205, 240, 233, 0) 58%), radial-gradient(90% 80% at 88% 20%, rgba(219, 234, 254, 0.78) 0%, rgba(219, 234, 254, 0) 56%), linear-gradient(135deg, #ECF6F5 0%, #F6FAFA 50%, #E6F0F8 100%)',
    },
  },
  midnight: {
    id: 'midnight',
    name: 'Noche Alpina',
    subtitle: 'Azul pizarra profundo de baja fatiga',
    isDarkCanvas: true,
    preview: 'linear-gradient(135deg, #0D1628 0%, #16233B 52%, #0A101D 100%)',
    style: {
      background:
        'radial-gradient(90% 80% at 18% 15%, rgba(30, 64, 124, 0.42) 0%, rgba(15, 23, 42, 0) 58%), radial-gradient(85% 85% at 85% 82%, rgba(20, 83, 116, 0.34) 0%, rgba(15, 23, 42, 0) 58%), linear-gradient(135deg, #0B1220 0%, #101A2D 52%, #0A101D 100%)',
    },
  },
  institucional: {
    id: 'institucional',
    name: 'San Buenaventura',
    subtitle: 'Azul institucional y marfil luminoso',
    isDarkCanvas: false,
    preview: 'linear-gradient(135deg, #D8E6FA 0%, #F5F7FB 52%, #E3ECF8 100%)',
    style: {
      background:
        'radial-gradient(92% 85% at 10% 12%, rgba(191, 219, 254, 0.78) 0%, rgba(191, 219, 254, 0) 56%), radial-gradient(85% 85% at 90% 88%, rgba(219, 234, 254, 0.82) 0%, rgba(219, 234, 254, 0) 56%), linear-gradient(135deg, #E9F0FA 0%, #F7F9FC 50%, #E5EEF9 100%)',
    },
  },
};

export const OS_ACCENTS = {
  colegio: {
    id: 'colegio',
    name: 'Azul Colegio',
    primary: '#1E5AA8',
    hover: '#174887',
    soft: 'rgba(30, 90, 168, 0.13)',
    ring: 'rgba(30, 90, 168, 0.35)',
  },
  sistema: {
    id: 'sistema',
    name: 'Azul Cristal',
    primary: '#007AFF',
    hover: '#0063D1',
    soft: 'rgba(0, 122, 255, 0.13)',
    ring: 'rgba(0, 122, 255, 0.34)',
  },
  salvia: {
    id: 'salvia',
    name: 'Salvia Docente',
    primary: '#0D9488',
    hover: '#0F766E',
    soft: 'rgba(13, 148, 136, 0.13)',
    ring: 'rgba(13, 148, 136, 0.34)',
  },
  indigo: {
    id: 'indigo',
    name: 'Índigo Pizarra',
    primary: '#4F46E5',
    hover: '#4338CA',
    soft: 'rgba(79, 70, 229, 0.13)',
    ring: 'rgba(79, 70, 229, 0.34)',
  },
  ambar: {
    id: 'ambar',
    name: 'Ámbar Cálido',
    primary: '#D97706',
    hover: '#B45309',
    soft: 'rgba(217, 119, 6, 0.14)',
    ring: 'rgba(217, 119, 6, 0.34)',
  },
  grafito: {
    id: 'grafito',
    name: 'Grafito Neutro',
    primary: '#334155',
    hover: '#1E293B',
    soft: 'rgba(51, 65, 85, 0.14)',
    ring: 'rgba(51, 65, 85, 0.34)',
  },
};

export const OS_ICON_SIZES = {
  small: {
    id: 'small',
    label: 'Compacto',
    desktopBox: 'w-[48px] h-[48px] rounded-[13px]',
    desktopGlyph: 'w-5 h-5',
    cellWidth: 'w-[98px]',
    labelClass: 'text-[11px]',
  },
  medium: {
    id: 'medium',
    label: 'Estándar',
    desktopBox: 'w-[58px] h-[58px] rounded-[16px]',
    desktopGlyph: 'w-6 h-6',
    cellWidth: 'w-[116px]',
    labelClass: 'text-[12px]',
  },
  large: {
    id: 'large',
    label: 'Amplio',
    desktopBox: 'w-[68px] h-[68px] rounded-[18px]',
    desktopGlyph: 'w-7 h-7',
    cellWidth: 'w-[128px]',
    labelClass: 'text-[12.5px]',
  },
};

export const OS_DOCK_SIZES = {
  small: { id: 'small', label: 'Pequeño', box: 'w-9 h-9 rounded-[11px]', glyph: 'w-4 h-4' },
  medium: { id: 'medium', label: 'Medio', box: 'w-11 h-11 rounded-[13px]', glyph: 'w-5 h-5' },
  large: { id: 'large', label: 'Grande', box: 'w-13 h-13 rounded-[15px]', glyph: 'w-6 h-6' },
};

export function resolveSystemDark(appearanceMode = 'light', prefersDarkMedia = false) {
  if (appearanceMode === 'dark') return true;
  if (appearanceMode === 'light') return false;
  return Boolean(prefersDarkMedia);
}

export function applyDesignTokensToRoot({
  appearance = 'light',
  accentId = 'colegio',
  density = 'standard',
  highContrast = false,
  reducedMotion = false,
  fontScale = 'normal',
}) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const accent = OS_ACCENTS[accentId] || OS_ACCENTS.colegio;
  const isDark = appearance === 'dark';

  root.style.setProperty('--os-accent', accent.primary);
  root.style.setProperty('--os-accent-hover', accent.hover);
  root.style.setProperty('--os-accent-soft', accent.soft);
  root.style.setProperty('--os-accent-ring', accent.ring);

  root.classList.toggle('dark', isDark);
  root.classList.toggle('light', !isDark);

  root.dataset.osAppearance = appearance;
  root.dataset.osDensity = density;
  root.dataset.osContrast = highContrast ? 'high' : 'normal';
  root.dataset.osMotion = reducedMotion ? 'reduced' : 'normal';
  root.dataset.osFontScale = fontScale;
}
