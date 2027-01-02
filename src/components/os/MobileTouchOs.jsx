import React, { useState } from 'react';
import {
  Search,
  CloudRain,
  Home,
  LayoutGrid,
  Layers,
  SlidersHorizontal,
  X,
  ExternalLink,
  RefreshCw,
  ChevronLeft,
  Plus,
  Lock,
} from 'lucide-react';
import { GOOGLE_WORKSPACE_APPS, getIframeAllowPolicy, isPrivateInstitutionalResource } from '../../data/osAppsCatalog';
import {
  GmailDockIcon,
  DriveDockIcon,
  ClassroomDockIcon,
  CalendarDockIcon,
  DocsDockIcon,
  GeminiDockIcon,
  NotebookLmDockIcon,
  SanBuenaventuraShield,
} from '../OsWorkspaceIcons';
import OsAppIcon from './OsAppIcon';
import { RenderWidgetInstance } from '../../widgets/WidgetComponents';

export default function MobileTouchOs({
  now,
  wallpaperStyle,
  isDarkSurface,
  osUser,
  userDisplayName,
  activeWorkspace,
  allWorkspaces = [],
  apps = [],
  activeWidgets = [],
  widgetContext,
  windows = [],
  focusedWindowId = null,
  rainModeToday = false,
  driveDocsApps = [],
  onSelectWorkspace,
  onToggleRainMode,
  onOpenSpotlight,
  onOpenProfileMenu,
  onOpenApp,
  onOpenGoogleWorkspace,
  onOpenWidgetStudio,
  onOpenSettings,
  onFocusWindow,
  onMinimizeWindow,
  onCloseWindow,
  onReloadWindow,
  onRadarSlotRef,
  onAulaSlotRef,
  renderSystemWindowContent,
}) {
  const [mobileTab, setMobileTab] = useState('home'); // 'home' | 'widgets' | 'all' | 'switcher'
  const activeWin = windows.find((w) => w.id === focusedWindowId && !w.minimized) || null;

  return (
    <div
      style={wallpaperStyle}
      className={`h-dvh w-screen overflow-hidden flex flex-col justify-between select-none ${
        isDarkSurface ? 'text-slate-100' : 'text-slate-800'
      }`}
    >
      {/* Barra superior táctil compacta */}
      <header className="h-12 px-3.5 os-surface-menubar flex items-center justify-between gap-2 z-30 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <SanBuenaventuraShield className="w-5 h-5 shrink-0" />
          <select
            aria-label="Modo de trabajo"
            value={activeWorkspace.id}
            onChange={(e) => onSelectWorkspace(e.target.value)}
            className="text-xs font-bold bg-black/[0.05] dark:bg-white/10 px-2.5 py-1 rounded-full outline-none max-w-[140px] truncate"
          >
            {allWorkspaces.map((ws) => (
              <option key={ws.id} value={ws.id} className="text-slate-900">
                {ws.shortName || ws.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!osUser && (
            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/20 text-amber-800 dark:text-amber-300">
              Demo
            </span>
          )}
          <button
            type="button"
            onClick={onOpenSpotlight}
            aria-label="Buscar"
            className="p-2 rounded-full bg-black/[0.05] dark:bg-white/10"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleRainMode}
            aria-label="Modo Lluvia"
            className={`p-2 rounded-full ${
              rainModeToday ? 'os-btn-accent' : 'bg-black/[0.05] dark:bg-white/10'
            }`}
          >
            <CloudRain className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenProfileMenu}
            aria-label="Perfil de usuario"
            className="w-7 h-7 rounded-full os-btn-accent text-xs font-bold flex items-center justify-center overflow-hidden"
          >
            {osUser?.avatarUrl ? (
              <img src={osUser.avatarUrl} alt={userDisplayName} className="w-full h-full object-cover" />
            ) : (
              userDisplayName[0]
            )}
          </button>
        </div>
      </header>

      {/* Contenido principal móvil según pestaña táctil */}
      <main className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-24 space-y-5">
        {mobileTab === 'home' && (
          <>
            {/* Fila rápida Google Workspace + Gemini & NotebookLM */}
            <div className="os-surface-widget p-3 flex items-center justify-between gap-2 overflow-x-auto">
              {GOOGLE_WORKSPACE_APPS.map((gws) => (
                <button
                  key={gws.id}
                  type="button"
                  onClick={() => onOpenGoogleWorkspace(gws)}
                  className="flex flex-col items-center gap-1 shrink-0 min-w-[46px]"
                  aria-label={gws.name}
                >
                  {gws.id === 'gws-gmail' && <GmailDockIcon sizeClass="w-10 h-10 rounded-[12px]" />}
                  {gws.id === 'gws-drive' && <DriveDockIcon sizeClass="w-10 h-10 rounded-[12px]" />}
                  {gws.id === 'gws-classroom' && <ClassroomDockIcon sizeClass="w-10 h-10 rounded-[12px]" />}
                  {gws.id === 'gws-calendar' && (
                    <CalendarDockIcon dayNumber={now.getDate()} sizeClass="w-10 h-10 rounded-[12px]" />
                  )}
                  {gws.id === 'gws-docs' && <DocsDockIcon sizeClass="w-10 h-10 rounded-[12px]" />}
                  {gws.id === 'gws-gemini' && <GeminiDockIcon sizeClass="w-10 h-10 rounded-[12px]" />}
                  {gws.id === 'gws-notebooklm' && <NotebookLmDockIcon sizeClass="w-10 h-10 rounded-[12px]" />}
                  <span className="text-[10px] font-medium opacity-80">
                    {gws.name.replace('Google ', '')}
                  </span>
                </button>
              ))}
            </div>

            {/* Cuadrícula táctil de aplicaciones principales */}
            <div className="grid grid-cols-4 gap-x-2 gap-y-4 place-items-center pt-1">
              {apps.slice(0, 16).map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onOpenApp(app)}
                  className="flex flex-col items-center gap-1.5 w-full active:scale-95 transition-transform"
                >
                  <OsAppIcon
                    app={app}
                    variant="desktop"
                    iconSizeId="small"
                    locked={!osUser && isPrivateInstitutionalResource(app)}
                  />
                  <span className="text-[11px] font-medium text-center line-clamp-1 max-w-full">
                    {app.desktopLabel || app.name}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {mobileTab === 'widgets' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Mis Widgets</h2>
              <button
                type="button"
                onClick={onOpenWidgetStudio}
                className="px-3 py-1.5 rounded-full os-btn-accent text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Widget Studio</span>
              </button>
            </div>
            {activeWidgets.map((inst) => (
              <RenderWidgetInstance key={inst.instanceId} instance={inst} ctx={widgetContext} />
            ))}
          </div>
        )}

        {mobileTab === 'all' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold">Catálogo Completo ({apps.length})</h2>
            <div className="grid grid-cols-4 gap-x-2 gap-y-4 place-items-center">
              {apps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onOpenApp(app)}
                  className="flex flex-col items-center gap-1.5 w-full active:scale-95 transition-transform"
                >
                  <OsAppIcon
                    app={app}
                    variant="desktop"
                    iconSizeId="small"
                    locked={!osUser && isPrivateInstitutionalResource(app)}
                  />
                  <span className="text-[11px] font-medium text-center line-clamp-1 max-w-full">
                    {app.desktopLabel || app.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mobileTab === 'switcher' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold">Aplicaciones Abiertas ({windows.length})</h2>
            {windows.length === 0 ? (
              <div className="os-surface-widget p-6 text-center text-xs opacity-65">
                No tienes ninguna aplicación abierta en segundo plano.
              </div>
            ) : (
              <div className="space-y-2.5">
                {windows.map((win) => (
                  <div
                    key={win.id}
                    className="os-surface-widget p-3.5 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onFocusWindow(win.id)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left"
                    >
                      <OsAppIcon app={win.app} variant="small" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{win.app.name}</div>
                        <div className="text-[10.5px] opacity-60">Toca para volver a la ventana</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCloseWindow(win.id)}
                      className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-300"
                      aria-label={`Cerrar ${win.app.name}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Ventanas a pantalla completa en móvil (mantenidas en el DOM al minimizar para conservar formularios) */}
      {windows.map((win) => {
        const isCurrent = activeWin?.id === win.id;
        return (
          <div
            key={`mob-win-${win.id}`}
            className={`fixed inset-0 z-40 flex flex-col bg-white dark:bg-slate-950 transition-transform duration-200 ${
              isCurrent ? 'translate-y-0 visible' : 'translate-y-full invisible pointer-events-none'
            }`}
          >
            <div className="h-12 px-3 border-b border-slate-200 dark:border-white/10 bg-slate-100/95 dark:bg-slate-900/95 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onMinimizeWindow(win.id)}
                className="inline-flex items-center gap-1 text-xs font-bold os-text-accent px-2 py-1 rounded-lg"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Inicio</span>
              </button>
              <span className="text-xs font-bold truncate">{win.app.name}</span>
              <div className="flex items-center gap-1">
                {win.type === 'url' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onReloadWindow(win.id)}
                      className="p-1.5 rounded-lg"
                      aria-label="Recargar"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => window.open(win.url, '_blank', 'noopener,noreferrer')}
                      className="p-1.5 rounded-lg"
                      aria-label="Abrir fuera"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onCloseWindow(win.id)}
                  className="p-1.5 rounded-lg text-rose-500"
                  aria-label="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {win.type === 'url' && (
                <iframe
                  key={`${win.id}-${win.reloadKey}`}
                  src={win.url}
                  title={win.app.name}
                  className="w-full h-full flex-1 border-0 bg-white"
                  allow={getIframeAllowPolicy(win.app)}
                />
              )}
              {win.type === 'radar' && (
                <div ref={onRadarSlotRef} className="flex-1 min-h-0 flex flex-col overflow-hidden" />
              )}
              {win.type === 'aula' && (
                <div ref={onAulaSlotRef} className="flex-1 min-h-0 flex flex-col overflow-hidden" />
              )}
              {win.type === 'folders' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {osUser ? (
                    driveDocsApps.map((doc) => (
                      <a
                        key={doc.id}
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-center gap-3"
                      >
                        <OsAppIcon app={doc} variant="small" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{doc.name}</div>
                          <div className="text-[11px] opacity-65 truncate">{doc.description}</div>
                        </div>
                      </a>
                    ))
                  ) : (
                    <div className="py-16 text-center text-xs opacity-65 space-y-2">
                      <Lock className="w-6 h-6 mx-auto opacity-50" />
                      <p>Inicia sesión con @sanbuenaventura.org para ver las carpetas internas.</p>
                    </div>
                  )}
                </div>
              )}
              {['settings', 'widgets', 'about', 'ai-bridge'].includes(win.type) &&
                renderSystemWindowContent?.(win)}
            </div>
          </div>
        );
      })}

      {/* Barra de navegación inferior táctil específica para móvil */}
      <nav
        aria-label="Navegación móvil San Buenaventura OS"
        className="fixed bottom-0 inset-x-0 h-16 px-3 os-surface-dock rounded-t-2xl border-t flex items-center justify-around z-30"
      >
        {[
          { id: 'home', label: 'Inicio', icon: Home },
          { id: 'widgets', label: 'Widgets', icon: LayoutGrid },
          { id: 'all', label: 'Catálogo', icon: Search },
          { id: 'switcher', label: `Abiertas (${windows.length})`, icon: Layers },
        ].map((item) => {
          const Icon = item.icon;
          const selected = mobileTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMobileTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10.5px] font-semibold ${
                selected ? 'os-text-accent' : 'opacity-65'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onOpenSettings('appearance')}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10.5px] font-semibold opacity-65"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Ajustes</span>
        </button>
      </nav>
    </div>
  );
}
