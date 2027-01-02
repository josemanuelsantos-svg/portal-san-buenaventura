import React from 'react';

// Suite de Iconografía Vectorial Multicapa — Estilo macOS Sequoia / iPadOS
// Cada aplicación utiliza superficies táctiles de porcelana, aluminio o cristal satinado
// con ilustraciones vectoriales rellenas, pliegues, sombras suaves y reflejo especular superior.

function MacTile({ bgStyle, borderClass = 'border-white/85', children }) {
  return (
    <div
      style={bgStyle}
      className={`w-full h-full rounded-[inherit] relative overflow-hidden flex items-center justify-center border ${borderClass} shadow-[0_10px_22px_-6px_rgba(15,23,42,0.18),0_2px_6px_rgba(15,23,42,0.06),inset_0_1.5px_1px_rgba(255,255,255,0.85)] select-none`}
    >
      {children}
    </div>
  );
}

const PORCELAIN_BG = {
  background: 'linear-gradient(180deg, #FFFFFF 0%, #F2F6FC 100%)',
};

const ALABASTER_WARM_BG = {
  background: 'linear-gradient(180deg, #FFFFFF 0%, #F7F5F0 100%)',
};

const SKY_GLASS_BG = {
  background: 'linear-gradient(180deg, #F5FAFF 0%, #E1EEFD 100%)',
};

const DEEP_NAVY_BG = {
  background: 'linear-gradient(180deg, #1E3A5F 0%, #0F213A 100%)',
};

const DEEP_SLATE_BG = {
  background: 'linear-gradient(180deg, #273449 0%, #131C2B 100%)',
};

// Renderiza carpeta 3D estilo macOS Sequoia con insignia personalizada
function MacFolderSvg({ topColor = '#7CC4FA', frontStart = '#47A3F3', frontEnd = '#1D74D8', badge }) {
  return (
    <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
      <path
        d="M8 17c0-3.3 2.7-6 6-6h11.5c1.8 0 3.5.8 4.6 2.2l2.5 3H50c3.3 0 6 2.7 6 6v24c0 3.3-2.7 6-6 6H14c-3.3 0-6-2.7-6-6V17z"
        fill={topColor}
      />
      {/* Hoja blanca asomando */}
      <rect x="13" y="18" width="38" height="14" rx="3" fill="#FFFFFF" opacity="0.94" />
      <rect x="17" y="21.5" width="18" height="2" rx="1" fill="#CBD5E1" />
      {/* Bolsillo frontal 3D */}
      <rect
        x="8"
        y="24"
        width="48"
        height="29"
        rx="6.5"
        fill={frontStart}
      />
      <path
        d="M8 30.5C8 26.9 10.9 24 14.5 24h35c3.6 0 6.5 2.9 6.5 6.5v16c0 3.6-2.9 6.5-6.5 6.5h-35C10.9 53 8 50.1 8 46.5v-16z"
        fill={frontEnd}
        opacity="0.45"
      />
      <rect x="10" y="25.2" width="44" height="1.4" rx="0.7" fill="#FFFFFF" opacity="0.45" />
      {badge}
    </svg>
  );
}

export default function OsCustomAppArt({ app }) {
  const id = app?.id || '';

  switch (id) {
    // 1. SANBUENACTAS — Documento oficial con pliegue y lacre azul/oro
    case 'sanbuenactas':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="13" y="8" width="36" height="47" rx="5.5" fill="#1E3A5F" opacity="0.1" transform="translate(1.5,2.5)" />
            <path d="M14 8h24l11 11v30a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            <path d="M38 8v9a2 2 0 0 0 2 2h9L38 8z" fill="#DBEAFE" />
            <rect x="20" y="16" width="12" height="3" rx="1.5" fill="#1E5AA8" />
            <rect x="20" y="24" width="23" height="2.4" rx="1.2" fill="#94A3B8" />
            <rect x="20" y="30" width="23" height="2.4" rx="1.2" fill="#94A3B8" />
            <rect x="20" y="36" width="15" height="2.4" rx="1.2" fill="#CBD5E1" />
            {/* Cintas y sello oficial */}
            <path d="M40 45l-3 10 4.5-2.4L46 55l-3-10" fill="#1E5AA8" />
            <circle cx="41.5" cy="43.5" r="6.8" fill="#F59E0B" />
            <circle cx="41.5" cy="43.5" r="4.6" fill="#FBBF24" />
            <path d="M39.3 43.6l1.5 1.5 3.1-3.2" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </MacTile>
      );

    // 2. ORIENTACIÓN ESCOLAR — Rosa náutica estilo Apple Safari en porcelana y aguja bicolor
    case 'orientacion':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <defs>
              <linearGradient id="compDial" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="24" fill="url(#compDial)" />
            <circle cx="32" cy="32" r="20.5" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="2 3.2" opacity="0.75" />
            {/* Aguja Norte (Coral) y Sur (Blanco perla) */}
            <polygon points="32,13 36.8,32 27.2,32" fill="#F43F5E" transform="rotate(38 32 32)" />
            <polygon points="32,51 36.8,32 27.2,32" fill="#F8FAFC" transform="rotate(38 32 32)" />
            <circle cx="32" cy="32" r="3.2" fill="#0F172A" />
            <circle cx="32" cy="32" r="1.4" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );

    // 3. COMEDOR ESCOLAR — Plato de porcelana con aro coral-ámbar y cubiertos satinados
    case 'comedor':
      return (
        <MacTile bgStyle={ALABASTER_WARM_BG}>
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <circle cx="32" cy="32" r="19" fill="#FFF7ED" stroke="#FB923C" strokeWidth="2.5" />
            <circle cx="32" cy="32" r="12.5" fill="#FFEDD5" />
            {/* Tenedor izquierda */}
            <path d="M9.5 16v9.5c0 2 1.4 3.5 3.2 3.8V48a1.8 1.8 0 0 0 3.6 0V29.3c1.8-.3 3.2-1.8 3.2-3.8V16h-2v8h-1.8v-8h-2.4v8H11.5v-8h-2z" fill="#475569" />
            {/* Cuchara derecha */}
            <path d="M50.5 15.5c-2.8 0-5 2.8-5 6.3 0 2.9 1.5 5.3 3.5 6V48a1.8 1.8 0 0 0 3.6 0V27.8c2-.7 3.5-3.1 3.5-6 0-3.5-2.2-6.3-5.6-6.3z" fill="#475569" />
            {/* Hoja fresca central */}
            <path d="M27 34c2-6 8-8 11-7-1 5-4 9-11 7z" fill="#10B981" />
          </svg>
        </MacTile>
      );

    // 4. RECOGIDA INFANTIL — Escudo protector celeste-esmeralda con verificación familiar
    case 'recogida-infantil':
      return (
        <MacTile bgStyle={SKY_GLASS_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <defs>
              <linearGradient id="recShield" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
            <path d="M32 9L13 16.5v13.8C13 43.2 21.1 52.6 32 56c10.9-3.4 19-12.8 19-25.7V16.5L32 9z" fill="url(#recShield)" />
            <circle cx="32" cy="25.5" r="5" fill="#FFFFFF" />
            <path d="M22.5 41c0-5 4.2-8.2 9.5-8.2s9.5 3.2 9.5 8.2" fill="#FFFFFF" />
            <circle cx="44.5" cy="44.5" r="8.5" fill="#1E5AA8" stroke="#FFFFFF" strokeWidth="2.2" />
            <path d="M41 44.6l2.3 2.4 4.7-4.8" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </MacTile>
      );

    // 5. GESTIÓN DE DISPOSITIVOS — Portátil Chromebook/MacBook en aluminio y pantalla azul cristal
    case 'dispositivos':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <defs>
              <linearGradient id="dispScreen" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>
            <rect x="12" y="14" width="40" height="27" rx="3.8" fill="#1E293B" />
            <rect x="14.5" y="16.5" width="35" height="22" rx="2" fill="url(#dispScreen)" />
            {/* Mini dock dentro de la pantalla */}
            <rect x="22" y="33.5" width="20" height="3" rx="1.5" fill="#FFFFFF" opacity="0.75" />
            <circle cx="26" cy="25" r="3" fill="#FFFFFF" opacity="0.85" />
            <rect x="31" y="23" width="12" height="2" rx="1" fill="#FFFFFF" opacity="0.85" />
            <rect x="31" y="26.5" width="8" height="1.8" rx="0.9" fill="#FFFFFF" opacity="0.55" />
            {/* Base aluminio */}
            <path d="M7 42.5h50l-3 4.5a3 3 0 0 1-2.5 1.3h-39A3 3 0 0 1 10 47l-3-4.5z" fill="#94A3B8" />
            <rect x="27" y="42.5" width="10" height="1.6" rx="0.8" fill="#E2E8F0" />
          </svg>
        </MacTile>
      );

    // 6. INCIDENCIAS TIC — Engranaje mecanizado y llave de precisión en aluminio azulado
    case 'incidencias-tic':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <circle cx="27" cy="27" r="13" fill="#E2E8F0" stroke="#64748B" strokeWidth="3.5" strokeDasharray="5 3.2" />
            <circle cx="27" cy="27" r="5.5" fill="#475569" />
            <path
              d="M47.5 16.5a8.5 8.5 0 0 0-10.3 10.7L20.5 43.9a3.8 3.8 0 0 0 5.4 5.4l16.7-16.7A8.5 8.5 0 0 0 52 21.5l-5.2 5.2-4.3-1.2-1.2-4.3 6.2-4.7z"
              fill="#4F46E5"
            />
            <circle cx="23.2" cy="46.6" r="1.6" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );

    // 7. SUSTITUCIONES — Dos tarjetas horarias entrelazadas con flechas esmeralda
    case 'sustituciones-app':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="10" y="12" width="24" height="20" rx="5" fill="#DBEAFE" stroke="#3B82F6" strokeWidth="1.5" />
            <circle cx="18" cy="20" r="3" fill="#2563EB" />
            <rect x="23" y="18.8" width="7" height="2.4" rx="1.2" fill="#2563EB" />
            <rect x="30" y="32" width="24" height="20" rx="5" fill="#D1FAE5" stroke="#10B981" strokeWidth="1.5" />
            <circle cx="38" cy="40" r="3" fill="#059669" />
            <rect x="43" y="38.8" width="7" height="2.4" rx="1.2" fill="#059669" />
            {/* Flechas curvas de relevo */}
            <path d="M39 16h7a4 4 0 0 1 4 4v6" fill="none" stroke="#0D9488" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M46.5 23.5L50 27l3.5-3.5" fill="none" stroke="#0D9488" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M25 48h-7a4 4 0 0 1-4-4v-6" fill="none" stroke="#2563EB" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M10.5 40.5L14 37l3.5 3.5" fill="none" stroke="#2563EB" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </MacTile>
      );

    // 8. AUTOEVALUACIÓN DOCENTE — Columnas de progreso ascendentes + medalla estrella
    case 'autoevaluacion-docente':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="13" y="35" width="9" height="17" rx="3.2" fill="#93C5FD" />
            <rect x="26.5" y="27" width="9" height="25" rx="3.2" fill="#3B82F6" />
            <rect x="40" y="18" width="9" height="34" rx="3.2" fill="#1D4ED8" />
            <circle cx="22" cy="18" r="8.5" fill="#F59E0B" />
            <path d="M22 12.6l1.7 3.4 3.8.5-2.7 2.6.6 3.7-3.4-1.8-3.4 1.8.6-3.7-2.7-2.6 3.8-.5z" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );

    // 9. EVALUACIÓN 360º — Anillos orbitales de precisión 360°
    case 'evaluacion-360':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <circle cx="32" cy="32" r="21" fill="#FFF1F2" stroke="#FB7185" strokeWidth="2.4" />
            <circle cx="32" cy="32" r="13.5" fill="none" stroke="#E11D48" strokeWidth="2.4" strokeDasharray="56 14" />
            <circle cx="32" cy="32" r="6" fill="#E11D48" />
            <polygon points="46,16 52,17 49,23" fill="#E11D48" />
          </svg>
        </MacTile>
      );

    // 10. PUERTAS ABIERTAS — Pórtico luminoso abierto con haz cálido de bienvenida
    case 'puertas-abiertas':
      return (
        <MacTile bgStyle={SKY_GLASS_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="16" y="11" width="32" height="42" rx="4" fill="#FDE68A" />
            <path d="M18 11l17 4.2v37.6L18 53V11z" fill="#1E5AA8" />
            <circle cx="31" cy="33" r="1.8" fill="#FCD34D" />
            <path d="M35 53l13-5V16l-13-1v38z" fill="#F59E0B" opacity="0.35" />
          </svg>
        </MacTile>
      );

    // 11. LA AIUDATECA — Libro pedagógico abierto con estrella IA emergente
    case 'aiudateca':
      return (
        <MacTile bgStyle={DEEP_NAVY_BG} borderClass="border-white/20">
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <defs>
              <linearGradient id="aiStar" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="50%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#FBBF24" />
              </linearGradient>
            </defs>
            {/* Libro abierto */}
            <path d="M11 28c6-2 15-1 21 3 6-4 15-5 21-3v20c-6-2-15-1-21 3-6-4-15-5-21-3V28z" fill="#F8FAFC" />
            <path d="M32 31v20" stroke="#94A3B8" strokeWidth="1.8" />
            {/* Estrella IA */}
            <path d="M32 8c.5 6.8 5.2 11.5 12 12-6.8.5-11.5 5.2-12 12-.5-6.8-5.2-11.5-12-12 6.8-.5 11.5-5.2 12-12z" fill="url(#aiStar)" />
          </svg>
        </MacTile>
      );

    // 12. 60.º ANIVERSARIO — Medallón conmemorativo marfil, azul colegio y oro
    case 'aniversario-60':
      return (
        <MacTile bgStyle={ALABASTER_WARM_BG}>
          <svg viewBox="0 0 64 64" className="w-[86%] h-[86%]" aria-hidden="true">
            <circle cx="32" cy="32" r="23" fill="#FFFBEB" stroke="#D97706" strokeWidth="2.2" />
            <circle cx="32" cy="32" r="19" fill="none" stroke="#1E5AA8" strokeWidth="1.1" opacity="0.4" />
            <text
              x="32"
              y="35"
              textAnchor="middle"
              fill="#B45309"
              fontFamily="Inter, system-ui, sans-serif"
              fontWeight="800"
              fontSize="19"
            >
              60
            </text>
            <text
              x="32"
              y="45.5"
              textAnchor="middle"
              fill="#1E5AA8"
              fontFamily="Inter, system-ui, sans-serif"
              fontWeight="700"
              fontSize="6.5"
              letterSpacing="1.6"
            >
              AÑOS
            </text>
          </svg>
        </MacTile>
      );

    // 13. GEMINI WORKSPACE
    case 'gemini-app':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[80%] h-[80%]" aria-hidden="true">
            <defs>
              <linearGradient id="gemBigGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1A73E8" />
                <stop offset="50%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#D946EF" />
              </linearGradient>
            </defs>
            <path
              d="M31 7c.8 14 10.8 24 24.8 24.8C41.8 32.6 31.8 42.6 31 56.6 30.2 42.6 20.2 32.6 6.2 31.8 20.2 31 30.2 21 31 7z"
              fill="url(#gemBigGrad)"
            />
            <path
              d="M50 9c.2 3.4 2.6 5.8 6 6-3.4.2-5.8 2.6-6 6-.2-3.4-2.6-5.8-6-6 3.4-.2 5.8-2.6 6-6z"
              fill="#38BDF8"
            />
          </svg>
        </MacTile>
      );

    // 14. NOTEBOOKLM WORKSPACE
    case 'notebooklm-app':
      return (
        <MacTile bgStyle={DEEP_SLATE_BG} borderClass="border-white/15">
          <svg viewBox="0 0 64 64" className="w-[80%] h-[80%]" aria-hidden="true">
            <defs>
              <linearGradient id="nblmBigGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="55%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#818CF8" />
              </linearGradient>
            </defs>
            <path
              d="M12 47V33c0-11 9-20 20-20s20 9 20 20v14"
              fill="none"
              stroke="url(#nblmBigGrad)"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <path
              d="M20.5 47V34.5c0-6.4 5.1-11.5 11.5-11.5s11.5 5.1 11.5 11.5V47"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              d="M29 47V36.5a3 3 0 0 1 6 0V47"
              fill="none"
              stroke="#6EE7B7"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
          </svg>
        </MacTile>
      );

    // 15. CENTRO IA · PUENTE GEMINI & NOTEBOOKLM
    case 'sys-ai-bridge':
      return (
        <MacTile
          bgStyle={{
            background: 'linear-gradient(145deg, #0F172A 0%, #1E3A8A 55%, #312E81 100%)',
          }}
          borderClass="border-white/20"
        >
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <defs>
              <linearGradient id="bridgeStar" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="50%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#E879F9" />
              </linearGradient>
            </defs>
            {/* Cuaderno NotebookLM izquierda */}
            <rect x="10" y="15" width="24" height="34" rx="4.5" fill="#F8FAFC" opacity="0.95" />
            <path d="M16 37v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M19.5 37v-3.5a2.5 2.5 0 0 1 5 0V37" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
            {/* Estrella Gemini derecha */}
            <path
              d="M44 13c.6 9.5 7.5 16.4 17 17-9.5.6-16.4 7.5-17 17-.6-9.5-7.5-16.4-17-17 9.5-.6 16.4-7.5 17-17z"
              fill="url(#bridgeStar)"
            />
          </svg>
        </MacTile>
      );

    // 16. APPS NATIVAS DEL SISTEMA (RADAR 27, KIT DE AULA, CARPETAS DRIVE, WIDGET STUDIO, AJUSTES, ACERCA DE)
    case 'sys-radar':
      return (
        <MacTile bgStyle={DEEP_SLATE_BG} borderClass="border-white/15">
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <circle cx="32" cy="32" r="22" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
            <circle cx="32" cy="32" r="14" fill="none" stroke="#38BDF8" strokeWidth="1.3" opacity="0.45" />
            <circle cx="32" cy="32" r="6" fill="none" stroke="#38BDF8" strokeWidth="1.3" opacity="0.45" />
            <path d="M32 32L48 18A22 22 0 0 1 54 32H32z" fill="#38BDF8" opacity="0.38" />
            <circle cx="42" cy="24" r="2.6" fill="#34D399" />
            <circle cx="23" cy="39" r="2.3" fill="#38BDF8" />
            <circle cx="32" cy="32" r="2.8" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );

    case 'sys-aula':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <rect x="9" y="13" width="46" height="33" rx="5" fill="#0F766E" stroke="#1E293B" strokeWidth="2.2" />
            <rect x="14" y="18" width="16" height="7" rx="3.5" fill="#FFFFFF" opacity="0.92" />
            <circle cx="43" cy="21.5" r="2.5" fill="#34D399" />
            <circle cx="49" cy="21.5" r="2.5" fill="#FBBF24" />
            <path d="M15 36c5-5 10-5 15 0s10 5 18-3" fill="none" stroke="#99F6E4" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="22" y="46" width="20" height="3.5" rx="1.7" fill="#64748B" />
          </svg>
        </MacTile>
      );

    case 'sys-folders':
      return (
        <MacTile bgStyle={SKY_GLASS_BG}>
          <MacFolderSvg />
        </MacTile>
      );

    case 'sys-widgets':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="10" y="11" width="20" height="20" rx="5.5" fill="#3B82F6" />
            <circle cx="16" cy="17" r="2" fill="#FFFFFF" />
            <rect x="14" y="23" width="12" height="2.2" rx="1.1" fill="#DBEAFE" />
            <rect x="34" y="11" width="20" height="20" rx="5.5" fill="#14B8A6" />
            <rect x="38" y="16" width="12" height="2.5" rx="1.2" fill="#FFFFFF" />
            <rect x="38" y="21.5" width="8" height="2.5" rx="1.2" fill="#CCFBF1" />
            <rect x="10" y="35" width="44" height="18" rx="5.5" fill="#6366F1" />
            <rect x="15" y="41" width="22" height="2.6" rx="1.3" fill="#FFFFFF" />
            <circle cx="46" cy="44" r="4" fill="#FDE047" />
          </svg>
        </MacTile>
      );

    case 'sys-settings':
      return (
        <MacTile
          bgStyle={{ background: 'linear-gradient(180deg, #E2E8F0 0%, #CBD5E1 100%)' }}
        >
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <circle cx="32" cy="32" r="20" fill="#475569" stroke="#334155" strokeWidth="4" strokeDasharray="6.5 3.6" />
            <circle cx="32" cy="32" r="13" fill="#F8FAFC" />
            <circle cx="32" cy="32" r="5.5" fill="#334155" />
          </svg>
        </MacTile>
      );

    case 'sys-about':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[80%] h-[80%]" aria-hidden="true">
            <path d="M32 8L13 15.5v15c0 12.8 8.2 22.8 19 26 10.8-3.2 19-13.2 19-26v-15L32 8z" fill="#1E5AA8" />
            <path d="M23 23h18v4.2h-6.6v15.8h-4.8V27.2H23V23z" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );

    // RESTO DEL CATÁLOGO EN LAUNCHPAD (ICONOGRAFÍA COHERENTE Y RICA)
    case 'incidencias-comedor':
      return (
        <MacTile bgStyle={ALABASTER_WARM_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="14" y="10" width="36" height="44" rx="6" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2" />
            <rect x="24" y="7" width="16" height="6" rx="3" fill="#F59E0B" />
            <circle cx="32" cy="30" r="9" fill="#FEF3C7" />
            <rect x="30.8" y="24.5" width="2.4" height="7" rx="1.2" fill="#D97706" />
            <circle cx="32" cy="34.5" r="1.4" fill="#D97706" />
          </svg>
        </MacTile>
      );

    case 'alumnos-extraescolares':
    case 'drive-listados':
      return (
        <MacTile bgStyle={SKY_GLASS_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <circle cx="25" cy="24" r="7" fill="#0284C7" />
            <path d="M13 46c0-6.5 5.4-11 12-11s12 4.5 12 11" fill="#0284C7" />
            <circle cx="41" cy="26" r="5.5" fill="#38BDF8" />
            <path d="M34 46c.6-5 4.4-8.5 9.5-8.5 4.5 0 8.2 3 9 7.5" fill="#38BDF8" />
          </svg>
        </MacTile>
      );

    case 'extraescolares-sb':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <path d="M20 14h24v12c0 7-5.4 12.5-12 12.5S20 33 20 26V14z" fill="#F59E0B" />
            <path d="M20 18h-5a4 4 0 0 0 0 8h5M44 18h5a4 4 0 0 1 0 8h-5" fill="none" stroke="#D97706" strokeWidth="2.8" />
            <rect x="29" y="38" width="6" height="9" fill="#D97706" />
            <rect x="22" y="47" width="20" height="4.5" rx="2.2" fill="#1E293B" />
          </svg>
        </MacTile>
      );

    case 'programacion-digital':
      return (
        <MacTile bgStyle={DEEP_SLATE_BG} borderClass="border-white/15">
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="10" y="13" width="44" height="38" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
            <circle cx="16" cy="19" r="1.8" fill="#FB7185" />
            <circle cx="21.5" cy="19" r="1.8" fill="#FBBF24" />
            <circle cx="27" cy="19" r="1.8" fill="#34D399" />
            <path d="M19 30l7 5-7 5" fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="30" y="38" width="12" height="2.8" rx="1.4" fill="#34D399" />
          </svg>
        </MacTile>
      );

    case 'avengers-6ep':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <circle cx="32" cy="32" r="22" fill="#DC2626" />
            <circle cx="32" cy="32" r="16" fill="#F8FAFC" />
            <circle cx="32" cy="32" r="10.5" fill="#1D4ED8" />
            <path d="M32 23.2l2.1 4.4 4.8.7-3.5 3.3.8 4.8-4.2-2.3-4.2 2.3.8-4.8-3.5-3.3 4.8-.7z" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );

    case 'pokequiz':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <circle cx="32" cy="32" r="22" fill="#FACC15" />
            <path d="M35 12L20 34h11l-3 18 16-23H33l2-17z" fill="#1E293B" />
          </svg>
        </MacTile>
      );

    case 'reserva-libros':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="14" y="13" width="34" height="11" rx="3.5" fill="#0D9488" />
            <rect x="17" y="16" width="28" height="5" rx="1.5" fill="#F8FAFC" />
            <rect x="12" y="27" width="38" height="11" rx="3.5" fill="#2563EB" />
            <rect x="15" y="30" width="32" height="5" rx="1.5" fill="#F8FAFC" />
            <rect x="15" y="41" width="34" height="11" rx="3.5" fill="#F59E0B" />
            <rect x="18" y="44" width="28" height="5" rx="1.5" fill="#F8FAFC" />
          </svg>
        </MacTile>
      );

    case 'uniformes':
      return (
        <MacTile bgStyle={SKY_GLASS_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <path d="M22 14l10 5 10-5 11 8-5 9-6-3v23H22V28l-6 3-5-9 11-8z" fill="#1E40AF" />
            <path d="M25 14l7 7 7-7" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="38" cy="29" r="3" fill="#FBBF24" />
          </svg>
        </MacTile>
      );

    case 'enfermeria':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <path
              d="M32 51S13 39.5 13 24.5C13 18.5 17.8 14 23.5 14c3.6 0 6.8 1.8 8.5 4.6C33.7 15.8 36.9 14 40.5 14 46.2 14 51 18.5 51 24.5 51 39.5 32 51 32 51z"
              fill="#F43F5E"
            />
            <rect x="29.5" y="23" width="5" height="15" rx="1.5" fill="#FFFFFF" />
            <rect x="24.5" y="28" width="15" height="5" rx="1.5" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );

    case 'educamos':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[84%] h-[84%]" aria-hidden="true">
            <polygon points="32,13 8,25 32,37 56,25" fill="#1D4ED8" />
            <path d="M18 31v11c0 4 6.3 7.5 14 7.5S46 46 46 42V31l-14 7-14-7z" fill="#3B82F6" />
            <path d="M52 27v14" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="52" cy="42" r="2.4" fill="#F59E0B" />
          </svg>
        </MacTile>
      );

    case 'pastoral-ei':
    case 'pastoral-ep':
      return (
        <MacTile bgStyle={ALABASTER_WARM_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <circle cx="32" cy="26" r="11" fill="#F59E0B" />
            <circle cx="32" cy="26" r="16" fill="none" stroke="#FBBF24" strokeWidth="2.4" strokeDasharray="3 5" />
            <path d="M12 46c8-5 15-4 20 0 5-4 12-5 20 0v6H12v-6z" fill="#1E5AA8" />
          </svg>
        </MacTile>
      );

    case 'sheet-registro-actividades':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[80%] h-[80%]" aria-hidden="true">
            <rect x="13" y="9" width="38" height="46" rx="5.5" fill="#10B981" />
            <rect x="19" y="19" width="26" height="26" rx="2.5" fill="#FFFFFF" />
            <path d="M19 27.5h26M19 36h26M29 19v26" stroke="#10B981" strokeWidth="2" />
          </svg>
        </MacTile>
      );

    case 'site-primaria':
    case 'site-infantil':
    case 'site-tutoriales':
    case 'web-oficial':
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" aria-hidden="true">
            <rect x="10" y="13" width="44" height="38" rx="6" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.8" />
            <path d="M10 22h44" stroke="#93C5FD" strokeWidth="1.8" />
            <circle cx="15.5" cy="17.5" r="1.5" fill="#60A5FA" />
            <circle cx="20.5" cy="17.5" r="1.5" fill="#60A5FA" />
            <rect x="16" y="27" width="14" height="17" rx="3" fill="#2563EB" />
            <rect x="34" y="27" width="14" height="7" rx="2.5" fill="#60A5FA" />
            <rect x="34" y="37" width="14" height="7" rx="2.5" fill="#93C5FD" />
          </svg>
        </MacTile>
      );

    default:
      if (app?.domain === 'docs') {
        return (
          <MacTile bgStyle={SKY_GLASS_BG}>
            <MacFolderSvg
              badge={<circle cx="45" cy="42" r="5" fill="#FFFFFF" opacity="0.88" />}
            />
          </MacTile>
        );
      }
      return (
        <MacTile bgStyle={PORCELAIN_BG}>
          <svg viewBox="0 0 64 64" className="w-[80%] h-[80%]" aria-hidden="true">
            <rect x="14" y="14" width="36" height="36" rx="10" fill="#1E5AA8" />
            <circle cx="32" cy="32" r="9" fill="#FFFFFF" />
          </svg>
        </MacTile>
      );
  }
}
