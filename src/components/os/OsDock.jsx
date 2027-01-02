import React, { useState, useEffect } from 'react';
import {
  Pin,
  PinOff,
  ExternalLink,
  X,
  Minimize2,
  Maximize2,
  SlidersHorizontal,
  Layers,
} from 'lucide-react';
import { GOOGLE_WORKSPACE_APPS } from '../../data/osAppsCatalog';
import { OS_DOCK_SIZES } from '../../design/designTokens';
import {
  GmailDockIcon,
  DriveDockIcon,
  ClassroomDockIcon,
  CalendarDockIcon,
  DocsDockIcon,
  GeminiDockIcon,
  NotebookLmDockIcon,
  LaunchpadDockIcon,
} from '../OsWorkspaceIcons';
import OsAppIcon from './OsAppIcon';

export default function OsDock({
  now,
  dockPrefs,
  appsById = {},
  windows = [],
  focusedWindowId = null,
  recentAppIds = [],
  onOpenGoogleWorkspace,
  onToggleLaunchpad,
  onOpenApp,
  onFocusOrRestoreWindow,
  onMinimizeWindow,
  onCloseWindow,
  onToggleOverview,
  onUpdateDockPrefs,
  onOpenSettings,
}) {
  const [dragPinIdx, setDragPinIdx] = useState(null);
  const [hoverReveal, setHoverReveal] = useState(false);
  const [contextMenu, setContextMenu] = useState(null);

  const position = dockPrefs?.position || 'bottom';
  const sizeId = dockPrefs?.size || 'medium';
  const autoHide = Boolean(dockPrefs?.autoHide);
  const showRecents = dockPrefs?.showRecents !== false;
  const showWorkspaceApps = dockPrefs?.showWorkspaceApps !== false;
  const pinnedIds = dockPrefs?.pinnedAppIds || [];

  const sizeCfg = OS_DOCK_SIZES[sizeId] || OS_DOCK_SIZES.medium;
  const isVertical = position === 'left' || position === 'right';
  const hasAnyOpenWindow = windows.some((w) => !w.minimized);
  const shouldCollapse = autoHide && hasAnyOpenWindow && !hoverReveal && !contextMenu;

  useEffect(() => {
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const pinnedApps = pinnedIds.map((id) => appsById[id]).filter(Boolean);
  const pinnedSet = new Set(pinnedApps.map((a) => a.id));

  // Running windows that are NOT already in pinnedApps
  const unpinnedRunningWindows = windows.filter((w) => !pinnedSet.has(w.id));
  const runningIdsSet = new Set(windows.map((w) => w.id));

  // Recent apps not pinned and not currently open
  const recentApps = showRecents
    ? recentAppIds
        .filter((id) => !pinnedSet.has(id) && !runningIdsSet.has(id))
        .map((id) => appsById[id])
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const togglePin = (appId) => {
    const exists = pinnedIds.includes(appId);
    const next = exists ? pinnedIds.filter((id) => id !== appId) : [...pinnedIds, appId];
    onUpdateDockPrefs({ pinnedAppIds: next });
  };

  const handleDropPin = (toIdx) => {
    if (dragPinIdx === null || dragPinIdx === toIdx) return;
    const next = [...pinnedIds];
    const [moved] = next.splice(dragPinIdx, 1);
    next.splice(toIdx, 0, moved);
    onUpdateDockPrefs({ pinnedAppIds: next });
    setDragPinIdx(null);
  };

  const openDockContextMenu = (e, app) => {
    e.preventDefault();
    e.stopPropagation();
    const win = windows.find((w) => w.id === app?.id) || null;
    const x = Math.min(e.clientX || 120, window.innerWidth - 220);
    const y = Math.min(e.clientY || 120, window.innerHeight - 230);
    setContextMenu({ x, y, app, win });
  };

  const wrapperPositionClass =
    position === 'left'
      ? 'fixed left-2.5 top-1/2 -translate-y-1/2 z-[60] max-h-[88vh]'
      : position === 'right'
        ? 'fixed right-2.5 top-1/2 -translate-y-1/2 z-[60] max-h-[88vh]'
        : 'fixed bottom-2.5 left-1/2 -translate-x-1/2 z-[60] max-w-[96vw]';

  const hideTransformClass = shouldCollapse
    ? position === 'left'
      ? '-translate-x-[82%] opacity-35'
      : position === 'right'
        ? 'translate-x-[82%] opacity-35'
        : 'translate-y-[78%] opacity-35'
    : '';

  const hoverAnimClass = isVertical
    ? position === 'left'
      ? 'hover:translate-x-1'
      : 'hover:-translate-x-1'
    : 'hover:-translate-y-1';

  const dividerClass = isVertical
    ? 'h-px w-7 bg-black/10 dark:bg-white/15 my-0.5 shrink-0'
    : 'w-px h-7 bg-black/10 dark:bg-white/15 mx-0.5 shrink-0';

  return (
    <>
      {/* Franja sensible de activación cuando auto-hide está habilitado */}
      {autoHide && (
        <div
          onMouseEnter={() => setHoverReveal(true)}
          className={
            position === 'left'
              ? 'fixed left-0 inset-y-12 w-3 z-30'
              : position === 'right'
                ? 'fixed right-0 inset-y-12 w-3 z-30'
                : 'fixed bottom-0 inset-x-12 h-3 z-30'
          }
        />
      )}

      <nav
        aria-label="Dock de Google Workspace y Aplicaciones"
        onMouseEnter={() => setHoverReveal(true)}
        onMouseLeave={() => setHoverReveal(false)}
        onContextMenu={(e) => openDockContextMenu(e, null)}
        className={`${wrapperPositionClass} transition-all duration-200 ${hideTransformClass}`}
      >
        <div
          className={`os-surface-dock rounded-[22px] px-3 py-2 flex ${
            isVertical ? 'flex-col overflow-y-auto' : 'flex-row overflow-x-auto'
          } items-center gap-2`}
        >
          {/* 1. Accesos directos Google Workspace */}
          {showWorkspaceApps && (
            <>
              {GOOGLE_WORKSPACE_APPS.map((gws) => (
                <button
                  key={gws.id}
                  type="button"
                  onClick={() => onOpenGoogleWorkspace(gws)}
                  title={`Abrir ${gws.name} (@sanbuenaventura.org)`}
                  className={`transition-transform duration-150 ${hoverAnimClass} active:scale-95 cursor-pointer shrink-0`}
                >
                  {gws.id === 'gws-gmail' && <GmailDockIcon sizeClass={sizeCfg.box} />}
                  {gws.id === 'gws-drive' && <DriveDockIcon sizeClass={sizeCfg.box} />}
                  {gws.id === 'gws-classroom' && <ClassroomDockIcon sizeClass={sizeCfg.box} />}
                  {gws.id === 'gws-calendar' && (
                    <CalendarDockIcon dayNumber={now.getDate()} sizeClass={sizeCfg.box} />
                  )}
                  {gws.id === 'gws-docs' && <DocsDockIcon sizeClass={sizeCfg.box} />}
                  {gws.id === 'gws-gemini' && <GeminiDockIcon sizeClass={sizeCfg.box} />}
                  {gws.id === 'gws-notebooklm' && <NotebookLmDockIcon sizeClass={sizeCfg.box} />}
                </button>
              ))}
              <div className={dividerClass} />
            </>
          )}

          {/* 2. Launchpad + Vista general multitarea */}
          <button
            type="button"
            onClick={onToggleLaunchpad}
            title="Launchpad · Todas las aplicaciones"
            className={`transition-transform duration-150 ${hoverAnimClass} active:scale-95 cursor-pointer shrink-0`}
          >
            <LaunchpadDockIcon sizeClass={sizeCfg.box} />
          </button>

          {windows.length > 1 && (
            <button
              type="button"
              onClick={onToggleOverview}
              title={`Vista general de ventanas (${windows.length} abiertas)`}
              className={`${sizeCfg.box} bg-gradient-to-b from-slate-700 to-slate-900 text-white shadow-sm flex items-center justify-center transition-transform duration-150 ${hoverAnimClass} active:scale-95 cursor-pointer shrink-0`}
            >
              <Layers className={sizeCfg.glyph} />
            </button>
          )}

          {/* 3. Aplicaciones Favoritas Ancladas (reordenables mediante arrastre) */}
          {pinnedApps.map((app, idx) => {
            const win = windows.find((w) => w.id === app.id);
            const isFocused = win && !win.minimized && focusedWindowId === win.id;
            return (
              <button
                key={app.id}
                type="button"
                draggable
                onDragStart={() => setDragPinIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropPin(idx)}
                onDragEnd={() => setDragPinIdx(null)}
                onClick={() => {
                  if (win) onFocusOrRestoreWindow(win.id);
                  else onOpenApp(app);
                }}
                onContextMenu={(e) => openDockContextMenu(e, app)}
                title={`${app.name}${win?.minimized ? ' (minimizada)' : ''}`}
                className={`relative transition-transform duration-150 ${hoverAnimClass} active:scale-95 cursor-pointer shrink-0`}
              >
                <OsAppIcon app={app} variant="dock" dockSizeId={sizeId} />
                {win && (
                  <span
                    className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full transition-all ${
                      win.minimized
                        ? 'w-1.5 h-1.5 bg-amber-400'
                        : isFocused
                          ? 'w-3 h-1 bg-[var(--os-accent)]'
                          : 'w-1.5 h-1.5 bg-slate-600 dark:bg-slate-200'
                    }`}
                  />
                )}
              </button>
            );
          })}

          {/* 4. Ventanas Abiertas / Minimizadas no ancladas */}
          {unpinnedRunningWindows.length > 0 && (
            <>
              <div className={dividerClass} />
              {unpinnedRunningWindows.map((win) => {
                const isFocused = !win.minimized && focusedWindowId === win.id;
                return (
                  <button
                    key={win.id}
                    type="button"
                    onClick={() => onFocusOrRestoreWindow(win.id)}
                    onContextMenu={(e) => openDockContextMenu(e, win.app)}
                    title={`${win.app.name}${win.minimized ? ' · Clic para restaurar' : ''}`}
                    className={`relative transition-transform duration-150 ${hoverAnimClass} active:scale-95 cursor-pointer shrink-0 ${
                      win.minimized ? 'opacity-80' : ''
                    }`}
                  >
                    <OsAppIcon app={win.app} variant="dock" dockSizeId={sizeId} />
                    <span
                      className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full ${
                        win.minimized
                          ? 'w-1.5 h-1.5 bg-amber-400'
                          : isFocused
                            ? 'w-3 h-1 bg-[var(--os-accent)]'
                            : 'w-1.5 h-1.5 bg-slate-600 dark:bg-slate-200'
                      }`}
                    />
                  </button>
                );
              })}
            </>
          )}

          {/* 5. Aplicaciones Recientes */}
          {recentApps.length > 0 && (
            <>
              <div className={dividerClass} />
              {recentApps.map((app) => (
                <button
                  key={`rec-${app.id}`}
                  type="button"
                  onClick={() => onOpenApp(app)}
                  onContextMenu={(e) => openDockContextMenu(e, app)}
                  title={`Reciente: ${app.name}`}
                  className={`relative opacity-85 hover:opacity-100 transition-transform duration-150 ${hoverAnimClass} active:scale-95 cursor-pointer shrink-0`}
                >
                  <OsAppIcon app={app} variant="dock" dockSizeId={sizeId} />
                </button>
              ))}
            </>
          )}
        </div>
      </nav>

      {/* Menú contextual del Dock */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-52 p-1.5 os-surface-popover text-xs space-y-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.app ? (
            <>
              <div className="px-2.5 py-1 font-bold truncate border-b border-black/5 dark:border-white/10">
                {contextMenu.app.name}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.win) onFocusOrRestoreWindow(contextMenu.win.id);
                  else onOpenApp(contextMenu.app);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--os-accent)] hover:text-white text-left cursor-pointer"
              >
                {contextMenu.win?.minimized ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Restaurar ventana</span>
                  </>
                ) : (
                  <>
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir</span>
                  </>
                )}
              </button>

              {contextMenu.win && !contextMenu.win.minimized && (
                <button
                  type="button"
                  onClick={() => {
                    onMinimizeWindow(contextMenu.win.id);
                    setContextMenu(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-left cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Minimizar</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  togglePin(contextMenu.app.id);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-left cursor-pointer"
              >
                {pinnedIds.includes(contextMenu.app.id) ? (
                  <>
                    <PinOff className="w-3.5 h-3.5" />
                    <span>Desanclar del Dock</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-3.5 h-3.5" />
                    <span>Mantener en el Dock</span>
                  </>
                )}
              </button>

              {contextMenu.win && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseWindow(contextMenu.win.id);
                    setContextMenu(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-left cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cerrar ventana</span>
                </button>
              )}
            </>
          ) : (
            <>
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider opacity-55">
                Posición del Dock
              </div>
              {[
                { id: 'bottom', label: 'Inferior' },
                { id: 'left', label: 'Izquierda' },
                { id: 'right', label: 'Derecha' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onUpdateDockPrefs({ position: p.id });
                    setContextMenu(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-left cursor-pointer"
                >
                  <span>{p.label}</span>
                  {position === p.id && <span className="os-text-accent font-bold">✓</span>}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onUpdateDockPrefs({ autoHide: !autoHide });
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-left cursor-pointer"
              >
                <span>Ocultación automática</span>
                {autoHide && <span className="os-text-accent font-bold">✓</span>}
              </button>
              <div className="my-1 border-t border-black/5 dark:border-white/10" />
              <button
                type="button"
                onClick={() => {
                  onOpenSettings?.('dock');
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-left cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Ajustes del Dock...</span>
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
