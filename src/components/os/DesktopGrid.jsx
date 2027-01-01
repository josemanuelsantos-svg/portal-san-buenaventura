import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FolderPlus,
  Trash2,
  Star,
  ExternalLink,
  RotateCcw,
  SlidersHorizontal,
  LayoutGrid,
  ArrowUpDown,
  Eye,
  EyeOff,
  Pencil,
  Check,
  X,
  Plus,
  CheckCircle2,
} from 'lucide-react';
import OsAppIcon, { OsFolderIcon } from './OsAppIcon';
import { OS_ICON_SIZES } from '../../design/designTokens';
import { isPrivateInstitutionalResource } from '../../data/osAppsCatalog';

export default function DesktopGrid({
  items = [],
  appsById = {},
  iconSize = 'medium',
  showLabels = true,
  sortBy = 'manual',
  usageCounts = {},
  favorites = [],
  openWindowIds = [],
  isDarkSurface = false,
  isDemoMode = false,
  workspaceFilterIds = null,
  onOpenApp,
  onUpdateItems,
  onChangeDesktopPrefs,
  onRestoreDefaults,
  onToggleFavorite,
  onTogglePinDock,
  pinnedDockIds = [],
  onOpenLaunchpad,
  onOpenWidgetStudio,
  onOpenSettings,
}) {
  const [dragIndex, setDragIndex] = useState(null);
  const [dropTarget, setDropTarget] = useState(null); // { index, mode: 'reorder' | 'folder' }
  const [openFolderId, setOpenFolderId] = useState(null);
  const [editingFolderName, setEditingFolderName] = useState(false);
  const [folderNameDraft, setFolderNameDraft] = useState('');
  const [touchEditMode, setTouchEditMode] = useState(false);
  const [groupingSourceId, setGroupingSourceId] = useState(null);
  const [contextMenu, setContextMenu] = useState(null); // { x, y, kind: 'desktop' | 'app' | 'folder', item, index }
  const longPressTimerRef = useRef(null);

  const sizeCfg = OS_ICON_SIZES[iconSize] || OS_ICON_SIZES.medium;

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  // Filter & sort visible desktop items without losing underlying saved items
  const resolvedItems = useMemo(() => {
    const valid = items
      .map((entry, rawIndex) => {
        if (entry.type === 'folder') {
          const folderApps = (entry.appIds || [])
            .map((id) => appsById[id])
            .filter((a) => a && (!workspaceFilterIds || workspaceFilterIds.includes(a.id)));
          if (folderApps.length === 0) return null;
          return { ...entry, folderApps, rawIndex };
        }
        const app = appsById[entry.id];
        if (!app) return null;
        if (workspaceFilterIds && !workspaceFilterIds.includes(app.id)) return null;
        return { ...entry, app, rawIndex };
      })
      .filter(Boolean);

    if (sortBy === 'manual') return valid;

    const sorted = [...valid];
    if (sortBy === 'name') {
      sorted.sort((a, b) => {
        const na = a.type === 'folder' ? a.name : a.app.desktopLabel || a.app.name;
        const nb = b.type === 'folder' ? b.name : b.app.desktopLabel || b.app.name;
        return na.localeCompare(nb, 'es');
      });
    } else if (sortBy === 'category') {
      sorted.sort((a, b) => {
        const ca = a.type === 'folder' ? '0-folder' : a.app.domain || 'z';
        const cb = b.type === 'folder' ? '0-folder' : b.app.domain || 'z';
        return ca.localeCompare(cb, 'es');
      });
    } else if (sortBy === 'frequency') {
      sorted.sort((a, b) => {
        const fa =
          a.type === 'folder'
            ? a.folderApps.reduce((acc, x) => acc + (usageCounts[x.id] || 0), 0)
            : usageCounts[a.id] || 0;
        const fb =
          b.type === 'folder'
            ? b.folderApps.reduce((acc, x) => acc + (usageCounts[x.id] || 0), 0)
            : usageCounts[b.id] || 0;
        return fb - fa;
      });
    }
    return sorted;
  }, [items, appsById, sortBy, usageCounts, workspaceFilterIds]);

  const activeFolder = useMemo(
    () => resolvedItems.find((it) => it.type === 'folder' && it.id === openFolderId) || null,
    [resolvedItems, openFolderId]
  );

  // Move or merge items on drop
  const commitDrop = (fromRawIdx, toRawIdx, mode) => {
    if (fromRawIdx == null || toRawIdx == null || fromRawIdx === toRawIdx) return;
    const source = items[fromRawIdx];
    const target = items[toRawIdx];
    if (!source || !target) return;

    if (mode === 'folder' && source.type === 'app') {
      const next = [...items];
      if (target.type === 'folder') {
        const mergedIds = Array.from(new Set([...(target.appIds || []), source.id]));
        next[toRawIdx] = { ...target, appIds: mergedIds };
        next.splice(fromRawIdx, 1);
      } else if (target.type === 'app') {
        const newFolder = {
          type: 'folder',
          id: `folder-${Date.now()}`,
          name: 'Carpeta',
          appIds: [target.id, source.id],
        };
        next[toRawIdx] = newFolder;
        next.splice(fromRawIdx, 1);
      }
      onUpdateItems(next);
      if (sortBy !== 'manual') onChangeDesktopPrefs({ sortBy: 'manual' });
      return;
    }

    // Reorder in smart grid without overlaps
    const next = [...items];
    const [moved] = next.splice(fromRawIdx, 1);
    next.splice(toRawIdx, 0, moved);
    onUpdateItems(next);
    if (sortBy !== 'manual') onChangeDesktopPrefs({ sortBy: 'manual' });
  };

  const handleRemoveFromDesktop = (rawIdx) => {
    const next = items.filter((_, idx) => idx !== rawIdx);
    onUpdateItems(next);
  };

  const handleCreateFolderWith = (rawIdx) => {
    const entry = items[rawIdx];
    if (!entry || entry.type !== 'app') return;
    setGroupingSourceId(entry.id);
  };

  const completeGroupingIntoFolder = (targetRawIdx) => {
    if (!groupingSourceId) return;
    const sourceRawIdx = items.findIndex((x) => x.type === 'app' && x.id === groupingSourceId);
    if (sourceRawIdx !== -1 && sourceRawIdx !== targetRawIdx) {
      commitDrop(sourceRawIdx, targetRawIdx, 'folder');
    }
    setGroupingSourceId(null);
  };

  const handleRenameFolder = (folderId, newName) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onUpdateItems(
      items.map((it) => (it.type === 'folder' && it.id === folderId ? { ...it, name: trimmed } : it))
    );
    setEditingFolderName(false);
  };

  const handleExtractFromFolder = (folderId, appId) => {
    const next = [];
    for (const it of items) {
      if (it.type === 'folder' && it.id === folderId) {
        const remaining = (it.appIds || []).filter((id) => id !== appId);
        if (remaining.length > 1) {
          next.push({ ...it, appIds: remaining });
        } else if (remaining.length === 1) {
          next.push({ type: 'app', id: remaining[0] });
          setOpenFolderId(null);
        } else {
          setOpenFolderId(null);
        }
        next.push({ type: 'app', id: appId });
      } else {
        next.push(it);
      }
    }
    onUpdateItems(next);
  };

  const handleDissolveFolder = (folderId) => {
    const next = [];
    for (const it of items) {
      if (it.type === 'folder' && it.id === folderId) {
        for (const id of it.appIds || []) {
          next.push({ type: 'app', id });
        }
      } else {
        next.push(it);
      }
    }
    setOpenFolderId(null);
    onUpdateItems(next);
  };

  const openContextMenuAt = (e, kind, item = null, rawIndex = null) => {
    e.preventDefault();
    e.stopPropagation();
    const x = Math.min(e.clientX || 120, window.innerWidth - 235);
    const y = Math.min(e.clientY || 120, window.innerHeight - 290);
    setContextMenu({ x, y, kind, item, rawIndex });
  };

  const startTouchLongPress = (e, kind, item, rawIndex) => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    const touch = e.touches?.[0];
    const clientX = touch?.clientX || 120;
    const clientY = touch?.clientY || 120;
    longPressTimerRef.current = setTimeout(() => {
      setTouchEditMode(true);
      setContextMenu({
        x: Math.min(clientX, window.innerWidth - 235),
        y: Math.min(clientY, window.innerHeight - 290),
        kind,
        item,
        rawIndex,
      });
    }, 520);
  };

  const cancelTouchLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <div
      className="flex-1 min-w-0 w-full min-h-[70vh] flex flex-col gap-3"
      onContextMenu={(e) => openContextMenuAt(e, 'desktop')}
    >
      {/* Barra auxiliar discreta cuando está activo el modo edición táctil o agrupación */}
      {(touchEditMode || groupingSourceId) && (
        <div className="os-surface-widget px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 os-text-accent shrink-0" />
            <span>
              {groupingSourceId
                ? 'Toca otra aplicación o carpeta para agruparlas juntas'
                : 'Modo edición del escritorio activo · Arrastra iconos o usa los controles'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {!groupingSourceId && (
              <>
                <button
                  type="button"
                  onClick={onOpenLaunchpad}
                  className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 font-semibold cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir app</span>
                </button>
                <button
                  type="button"
                  onClick={onRestoreDefaults}
                  className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 font-medium cursor-pointer"
                >
                  Restaurar
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setTouchEditMode(false);
                setGroupingSourceId(null);
              }}
              className="px-3 py-1 rounded-lg os-btn-accent font-semibold cursor-pointer"
            >
              Listo
            </button>
          </div>
        </div>
      )}

      {/* Cuadrícula inteligente adaptable sin superposiciones */}
      <section
        aria-label="Aplicaciones del Escritorio"
        className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-x-2 sm:gap-x-4 gap-y-5 pt-1 place-items-start"
      >
        {resolvedItems.map((entry) => {
          const rawIdx = entry.rawIndex;
          const isFolder = entry.type === 'folder';
          const app = entry.app;
          const label = isFolder ? entry.name : app.desktopLabel || app.name;
          const isOpen = isFolder
            ? entry.folderApps.some((a) => openWindowIds.includes(a.id))
            : openWindowIds.includes(app.id);
          const isLockedInDemo = !isFolder && isDemoMode && isPrivateInstitutionalResource(app);
          const isDropReorder = dropTarget?.index === rawIdx && dropTarget?.mode === 'reorder';
          const isDropFolder = dropTarget?.index === rawIdx && dropTarget?.mode === 'folder';

          return (
            <div
              key={isFolder ? entry.id : `app-${app.id}`}
              draggable
              onDragStart={(e) => {
                setDragIndex(rawIdx);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(rawIdx));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragIndex === null || dragIndex === rawIdx) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = (e.clientX - rect.left) / rect.width;
                const relY = (e.clientY - rect.top) / rect.height;
                const inCenter = relX > 0.25 && relX < 0.75 && relY > 0.2 && relY < 0.75;
                const sourceItem = items[dragIndex];
                const mode = inCenter && sourceItem?.type === 'app' ? 'folder' : 'reorder';
                setDropTarget({ index: rawIdx, mode });
              }}
              onDragLeave={() => {
                if (dropTarget?.index === rawIdx) setDropTarget(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragIndex ?? Number(e.dataTransfer.getData('text/plain'));
                commitDrop(from, rawIdx, dropTarget?.mode || 'reorder');
                setDragIndex(null);
                setDropTarget(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDropTarget(null);
              }}
              onContextMenu={(e) =>
                openContextMenuAt(e, isFolder ? 'folder' : 'app', entry, rawIdx)
              }
              onTouchStart={(e) =>
                startTouchLongPress(e, isFolder ? 'folder' : 'app', entry, rawIdx)
              }
              onTouchEnd={cancelTouchLongPress}
              onTouchMove={cancelTouchLongPress}
              className={`relative group flex flex-col items-center gap-1.5 ${sizeCfg.cellWidth} rounded-2xl py-1.5 px-1 transition-all ${
                isDropFolder
                  ? 'ring-2 ring-[var(--os-accent)] bg-[var(--os-accent-soft)] scale-105'
                  : isDropReorder
                    ? 'bg-black/10 dark:bg-white/15 scale-[0.98]'
                    : ''
              }`}
            >
              {touchEditMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isFolder) handleDissolveFolder(entry.id);
                    else handleRemoveFromDesktop(rawIdx);
                  }}
                  aria-label={`Quitar ${label} del escritorio`}
                  className="absolute -top-1 left-2 z-10 w-5 h-5 rounded-full bg-slate-900/85 text-white flex items-center justify-center text-[11px] shadow cursor-pointer hover:bg-rose-600"
                >
                  ✕
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (groupingSourceId) {
                    completeGroupingIntoFolder(rawIdx);
                    return;
                  }
                  if (isFolder) {
                    setOpenFolderId(entry.id);
                    setFolderNameDraft(entry.name);
                    setEditingFolderName(false);
                  } else {
                    onOpenApp(app);
                  }
                }}
                title={isFolder ? `${entry.name} (${entry.folderApps.length} apps)` : app.description}
                className="flex flex-col items-center gap-1.5 w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--os-accent)] rounded-xl"
              >
                <div className="relative transition-transform duration-150 ease-out group-hover:scale-105 group-active:scale-95">
                  {isFolder ? (
                    <OsFolderIcon apps={entry.folderApps} iconSizeId={iconSize} />
                  ) : (
                    <OsAppIcon
                      app={app}
                      variant="desktop"
                      iconSizeId={iconSize}
                      locked={isLockedInDemo}
                    />
                  )}
                  {isOpen && (
                    <span
                      className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ring-2 ring-white"
                      style={{ backgroundColor: 'var(--os-accent)' }}
                    />
                  )}
                </div>

                {showLabels && (
                  <span
                    className={`${sizeCfg.labelClass} font-medium leading-tight text-center tracking-[-0.01em] line-clamp-1 max-w-full px-1.5 py-0.5 rounded-md ${
                      isDarkSurface
                        ? 'text-slate-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]'
                        : 'text-slate-800'
                    }`}
                  >
                    {label}
                  </span>
                )}
              </button>
            </div>
          );
        })}

        {/* Botón sutil para añadir accesos cuando el escritorio está vacío */}
        {resolvedItems.length === 0 && (
          <button
            type="button"
            onClick={onOpenLaunchpad}
            className="os-surface-widget p-4 flex flex-col items-center gap-2 text-xs font-medium cursor-pointer hover:opacity-90"
          >
            <Plus className="w-5 h-5 os-text-accent" />
            <span>Añadir aplicaciones</span>
          </button>
        )}
      </section>

      {/* Popover de carpeta abierta */}
      {activeFolder && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpenFolderId(null)}
        >
          <div
            className="os-surface-popover w-full max-w-md p-5 space-y-4 os-window-animate"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              {editingFolderName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRenameFolder(activeFolder.id, folderNameDraft);
                  }}
                  className="flex items-center gap-1.5 flex-1"
                >
                  <input
                    type="text"
                    autoFocus
                    value={folderNameDraft}
                    onChange={(e) => setFolderNameDraft(e.target.value)}
                    className="flex-1 text-sm font-bold px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
                  />
                  <button
                    type="submit"
                    className="p-1.5 rounded-lg os-btn-accent cursor-pointer"
                    title="Guardar nombre"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold tracking-tight">{activeFolder.name}</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setFolderNameDraft(activeFolder.name);
                      setEditingFolderName(true);
                    }}
                    className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 opacity-60 hover:opacity-100 cursor-pointer"
                    title="Renombrar carpeta"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleDissolveFolder(activeFolder.id)}
                  className="text-[11px] font-medium px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 opacity-75 hover:opacity-100 cursor-pointer"
                  title="Desagrupar aplicaciones en el escritorio"
                >
                  Desagrupar
                </button>
                <button
                  type="button"
                  onClick={() => setOpenFolderId(null)}
                  className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 pt-1">
              {activeFolder.folderApps.map((fApp) => (
                <div key={fApp.id} className="relative group flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenFolderId(null);
                      onOpenApp(fApp);
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <OsAppIcon
                      app={fApp}
                      variant="desktop"
                      iconSizeId="small"
                      locked={isDemoMode && isPrivateInstitutionalResource(fApp)}
                    />
                    <span className="text-[11.5px] font-medium text-center line-clamp-1">
                      {fApp.desktopLabel || fApp.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExtractFromFolder(activeFolder.id, fApp.id)}
                    title="Sacar al escritorio"
                    className="opacity-0 group-hover:opacity-100 absolute -top-1 right-1 px-1.5 py-0.5 rounded-md bg-slate-900/85 text-white text-[9.5px] cursor-pointer"
                  >
                    Sacar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Menú contextual (clic derecho o pulsación larga táctil) */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-[85] w-56 p-1.5 os-surface-popover text-xs space-y-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.kind === 'app' && contextMenu.item?.app && (
            <>
              <button
                type="button"
                onClick={() => {
                  onOpenApp(contextMenu.item.app);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--os-accent)] hover:text-white transition text-left font-medium cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir {contextMenu.item.app.desktopLabel || contextMenu.item.app.name}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleFavorite?.(contextMenu.item.app.id);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <Star className="w-3.5 h-3.5" />
                <span>
                  {favorites.includes(contextMenu.item.app.id)
                    ? 'Quitar de Favoritas'
                    : 'Añadir a Favoritas'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTogglePinDock?.(contextMenu.item.app.id);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>
                  {pinnedDockIds.includes(contextMenu.item.app.id)
                    ? 'Desanclar del Dock'
                    : 'Mantener en el Dock'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleCreateFolderWith(contextMenu.rawIndex);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Agrupar en carpeta con...</span>
              </button>
              <div className="my-1 border-t border-black/5 dark:border-white/10" />
              <button
                type="button"
                onClick={() => {
                  handleRemoveFromDesktop(contextMenu.rawIndex);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 transition text-left cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Quitar acceso del escritorio</span>
              </button>
            </>
          )}

          {contextMenu.kind === 'folder' && contextMenu.item && (
            <>
              <button
                type="button"
                onClick={() => {
                  setOpenFolderId(contextMenu.item.id);
                  setFolderNameDraft(contextMenu.item.name);
                  setEditingFolderName(true);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Renombrar carpeta</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDissolveFolder(contextMenu.item.id);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 transition text-left cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Desagrupar aplicaciones</span>
              </button>
            </>
          )}

          {contextMenu.kind === 'desktop' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onOpenLaunchpad?.();
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Añadir aplicación desde Launchpad</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenWidgetStudio?.();
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Editar Widgets (Widget Studio)</span>
              </button>

              <div className="my-1 border-t border-black/5 dark:border-white/10" />
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider opacity-50 flex items-center gap-1">
                <ArrowUpDown className="w-3 h-3" />
                <span>Ordenar iconos por</span>
              </div>
              {[
                { id: 'manual', label: 'Posición libre' },
                { id: 'name', label: 'Nombre (A–Z)' },
                { id: 'category', label: 'Categoría' },
                { id: 'frequency', label: 'Frecuencia de uso' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChangeDesktopPrefs({ sortBy: opt.id });
                    setContextMenu(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
                >
                  <span>{opt.label}</span>
                  {sortBy === opt.id && <span className="os-text-accent font-bold">✓</span>}
                </button>
              ))}

              <div className="my-1 border-t border-black/5 dark:border-white/10" />
              <div className="px-2.5 py-1 flex items-center justify-between gap-1">
                <span className="text-[10.5px] opacity-70">Tamaño</span>
                <div className="flex items-center gap-1">
                  {[
                    { id: 'small', label: 'S' },
                    { id: 'medium', label: 'M' },
                    { id: 'large', label: 'L' },
                  ].map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => onChangeDesktopPrefs({ iconSize: sz.id })}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold cursor-pointer ${
                        iconSize === sz.id ? 'os-btn-accent' : 'bg-black/5 dark:bg-white/10'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onChangeDesktopPrefs({ showLabels: !showLabels });
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                {showLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showLabels ? 'Ocultar nombres' : 'Mostrar nombres'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTouchEditMode((v) => !v);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{touchEditMode ? 'Salir de modo edición' : 'Modo edición táctil'}</span>
              </button>

              <div className="my-1 border-t border-black/5 dark:border-white/10" />
              <button
                type="button"
                onClick={() => {
                  onRestoreDefaults?.();
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar escritorio inicial</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenSettings?.();
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Configuración del Sistema...</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
