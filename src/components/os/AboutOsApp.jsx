import React, { useState } from 'react';
import {
  Sparkles,
  History,
  HelpCircle,
  Building2,
  ExternalLink,
  Keyboard,
  ShieldCheck,
} from 'lucide-react';
import { OS_VERSION, OS_BUILD_DATE } from '../../design/designTokens';

const TABS = [
  { id: 'overview', label: 'Información', icon: Building2 },
  { id: 'whatsnew', label: 'Novedades', icon: Sparkles },
  { id: 'changelog', label: 'Registro de cambios', icon: History },
  { id: 'help', label: 'Ayuda y Tutoriales', icon: HelpCircle },
];

export default function AboutOsApp({ osUser, onOpenAppById, onOpenWelcomeWizard }) {
  const [tab, setTab] = useState('overview');

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-50/90 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden">
      <div className="px-6 pt-6 pb-4 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src="/app-logo.png"
            alt="Colegio San Buenaventura"
            className="w-14 h-14 rounded-2xl object-contain bg-white p-1.5 shadow-sm border border-slate-200"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight">San Buenaventura OS</h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold os-bg-accent-soft">
                v{OS_VERSION}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Colegio San Buenaventura (Madrid) · Educación Infantil y Educación Primaria
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  tab === t.id
                    ? 'os-btn-accent'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto space-y-5 text-xs leading-relaxed">
          {tab === 'overview' && (
            <>
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
                <h3 className="text-sm font-bold">Un colegio, un ecosistema digital</h3>
                <p className="opacity-80">
                  San Buenaventura OS reúne las 33 aplicaciones y recursos institucionales de Educación Infantil y Primaria, la integración directa con Google Workspace (@sanbuenaventura.org), el Radar de las 27 aulas y un espacio de trabajo personal sincronizado para cada docente.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="text-[10.5px] opacity-60">Versión del sistema</div>
                    <div className="text-sm font-bold mt-0.5">{OS_VERSION} ({OS_BUILD_DATE})</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="text-[10.5px] opacity-60">Ámbito académico</div>
                    <div className="text-sm font-bold mt-0.5">38 docentes · 27 aulas</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="text-[10.5px] opacity-60">Seguridad</div>
                    <div className="text-sm font-bold mt-0.5 flex items-center gap-1">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span>Workspace + RLS</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'whatsnew' && (
            <div className="space-y-3">
              {[
                {
                  title: 'Escritorio dinámico y carpetas de aplicaciones',
                  desc: 'Arrastra iconos para reorganizarlos, suéltalos uno sobre otro para crear carpetas, ordénalos por frecuencia y personaliza su tamaño.',
                },
                {
                  title: 'Widget Studio con 19 widgets reales',
                  desc: 'Incorpora Mi Horario, Mis Sustituciones, Radar de 27 Aulas, Google Calendar personal, Drive reciente, Notas rápidas, Tareas y AIudateca DUA.',
                },
                {
                  title: 'Multitarea real sin reinicio de formularios',
                  desc: 'Mantén varias ventanas abiertas a la vez, ajústalas en pantalla dividida 50/50 y minimízalas al Dock sin perder el estado de las aplicaciones embebidas.',
                },
                {
                  title: 'Modos de Trabajo y Buscador Universal ⌘K',
                  desc: 'Cambia con un clic entre Modo Aula, Tutoría, Dirección o Concentración, y localiza apps, protocolos y documentos de Drive con tolerancia a errores.',
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10"
                >
                  <div className="text-xs font-bold">{item.title}</div>
                  <p className="opacity-75 mt-1">{item.desc}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'changelog' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Versión 2.0.0</span>
                  <span className="font-mono text-[11px] opacity-60">{OS_BUILD_DATE}</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 opacity-85">
                  <li>Sistema de diseño centralizado con apariencia Claro/Oscuro/Auto independiente del fondo.</li>
                  <li>Persistencia individual por docente en Supabase (`os_user_preferences`) con políticas RLS estrictas.</li>
                  <li>Aislamiento de Modo Demo con datos ficticios y protección RGPD de horarios de apoyo en servidor.</li>
                  <li>Gestor de ventanas multitarea con Split-View, vista general Exposé e hibernación inteligente para Chromebooks.</li>
                  <li>Interfaz táctil adaptada específicamente para dispositivos móviles y actualización controlada de PWA.</li>
                </ul>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Versión 1.0.0</span>
                  <span className="font-mono text-[11px] opacity-60">Punto de restauración base</span>
                </div>
                <p className="opacity-75">
                  Lanzamiento inicial del escritorio con 33 aplicaciones, SSO para SanBuenActas y Orientación, y widgets de calendario y sustituciones.
                </p>
              </div>
            </div>
          )}

          {tab === 'help' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-2.5">
                <div className="font-bold flex items-center gap-1.5 text-sm">
                  <Keyboard className="w-4 h-4 os-text-accent" />
                  <span>Atajos útiles del sistema</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <span>Buscador Universal</span>
                    <kbd className="font-mono font-bold">⌘K / Ctrl+K</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <span>Menú del escritorio / icono</span>
                    <kbd className="font-mono font-bold">Clic derecho / Mantener</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <span>Crear carpeta de apps</span>
                    <kbd className="font-mono font-bold">Arrastrar sobre icono</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <span>Dividir pantalla 50/50</span>
                    <kbd className="font-mono font-bold">Arrastrar al borde</kbd>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {osUser && (
                  <button
                    type="button"
                    onClick={() => onOpenAppById?.('site-tutoriales')}
                    className="px-4 py-2 rounded-xl os-btn-accent font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Portal de Tutoriales TIC</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenAppById?.('aiudateca')}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 font-semibold cursor-pointer"
                >
                  Abrir La AIudateca
                </button>
                {onOpenWelcomeWizard && (
                  <button
                    type="button"
                    onClick={onOpenWelcomeWizard}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 font-semibold cursor-pointer"
                  >
                    Repetir asistente de bienvenida
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
