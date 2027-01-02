import React, { useState, useEffect, useRef } from 'react';
import {
  KeyRound,
  RefreshCw,
  ExternalLink,
  Maximize2,
  Minimize2,
  Columns2,
  PanelLeft,
  PanelRight,
  Layers,
  X,
  Zap,
  Lock,
} from 'lucide-react';
import { getIframeAllowPolicy } from '../../data/osAppsCatalog';
import OsAppIcon from './OsAppIcon';

export default function WindowManager({
  windows = [],
  focusedWindowId = null,
  overviewOpen = false,
  dockPosition = 'bottom',
  osUser = null,
  driveDocsApps = [],
  onFocusWindow,
  onCloseWindow,
  onCloseAllWindows,
  onMinimizeWindow,
  onToggleMaximize,
  onSnapWindow,
  onPairSplitView,
  onUpdateWindowBounds,
  onReloadWindow,
  onWakeWindow,
  onCloseOverview,
  onRadarSlotRef,
  onAulaSlotRef,
  renderSystemWindowContent,
}) {
  const [interaction, setInteraction] = useState(null); // { winId, mode: 'move' | 'resize-se' | 'resize-e' | 'resize-s', startX, startY, origBounds }
  const [snapPreview, setSnapPreview] = useState(null); // 'left' | 'right' | 'maximized' | null
  const [splitPickerWinId, setSplitPickerWinId] = useState(null);
  const snapPreviewRef = useRef(null);

  // Global pointer listeners during move/resize
  useEffect(() => {
    if (!interaction) return;

    const onPointerMove = (e) => {
      const dx = e.clientX - interaction.startX;
      const dy = e.clientY - interaction.startY;
      const b = interaction.origBounds;

      if (interaction.mode === 'move') {
        const vw = window.innerWidth;
        if (e.clientX <= 24) {
          snapPreviewRef.current = 'left';
          setSnapPreview('left');
        } else if (e.clientX >= vw - 24) {
          snapPreviewRef.current = 'right';
          setSnapPreview('right');
        } else if (e.clientY <= 38) {
          snapPreviewRef.current = 'maximized';
          setSnapPreview('maximized');
        } else {
          snapPreviewRef.current = null;
          setSnapPreview(null);
        }

        const nextX = Math.max(0, Math.min(vw - 180, b.x + dx));
        const nextY = Math.max(34, Math.min(window.innerHeight - 90, b.y + dy));
        onUpdateWindowBounds(interaction.winId, {
          ...b,
          x: nextX,
          y: nextY,
        });
      } else if (interaction.mode === 'resize-se') {
        onUpdateWindowBounds(interaction.winId, {
          ...b,
          w: Math.max(380, Math.min(window.innerWidth - b.x - 8, b.w + dx)),
          h: Math.max(280, Math.min(window.innerHeight - b.y - 16, b.h + dy)),
        });
      } else if (interaction.mode === 'resize-e') {
        onUpdateWindowBounds(interaction.winId, {
          ...b,
          w: Math.max(380, Math.min(window.innerWidth - b.x - 8, b.w + dx)),
        });
      } else if (interaction.mode === 'resize-s') {
        onUpdateWindowBounds(interaction.winId, {
          ...b,
          h: Math.max(280, Math.min(window.innerHeight - b.y - 16, b.h + dy)),
        });
      }
    };

    const onPointerUp = () => {
      if (interaction.mode === 'move' && snapPreviewRef.current) {
        if (snapPreviewRef.current === 'maximized') {
          onToggleMaximize(interaction.winId, true);
        } else {
          onSnapWindow(interaction.winId, snapPreviewRef.current);
        }
      }
      snapPreviewRef.current = null;
      setSnapPreview(null);
      setInteraction(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [interaction, onUpdateWindowBounds, onSnapWindow, onToggleMaximize]);

  // Compute bounded zIndex (20..44) from relative window focus order so windows never cover Dock (60) or Exposé/Modals (90)
  const zRankById = React.useMemo(() => {
    const ordered = [...windows].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    const map = {};
    ordered.forEach((w, idx) => {
      map[w.id] = 20 + Math.min(idx, 24);
    });
    return map;
  }, [windows]);

  // Compute CSS positioning for maximized, left-snap, right-snap, or free floating bounds
  const getWindowPlacement = (win) => {
    const bottomInset = dockPosition === 'bottom' ? 76 : 12;
    const leftInset = dockPosition === 'left' ? 74 : 8;
    const rightInset = dockPosition === 'right' ? 74 : 8;
    const topInset = 36;
    const zVal = zRankById[win.id] || 25;

    if (win.maximized) {
      return {
        style: {
          top: topInset,
          left: leftInset,
          right: rightInset,
          bottom: bottomInset,
          zIndex: zVal,
        },
        isSnappedOrMax: true,
      };
    }

    if (win.snap === 'left') {
      return {
        style: {
          top: topInset,
          left: leftInset,
          width: `calc(50vw - ${leftInset + 6}px)`,
          bottom: bottomInset,
          zIndex: zVal,
        },
        isSnappedOrMax: true,
      };
    }

    if (win.snap === 'right') {
      return {
        style: {
          top: topInset,
          right: rightInset,
          width: `calc(50vw - ${rightInset + 6}px)`,
          bottom: bottomInset,
          zIndex: zVal,
        },
        isSnappedOrMax: true,
      };
    }

    const b = win.bounds || { x: 110, y: 56, w: 1020, h: 680 };
    return {
      style: {
        top: b.y,
        left: b.x,
        width: b.w,
        height: b.h,
        zIndex: zVal,
      },
      isSnappedOrMax: false,
    };
  };

  const startMove = (e, win) => {
    if (e.button !== 0) return;
    if (e.target.closest('button')) return;
    e.preventDefault();
    onFocusWindow(win.id);

    let origBounds = win.bounds || { x: 110, y: 56, w: 980, h: 660 };
    if (win.maximized || win.snap) {
      // Unsnap smoothly centered around pointer
      const restoredW = Math.min(980, window.innerWidth - 40);
      const restoredH = Math.min(660, window.innerHeight - 120);
      origBounds = {
        x: Math.max(12, Math.min(window.innerWidth - restoredW - 12, e.clientX - restoredW / 2)),
        y: Math.max(36, e.clientY - 18),
        w: restoredW,
        h: restoredH,
      };
      onSnapWindow(win.id, null);
      onToggleMaximize(win.id, false);
      onUpdateWindowBounds(win.id, origBounds);
    }

    setInteraction({
      winId: win.id,
      mode: 'move',
      startX: e.clientX,
      startY: e.clientY,
      origBounds,
    });
  };

  const startResize = (e, win, mode) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    onFocusWindow(win.id);
    const origBounds = win.bounds || { x: 110, y: 56, w: 980, h: 660 };
    setInteraction({
      winId: win.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origBounds,
    });
  };

  return (
    <>
      {/* Guía visual de ajuste a bordes (Edge Snap Preview) */}
      {snapPreview && (
        <div
          className={`fixed z-[38] rounded-2xl border-2 border-[var(--os-accent)] bg-[var(--os-accent-soft)] backdrop-blur-xs pointer-events-none transition-all duration-150 ${
            snapPreview === 'left'
              ? 'top-9 left-2 bottom-20 w-[calc(50vw-12px)]'
              : snapPreview === 'right'
                ? 'top-9 right-2 bottom-20 w-[calc(50vw-12px)]'
                : 'top-9 inset-x-2 bottom-20'
          }`}
        />
      )}

      {/* Todas las ventanas abiertas permanecen montadas en el DOM para no perder formularios ni estado en iframes */}
      {windows.map((win) => {
        const isFocused = focusedWindowId === win.id && !win.minimized;
        const { style, isSnappedOrMax } = getWindowPlacement(win);
        const otherWindows = windows.filter((o) => o.id !== win.id);

        return (
          <div
            key={win.id}
            style={style}
            onPointerDown={() => {
              if (!isFocused) onFocusWindow(win.id);
            }}
            className={`fixed flex flex-col ${
              interaction?.winId === win.id ? '' : 'transition-[opacity,transform] duration-150'
            } ${
              win.minimized
                ? 'invisible pointer-events-none opacity-0 scale-95'
                : 'visible opacity-100 scale-100 os-window-animate'
            }`}
          >
            <div
              className={`w-full h-full rounded-2xl overflow-hidden flex flex-col os-surface-window ${
                isFocused
                  ? 'ring-1 ring-[var(--os-accent-ring)]'
                  : 'opacity-[0.97]'
              }`}
            >
              {/* Barra de título arrastrable estilo macOS/ChromeOS */}
              <div
                onPointerDown={(e) => startMove(e, win)}
                onDoubleClick={() => onToggleMaximize(win.id)}
                className="h-10 px-3.5 flex items-center justify-between gap-3 border-b border-black/[0.07] dark:border-white/10 bg-slate-100/90 dark:bg-slate-900/90 backdrop-blur-xl shrink-0 cursor-grab active:cursor-grabbing select-none"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseWindow(win.id);
                      }}
                      className="w-3 h-3 rounded-full bg-[#FF5F57] border border-black/10 hover:brightness-90 cursor-pointer"
                      title="Cerrar ventana"
                      aria-label={`Cerrar ${win.app.name}`}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMinimizeWindow(win.id);
                      }}
                      className="w-3 h-3 rounded-full bg-[#FEBC2E] border border-black/10 hover:brightness-90 cursor-pointer"
                      title="Minimizar sin cerrar sesión"
                      aria-label={`Minimizar ${win.app.name}`}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleMaximize(win.id);
                      }}
                      className="w-3 h-3 rounded-full bg-[#28C840] border border-black/10 hover:brightness-90 cursor-pointer"
                      title={win.maximized ? 'Restaurar tamaño' : 'Maximizar'}
                      aria-label={`Maximizar ${win.app.name}`}
                    />
                  </div>

                  <OsAppIcon app={win.app} variant="mini" />
                  <span className="text-[12.5px] font-semibold truncate">{win.app.name}</span>

                  {win.ssoMode === 'sso' && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                      <KeyRound className="w-2.5 h-2.5" />
                      <span>SSO</span>
                    </span>
                  )}
                </div>

                {/* Controles de multitarea: Snap Izq / Der, Split View, Recargar, Abrir fuera */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSnapWindow(win.id, win.snap === 'left' ? null : 'left')}
                    className={`hidden md:inline-flex p-1.5 rounded-lg transition cursor-pointer ${
                      win.snap === 'left'
                        ? 'os-bg-accent-soft'
                        : 'hover:bg-black/5 dark:hover:bg-white/10 opacity-70 hover:opacity-100'
                    }`}
                    title="Ajustar a la mitad izquierda"
                  >
                    <PanelLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSnapWindow(win.id, win.snap === 'right' ? null : 'right')}
                    className={`hidden md:inline-flex p-1.5 rounded-lg transition cursor-pointer ${
                      win.snap === 'right'
                        ? 'os-bg-accent-soft'
                        : 'hover:bg-black/5 dark:hover:bg-white/10 opacity-70 hover:opacity-100'
                    }`}
                    title="Ajustar a la mitad derecha"
                  >
                    <PanelRight className="w-3.5 h-3.5" />
                  </button>

                  {otherWindows.length > 0 && (
                    <div className="relative hidden md:block">
                      <button
                        type="button"
                        onClick={() =>
                          setSplitPickerWinId((cur) => (cur === win.id ? null : win.id))
                        }
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 opacity-70 hover:opacity-100 cursor-pointer"
                        title="Dividir pantalla con otra ventana abierta"
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                      </button>

                      {splitPickerWinId === win.id && (
                        <div className="absolute right-0 mt-1.5 w-52 p-1.5 os-surface-popover z-50 text-xs space-y-1">
                          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider opacity-55">
                            Dividir pantalla con:
                          </div>
                          {otherWindows.map((other) => (
                            <button
                              key={other.id}
                              type="button"
                              onClick={() => {
                                onPairSplitView(win.id, other.id);
                                setSplitPickerWinId(null);
                              }}
                              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--os-accent)] hover:text-white text-left cursor-pointer"
                            >
                              <OsAppIcon app={other.app} variant="mini" />
                              <span className="truncate font-medium">{other.app.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {win.type === 'url' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onReloadWindow(win.id)}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        title="Recargar aplicación"
                      >
                        <RefreshCw className="w-3.5 h-3.5 opacity-70" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          window.open(win.url, '_blank', 'noopener,noreferrer')
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        title="Abrir en pestaña externa"
                      >
                        <span className="hidden sm:inline">Abrir fuera</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleMaximize(win.id)}
                    className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    title={win.maximized ? 'Restaurar' : 'Maximizar'}
                  >
                    {win.maximized ? (
                      <Minimize2 className="w-3.5 h-3.5 opacity-70" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5 opacity-70" />
                    )}
                  </button>
                </div>
              </div>

              {/* Cuerpo de la ventana con escudo de puntero durante arrastre o foco inactivo */}
              <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-white dark:bg-slate-950">
                {(Boolean(interaction) || (!isFocused && win.type === 'url')) && (
                  <div
                    onPointerDown={() => onFocusWindow(win.id)}
                    className="absolute inset-0 z-20 bg-transparent"
                  />
                )}

                {win.type === 'url' &&
                  (win.hibernated ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-slate-50 dark:bg-slate-900">
                      <OsAppIcon app={win.app} variant="desktop" iconSizeId="medium" />
                      <div>
                        <h3 className="text-sm font-bold">{win.app.name} en reposo</h3>
                        <p className="text-xs opacity-65 max-w-sm mt-1">
                          Ventana pausada automáticamente en segundo plano para optimizar la memoria de tu equipo.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onWakeWindow(win.id)}
                        className="px-4 py-2 rounded-xl os-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Reactivar ventana</span>
                      </button>
                    </div>
                  ) : (
                    <iframe
                      key={`${win.id}-${win.reloadKey}`}
                      src={win.url}
                      title={win.app.name}
                      className="w-full h-full flex-1 border-0 bg-white"
                      allow={getIframeAllowPolicy(win.app)}
                    />
                  ))}

                {win.type === 'radar' && (
                  <div
                    ref={onRadarSlotRef}
                    className="flex-1 min-h-0 flex flex-col overflow-hidden"
                  />
                )}

                {win.type === 'aula' && (
                  <div
                    ref={onAulaSlotRef}
                    className="flex-1 min-h-0 flex flex-col overflow-hidden"
                  />
                )}

                {win.type === 'folders' && (
                  <div className="flex-1 overflow-y-auto p-6 bg-slate-50/70 dark:bg-slate-900">
                    {osUser ? (
                      <>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                          Carpetas oficiales de Google Drive y portales internos de Educación Infantil y Primaria:
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                          {driveDocsApps.map((doc) => (
                            <a
                              key={doc.id}
                              href={doc.url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 hover:border-[var(--os-accent)] hover:shadow-md transition flex flex-col items-start gap-2.5"
                            >
                              <OsAppIcon app={doc} variant="small" />
                              <div>
                                <div className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                                  {doc.name}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                                  {doc.description}
                                </div>
                              </div>
                            </a>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-12 space-y-3">
                        <Lock className="w-8 h-8 opacity-45" />
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Documentación institucional protegida
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          En Modo Demo no se exponen enlaces a carpetas internas de Google Drive. Inicia sesión con tu cuenta @sanbuenaventura.org para acceder.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Ventanas nativas del sistema: settings, widgets, about, ai-bridge */}
                {['settings', 'widgets', 'about', 'ai-bridge'].includes(win.type) &&
                  renderSystemWindowContent?.(win)}
              </div>

              {/* Asas de redimensionado libre cuando la ventana es flotante */}
              {!isSnappedOrMax && (
                <>
                  <div
                    onPointerDown={(e) => startResize(e, win, 'resize-e')}
                    className="absolute top-10 right-0 bottom-3 w-1.5 cursor-ew-resize z-30"
                  />
                  <div
                    onPointerDown={(e) => startResize(e, win, 'resize-s')}
                    className="absolute left-3 right-3 bottom-0 h-1.5 cursor-ns-resize z-30"
                  />
                  <div
                    onPointerDown={(e) => startResize(e, win, 'resize-se')}
                    className="absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize z-30"
                    title="Redimensionar ventana"
                  />
                </>
              )}
            </div>
          </div>
        );
      })}

      {/* Vista General de Ventanas Abiertas (Mission Control / Exposé) */}
      {overviewOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-2xl p-6 sm:p-10 flex flex-col justify-between overflow-y-auto"
          onClick={onCloseOverview}
        >
          <div
            className="max-w-5xl w-full mx-auto space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 text-white">
              <div className="flex items-center gap-2.5">
                <Layers className="w-5 h-5" />
                <div>
                  <h2 className="text-base font-bold">Vista General de Ventanas</h2>
                  <p className="text-xs text-white/65">
                    {windows.length} {windows.length === 1 ? 'aplicación abierta' : 'aplicaciones abiertas'} · Pulsa sobre cualquiera para pasar al frente
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {windows.length > 0 && (
                  <button
                    type="button"
                    onClick={onCloseAllWindows}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-semibold text-white transition cursor-pointer"
                  >
                    Cerrar todas
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCloseOverview}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {windows.length === 0 ? (
              <div className="py-20 text-center text-white/70 text-sm">
                No hay ninguna ventana abierta en este momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {windows.map((win) => (
                  <div
                    key={`ov-${win.id}`}
                    className="p-4 rounded-2xl bg-white/92 dark:bg-slate-900/92 text-slate-900 dark:text-white border border-white/30 shadow-xl flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onFocusWindow(win.id);
                          onCloseOverview();
                        }}
                        className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <OsAppIcon app={win.app} variant="dock" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{win.app.name}</div>
                          <div className="text-[11px] opacity-65 mt-0.5">
                            {win.hibernated
                              ? 'En reposo (memoria optimizada)'
                              : win.minimized
                                ? 'Minimizada en el Dock'
                                : win.snap
                                  ? `Pantalla dividida (${win.snap === 'left' ? 'Izquierda' : 'Derecha'})`
                                  : 'Ventana activa'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCloseWindow(win.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                        title="Cerrar ventana"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/10 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          onFocusWindow(win.id);
                          onCloseOverview();
                        }}
                        className="px-3 py-1 rounded-lg os-btn-accent font-semibold cursor-pointer"
                      >
                        Traer al frente
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSnapWindow(win.id, 'left');
                            onCloseOverview();
                          }}
                          className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 cursor-pointer"
                          title="Ajustar a la izquierda"
                        >
                          ◀ 50%
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSnapWindow(win.id, 'right');
                            onCloseOverview();
                          }}
                          className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 cursor-pointer"
                          title="Ajustar a la derecha"
                        >
                          50% ▶
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
