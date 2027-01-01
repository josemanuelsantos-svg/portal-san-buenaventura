import React, { useState } from 'react';
import {
  Palette,
  Monitor,
  PanelBottom,
  LayoutGrid,
  Star,
  Bell,
  Accessibility,
  Cloud,
  RotateCcw,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  OS_WALLPAPERS,
  OS_ACCENTS,
  OS_ICON_SIZES,
  OS_DOCK_SIZES,
} from '../../design/designTokens';
import { getDefaultWidgets } from '../../services/preferencesService';
import OsAppIcon from './OsAppIcon';

const SECTIONS = [
  { id: 'appearance', label: 'Apariencia y Fondo', icon: Palette },
  { id: 'desktop', label: 'Escritorio e Iconos', icon: Monitor },
  { id: 'dock', label: 'Dock', icon: PanelBottom },
  { id: 'widgets', label: 'Widgets', icon: LayoutGrid },
  { id: 'favorites', label: 'Apps Favoritas', icon: Star },
  { id: 'notifications', label: 'Notificaciones y Sesión', icon: Bell },
  { id: 'accessibility', label: 'Accesibilidad', icon: Accessibility },
  { id: 'account', label: 'Cuenta y Nube', icon: Cloud },
];

export default function SystemSettingsApp({
  prefs,
  updatePreferences,
  restoreDefaultDesktop,
  syncState = 'local',
  osUser = null,
  availableApps = [],
  initialSection = 'appearance',
  onOpenWidgetStudio,
  onOpenWelcomeWizard,
}) {
  const [section, setSection] = useState(initialSection || 'appearance');

  const toggleFavorite = (appId) => {
    const exists = prefs.favorites.includes(appId);
    const next = exists
      ? prefs.favorites.filter((id) => id !== appId)
      : [...prefs.favorites, appId];
    updatePreferences({ favorites: next });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col sm:flex-row bg-slate-50/90 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden">
      {/* Barra lateral estilo Ajustes del Sistema */}
      <aside className="w-full sm:w-56 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-200/80 dark:border-white/10 bg-slate-100/75 dark:bg-slate-900/70 p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const active = section === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSection(sec.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0 ${
                active
                  ? 'os-btn-accent shadow-xs'
                  : 'hover:bg-black/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{sec.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Panel principal de configuración */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-7">
        <div className="max-w-2xl space-y-6">
          {section === 'appearance' && (
            <>
              <div>
                <h2 className="text-base font-bold tracking-tight">Apariencia y Fondo</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Personaliza el modo visual del sistema de forma independiente al fondo del escritorio.
                </p>
              </div>

              {/* Modo Claro / Oscuro / Automático */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
                <div className="text-xs font-bold">Apariencia del sistema</div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'light', title: 'Claro', desc: 'Superficies luminosas' },
                    { id: 'dark', title: 'Oscuro', desc: 'Baja fatiga visual' },
                    { id: 'system', title: 'Automático', desc: 'Según tu dispositivo' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePreferences({ appearance: opt.id })}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        prefs.appearance === opt.id
                          ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                          : 'border-slate-200/80 dark:border-white/10 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="text-xs font-bold">{opt.title}</div>
                      <div className="text-[11px] opacity-65 mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Color de acento */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
                <div className="text-xs font-bold">Color de acento institucional</div>
                <div className="flex flex-wrap gap-2.5">
                  {Object.values(OS_ACCENTS).map((acc) => {
                    const selected = prefs.accentId === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => updatePreferences({ accentId: acc.id })}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition cursor-pointer ${
                          selected
                            ? 'border-slate-900 dark:border-white bg-black/[0.04] dark:bg-white/10 font-semibold'
                            : 'border-slate-200/80 dark:border-white/10 hover:bg-black/[0.03]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-white"
                          style={{ backgroundColor: acc.primary }}
                        >
                          {selected && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span>{acc.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fondos de escritorio */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
                <div className="text-xs font-bold">Fondo de escritorio</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.values(OS_WALLPAPERS).map((wp) => {
                    const selected = prefs.wallpaperId === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => updatePreferences({ wallpaperId: wp.id })}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'border-[var(--os-accent)] ring-2 ring-[var(--os-accent-soft)]'
                            : 'border-slate-200/80 dark:border-white/10 hover:bg-black/[0.02]'
                        }`}
                      >
                        <div
                          className="w-14 h-10 rounded-lg border border-black/10 shrink-0"
                          style={{ background: wp.preview }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{wp.name}</div>
                          <div className="text-[11px] opacity-65 truncate">{wp.subtitle}</div>
                        </div>
                        {selected && <Check className="w-4 h-4 os-text-accent shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Densidad visual */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold">Densidad visual</div>
                  <div className="text-[11px] opacity-65">
                    Ajusta el espaciado general de paneles y listas.
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { id: 'compact', label: 'Compacta' },
                    { id: 'standard', label: 'Estándar' },
                    { id: 'comfortable', label: 'Amplia' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => updatePreferences({ density: d.id })}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        prefs.density === d.id ? 'os-btn-accent' : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {section === 'desktop' && (
            <>
              <div>
                <h2 className="text-base font-bold tracking-tight">Escritorio e Iconos</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ajusta el tamaño, orden y visibilidad de los accesos directos en tu escritorio.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Tamaño de los iconos</div>
                    <div className="text-[11px] opacity-65">Escala de la cuadrícula del escritorio</div>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    {Object.values(OS_ICON_SIZES).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() =>
                          updatePreferences({
                            desktop: { ...prefs.desktop, iconSize: sz.id },
                          })
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          prefs.desktop.iconSize === sz.id
                            ? 'os-btn-accent'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Ordenación de iconos</div>
                    <div className="text-[11px] opacity-65">
                      En posición libre puedes arrastrar iconos entre sí para crear carpetas.
                    </div>
                  </div>
                  <select
                    value={prefs.desktop.sortBy}
                    onChange={(e) =>
                      updatePreferences({
                        desktop: { ...prefs.desktop, sortBy: e.target.value },
                      })
                    }
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  >
                    <option value="manual">Posición libre (manual)</option>
                    <option value="name">Por nombre (A–Z)</option>
                    <option value="category">Por categoría</option>
                    <option value="frequency">Por frecuencia de uso</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Mostrar nombres de aplicaciones</div>
                    <div className="text-[11px] opacity-65">
                      Oculta las etiquetas para un escritorio ultraminimalista.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.desktop.showLabels}
                    onChange={(e) =>
                      updatePreferences({
                        desktop: { ...prefs.desktop, showLabels: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Distribución predeterminada</div>
                    <div className="text-[11px] opacity-65">
                      Restaura las 12 aplicaciones principales del colegio.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={restoreDefaultDesktop}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restaurar escritorio</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {section === 'dock' && (
            <>
              <div>
                <h2 className="text-base font-bold tracking-tight">Configuración del Dock</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Controla la posición, tamaño, ocultación automática y accesos de Google Workspace.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-bold">Posición en pantalla</div>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    {[
                      { id: 'bottom', label: 'Inferior' },
                      { id: 'left', label: 'Izquierda' },
                      { id: 'right', label: 'Derecha' },
                    ].map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() =>
                          updatePreferences({
                            dock: { ...prefs.dock, position: pos.id },
                          })
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          prefs.dock.position === pos.id
                            ? 'os-btn-accent'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-bold">Tamaño del Dock</div>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    {Object.values(OS_DOCK_SIZES).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() =>
                          updatePreferences({
                            dock: { ...prefs.dock, size: sz.id },
                          })
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          prefs.dock.size === sz.id
                            ? 'os-btn-accent'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Ocultar y mostrar el Dock automáticamente</div>
                    <div className="text-[11px] opacity-65">
                      Libera espacio vertical al trabajar con ventanas abiertas.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.dock.autoHide}
                    onChange={(e) =>
                      updatePreferences({
                        dock: { ...prefs.dock, autoHide: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Mostrar aplicaciones recientes en el Dock</div>
                    <div className="text-[11px] opacity-65">
                      Muestra hasta 3 aplicaciones utilizadas recientemente que no estén ancladas.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.dock.showRecents}
                    onChange={(e) =>
                      updatePreferences({
                        dock: { ...prefs.dock, showRecents: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Accesos directos de Google Workspace</div>
                    <div className="text-[11px] opacity-65">
                      Gmail, Drive, Classroom, Calendar y Docs siempre a mano.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.dock.showWorkspaceApps}
                    onChange={(e) =>
                      updatePreferences({
                        dock: { ...prefs.dock, showWorkspaceApps: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'widgets' && (
            <>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold tracking-tight">Widgets del Escritorio</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Tienes {prefs.widgets.active.length} widgets activos en tu panel lateral.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenWidgetStudio}
                  className="px-3.5 py-2 rounded-xl os-btn-accent text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Abrir Widget Studio</span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
                {prefs.widgets.active.map((w, idx) => (
                  <div
                    key={w.instanceId}
                    className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-white/10 text-xs"
                  >
                    <div className="font-semibold">
                      {idx + 1}. {w.widgetId}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {['S', 'M', 'L'].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => {
                            const next = prefs.widgets.active.map((item) =>
                              item.instanceId === w.instanceId ? { ...item, size: sz } : item
                            );
                            updatePreferences({
                              widgets: { ...prefs.widgets, active: next },
                            });
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                            w.size === sz
                              ? 'os-btn-accent'
                              : 'bg-slate-100 dark:bg-slate-800 opacity-75'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      updatePreferences({
                        widgets: { ...prefs.widgets, active: getDefaultWidgets() },
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restaurar los 3 widgets originales</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {section === 'favorites' && (
            <>
              <div>
                <h2 className="text-base font-bold tracking-tight">Aplicaciones Favoritas</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Aparecen destacadas en el widget de Favoritas y en el buscador universal (⌘K).
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {availableApps.map((app) => {
                  const isFav = prefs.favorites.includes(app.id);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => toggleFavorite(app.id)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        isFav
                          ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-white/10'
                      }`}
                    >
                      <OsAppIcon app={app} variant="small" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">
                          {app.desktopLabel || app.name}
                        </div>
                      </div>
                      {isFav && <Star className="w-3.5 h-3.5 os-text-accent fill-current shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {section === 'notifications' && (
            <>
              <div>
                <h2 className="text-base font-bold tracking-tight">Notificaciones y Rendimiento</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Gestiona avisos docentes, recuperación de sesión y memoria en Chromebooks.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Avisos inteligentes de cambio de clase</div>
                    <div className="text-[11px] opacity-65">
                      Notificaciones discretas antes de recreos o inicio de sesión lectiva.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.notifications.smartAlerts}
                    onChange={(e) =>
                      updatePreferences({
                        notifications: { ...prefs.notifications, smartAlerts: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Silenciar avisos en Modo Concentración</div>
                    <div className="text-[11px] opacity-65">
                      Oculta alertas no urgentes mientras trabajas en Modo Concentración.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.notifications.muteNonPriorityInFocus}
                    onChange={(e) =>
                      updatePreferences({
                        notifications: {
                          ...prefs.notifications,
                          muteNonPriorityInFocus: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Restaurar ventanas al volver a entrar</div>
                    <div className="text-[11px] opacity-65">
                      Recupera de forma segura las aplicaciones abiertas de tu sesión anterior.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.session.restoreWindowsOnLoad}
                    onChange={(e) =>
                      updatePreferences({
                        session: { ...prefs.session, restoreWindowsOnLoad: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Límite de ventanas activas en memoria</div>
                    <div className="text-[11px] opacity-65">
                      Hiberna automáticamente ventanas antiguas en segundo plano para ahorrar RAM.
                    </div>
                  </div>
                  <select
                    value={prefs.session.maxLiveIframes || 4}
                    onChange={(e) =>
                      updatePreferences({
                        session: { ...prefs.session, maxLiveIframes: Number(e.target.value) },
                      })
                    }
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  >
                    <option value={2}>2 apps (Chromebook ligero)</option>
                    <option value={4}>4 apps (Recomendado)</option>
                    <option value={6}>6 apps (Equipo potente)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {section === 'accessibility' && (
            <>
              <div>
                <h2 className="text-base font-bold tracking-tight">Accesibilidad</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Opciones de legibilidad, contraste reforzado y reducción de movimiento.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Aumentar contraste de superficies</div>
                    <div className="text-[11px] opacity-65">
                      Reduce transparencias y refuerza bordes para máxima nitidez en proyectores.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.accessibility.highContrast}
                    onChange={(e) =>
                      updatePreferences({
                        accessibility: { ...prefs.accessibility, highContrast: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Reducir movimiento y animaciones</div>
                    <div className="text-[11px] opacity-65">
                      Transiciones instantáneas y menor carga gráfica.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.accessibility.reducedMotion}
                    onChange={(e) =>
                      updatePreferences({
                        accessibility: { ...prefs.accessibility, reducedMotion: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold">Tamaño tipográfico ampliado</div>
                    <div className="text-[11px] opacity-65">
                      Incrementa ligeramente el cuerpo base de toda la interfaz.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.accessibility.fontScale === 'large'}
                    onChange={(e) =>
                      updatePreferences({
                        accessibility: {
                          ...prefs.accessibility,
                          fontScale: e.target.checked ? 'large' : 'normal',
                        },
                      })
                    }
                    className="w-4 h-4 accent-[var(--os-accent)] cursor-pointer"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'account' && (
            <>
              <div>
                <h2 className="text-base font-bold tracking-tight">Cuenta y Sincronización Cloud</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tus preferencias viajan contigo a cualquier ordenador del colegio mediante Supabase RLS.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="opacity-65">Usuario autenticado</span>
                  <span className="font-bold">
                    {osUser ? `${osUser.name} (${osUser.email})` : 'Modo Demo sin autenticar'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="opacity-65">Rol institucional</span>
                  <span className="font-semibold">{osUser?.roleLabel || 'Vista previa'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="opacity-65">Estado de sincronización</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        syncState === 'synced'
                          ? 'bg-emerald-500'
                          : syncState === 'syncing'
                            ? 'bg-amber-400'
                            : syncState === 'error'
                              ? 'bg-rose-500'
                              : 'bg-slate-400'
                      }`}
                    />
                    <span>
                      {syncState === 'synced'
                        ? 'Sincronizado en Supabase'
                        : syncState === 'syncing'
                          ? 'Guardando cambios...'
                          : syncState === 'error'
                            ? 'Caché local activa (sin red)'
                            : 'Guardado en caché local'}
                    </span>
                  </span>
                </div>

                {onOpenWelcomeWizard && (
                  <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex justify-end">
                    <button
                      type="button"
                      onClick={onOpenWelcomeWizard}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 os-text-accent" />
                      <span>Abrir asistente de bienvenida</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
