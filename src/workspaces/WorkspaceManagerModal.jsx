import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { PRESET_WORKSPACES } from './workspacesConfig';
import { WIDGET_REGISTRY } from '../widgets/widgetRegistry';
import OsAppIcon from '../components/os/OsAppIcon';

export default function WorkspaceManagerModal({
  open,
  prefs,
  availableApps = [],
  updatePreferences,
  onClose,
}) {
  const customList = prefs.workspaces?.customWorkspaces || [];
  const activeId = prefs.workspaces?.activeWorkspaceId || 'general';

  const [editingWs, setEditingWs] = useState(null); // null | { id, name, description, desktopAppIds, widgetIds, muteNotifications }

  if (!open) return null;

  const startCreate = () => {
    setEditingWs({
      id: `custom-ws-${Date.now()}`,
      name: '',
      shortName: '',
      description: '',
      desktopAppIds: ['sanbuenactas', 'orientacion', 'comedor', 'sys-radar'],
      widgetIds: ['calendar-month', 'weekly-activities'],
      muteNotifications: false,
      isCustom: true,
    });
  };

  const startEdit = (ws) => {
    setEditingWs({
      ...ws,
      desktopAppIds: Array.isArray(ws.desktopAppIds) ? [...ws.desktopAppIds] : [],
      widgetIds: Array.isArray(ws.widgetIds) ? [...ws.widgetIds] : [],
    });
  };

  const saveWorkspace = (e) => {
    e.preventDefault();
    if (!editingWs?.name.trim()) return;
    const formatted = {
      ...editingWs,
      name: editingWs.name.trim(),
      shortName: editingWs.name.trim().slice(0, 14),
      description: editingWs.description.trim() || 'Espacio de trabajo personalizado',
      isCustom: true,
    };
    const exists = customList.some((w) => w.id === formatted.id);
    const nextCustom = exists
      ? customList.map((w) => (w.id === formatted.id ? formatted : w))
      : [...customList, formatted];

    updatePreferences({
      workspaces: {
        activeWorkspaceId: formatted.id,
        customWorkspaces: nextCustom,
      },
    });
    setEditingWs(null);
  };

  const deleteWorkspace = (id) => {
    const nextCustom = customList.filter((w) => w.id !== id);
    updatePreferences({
      workspaces: {
        activeWorkspaceId: activeId === id ? 'general' : activeId,
        customWorkspaces: nextCustom,
      },
    });
  };

  const toggleItemInArray = (arr, item) =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] os-surface-popover flex flex-col overflow-hidden os-window-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-black/[0.07] dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold">Espacios y Modos de Trabajo</h2>
            <p className="text-[11px] opacity-65">
              Adapta el escritorio y los widgets a cada momento de tu jornada escolar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!editingWs ? (
            <>
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-55">
                  Modos integrados
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PRESET_WORKSPACES.map((ws) => {
                    const selected = activeId === ws.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() =>
                          updatePreferences({
                            workspaces: { ...prefs.workspaces, activeWorkspaceId: ws.id },
                          })
                        }
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                            : 'border-black/10 dark:border-white/10 hover:bg-black/[0.02]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold">{ws.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 os-text-accent" />}
                        </div>
                        <p className="text-[11px] opacity-70 mt-1 leading-snug">
                          {ws.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-55">
                    Mis espacios personalizados ({customList.length})
                  </span>
                  <button
                    type="button"
                    onClick={startCreate}
                    className="px-3 py-1.5 rounded-xl os-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nuevo espacio</span>
                  </button>
                </div>

                {customList.length === 0 ? (
                  <p className="text-xs opacity-60 py-3">
                    Crea un espacio propio con las aplicaciones y widgets exactos que necesites (por ejemplo: «Coordinación», «Evaluación» o «Guardia»).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {customList.map((ws) => {
                      const selected = activeId === ws.id;
                      return (
                        <div
                          key={ws.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                            selected
                              ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                              : 'border-black/10 dark:border-white/10'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updatePreferences({
                                workspaces: { ...prefs.workspaces, activeWorkspaceId: ws.id },
                              })
                            }
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="text-xs font-bold truncate">{ws.name}</div>
                            <div className="text-[11px] opacity-65 truncate">{ws.description}</div>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEdit(ws)}
                              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                              title="Editar espacio"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteWorkspace(ws.id)}
                              className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 cursor-pointer"
                              title="Eliminar espacio"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={saveWorkspace} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Nombre del espacio *</label>
                  <input
                    type="text"
                    required
                    value={editingWs.name}
                    onChange={(e) => setEditingWs({ ...editingWs, name: e.target.value })}
                    placeholder="Ej. Junta de Evaluación"
                    className="w-full px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Descripción breve</label>
                  <input
                    type="text"
                    value={editingWs.description}
                    onChange={(e) => setEditingWs({ ...editingWs, description: e.target.value })}
                    placeholder="Apps y widgets para este momento"
                    className="w-full px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingWs.muteNotifications)}
                  onChange={(e) =>
                    setEditingWs({ ...editingWs, muteNotifications: e.target.checked })
                  }
                  className="accent-[var(--os-accent)]"
                />
                <span className="font-medium">Silenciar notificaciones no prioritarias en este modo</span>
              </label>

              <div>
                <div className="font-bold mb-1.5">
                  Aplicaciones visibles ({editingWs.desktopAppIds.length})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto p-1">
                  {availableApps.map((app) => {
                    const checked = editingWs.desktopAppIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() =>
                          setEditingWs({
                            ...editingWs,
                            desktopAppIds: toggleItemInArray(editingWs.desktopAppIds, app.id),
                          })
                        }
                        className={`flex items-center gap-2 p-1.5 rounded-lg border text-left cursor-pointer ${
                          checked
                            ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                            : 'border-black/10 dark:border-white/10'
                        }`}
                      >
                        <OsAppIcon app={app} variant="mini" />
                        <span className="truncate font-medium">
                          {app.desktopLabel || app.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-bold mb-1.5">
                  Widgets del panel ({editingWs.widgetIds.length})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-32 overflow-y-auto p-1">
                  {WIDGET_REGISTRY.map((w) => {
                    const checked = editingWs.widgetIds.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          setEditingWs({
                            ...editingWs,
                            widgetIds: toggleItemInArray(editingWs.widgetIds, w.id),
                          })
                        }
                        className={`p-1.5 rounded-lg border text-left truncate font-medium cursor-pointer ${
                          checked
                            ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                            : 'border-black/10 dark:border-white/10'
                        }`}
                      >
                        {w.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/5 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingWs(null)}
                  className="px-3.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl os-btn-accent font-semibold cursor-pointer"
                >
                  Guardar espacio
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
