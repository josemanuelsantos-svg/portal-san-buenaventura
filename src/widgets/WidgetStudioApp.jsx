import React, { useState } from 'react';
import {
  Plus,
  Check,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  ShieldCheck,
  Database,
  RefreshCw,
} from 'lucide-react';
import { WIDGET_CATEGORIES, WIDGET_REGISTRY, WIDGET_REGISTRY_BY_ID } from './widgetRegistry';
import { WIDGET_COMPONENTS } from './WidgetComponents';
import { getDefaultWidgets } from '../services/preferencesService';

export default function WidgetStudioApp({ prefs, updatePreferences, widgetContext }) {
  const [category, setCategory] = useState('all');
  const [selectedWidgetId, setSelectedWidgetId] = useState('calendar-month');
  const [previewSize, setPreviewSize] = useState('M');

  const activeInstances = prefs.widgets.active || [];
  const activeWidgetIds = new Set(activeInstances.map((w) => w.widgetId));

  const filteredCatalog = WIDGET_REGISTRY.filter(
    (w) => category === 'all' || w.category === category
  );

  const selectedMeta = WIDGET_REGISTRY_BY_ID[selectedWidgetId] || WIDGET_REGISTRY[0];
  const PreviewComp = WIDGET_COMPONENTS[selectedMeta.id];
  const effectivePreviewSize = selectedMeta.sizes.includes(previewSize)
    ? previewSize
    : selectedMeta.defaultSize;

  const handleAddWidget = (meta, sizeOverride) => {
    const size = sizeOverride || meta.defaultSize || 'M';
    const newInst = {
      instanceId: `w-${meta.id}-${Date.now()}`,
      widgetId: meta.id,
      size,
      config: {},
    };
    updatePreferences({
      widgets: {
        ...prefs.widgets,
        active: [...activeInstances, newInst],
      },
    });
  };

  const handleRemoveInstance = (instanceId) => {
    updatePreferences({
      widgets: {
        ...prefs.widgets,
        active: activeInstances.filter((w) => w.instanceId !== instanceId),
      },
    });
  };

  const handleMoveInstance = (instanceId, delta) => {
    const idx = activeInstances.findIndex((w) => w.instanceId === instanceId);
    if (idx === -1) return;
    const target = idx + delta;
    if (target < 0 || target >= activeInstances.length) return;
    const next = [...activeInstances];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    updatePreferences({
      widgets: { ...prefs.widgets, active: next },
    });
  };

  const handleResizeInstance = (instanceId, size) => {
    updatePreferences({
      widgets: {
        ...prefs.widgets,
        active: activeInstances.map((w) =>
          w.instanceId === instanceId ? { ...w, size } : w
        ),
      },
    });
  };

  const handleUpdateConfig = (instanceId, key, val) => {
    updatePreferences({
      widgets: {
        ...prefs.widgets,
        active: activeInstances.map((w) =>
          w.instanceId === instanceId
            ? { ...w, config: { ...(w.config || {}), [key]: val } }
            : w
        ),
      },
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row bg-slate-50/90 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden">
      {/* Columna 1: Catálogo por categorías */}
      <div className="w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-white/10 p-3.5 flex flex-col gap-3 overflow-y-auto">
        <div>
          <h2 className="text-sm font-bold tracking-tight">Galería Widget Studio</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            19 widgets modulares conectados a servicios reales del colegio.
          </p>
        </div>

        <div className="flex flex-wrap gap-1">
          {WIDGET_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                category === cat.id
                  ? 'os-btn-accent'
                  : 'bg-slate-200/70 dark:bg-slate-800 hover:opacity-90'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          {filteredCatalog.map((w) => {
            const isSelected = w.id === selectedMeta.id;
            const isActive = activeWidgetIds.has(w.id);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setSelectedWidgetId(w.id);
                  if (!w.sizes.includes(previewSize)) setPreviewSize(w.defaultSize);
                }}
                className={`w-full p-2.5 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                  isSelected
                    ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-white/10 hover:bg-black/[0.02]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{w.name}</div>
                  <div className="text-[10.5px] opacity-65 line-clamp-1 mt-0.5">
                    {w.description}
                  </div>
                </div>
                {isActive && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-bold shrink-0">
                    Activo
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Columna 2: Previsualización interactiva en tamaños S / M / L */}
      <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold tracking-tight">{selectedMeta.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-xl">
              {selectedMeta.description}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAddWidget(selectedMeta, effectivePreviewSize)}
            className="px-4 py-2 rounded-xl os-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Añadir al escritorio ({effectivePreviewSize})</span>
          </button>
        </div>

        {/* Selector de tamaño de previsualización */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold opacity-70">Previsualizar tamaño:</span>
          {selectedMeta.sizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setPreviewSize(sz)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                effectivePreviewSize === sz
                  ? 'os-btn-accent'
                  : 'bg-slate-200/70 dark:bg-slate-800'
              }`}
            >
              {sz === 'S' ? 'Pequeño (S)' : sz === 'M' ? 'Mediano (M)' : 'Amplio (L)'}
            </button>
          ))}
        </div>

        {/* Lienzo de previsualización en vivo */}
        <div className="p-6 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-sky-100/70 via-slate-100/70 to-indigo-100/50 dark:from-slate-900 dark:to-slate-950 flex items-center justify-center">
          <div className="w-full max-w-[310px] os-surface-widget p-4">
            {PreviewComp && (
              <PreviewComp
                size={effectivePreviewSize}
                config={{}}
                ctx={widgetContext}
              />
            )}
          </div>
        </div>

        {/* Ficha técnica del registro de widget */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-1">
            <div className="font-bold flex items-center gap-1.5 opacity-75">
              <Database className="w-3.5 h-3.5 os-text-accent" />
              <span>Fuente de datos</span>
            </div>
            <div className="opacity-80">{selectedMeta.dataSource}</div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-1">
            <div className="font-bold flex items-center gap-1.5 opacity-75">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Permisos</span>
            </div>
            <div className="opacity-80">{selectedMeta.permissions}</div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-1">
            <div className="font-bold flex items-center gap-1.5 opacity-75">
              <RefreshCw className="w-3.5 h-3.5 text-sky-500" />
              <span>Actualización</span>
            </div>
            <div className="opacity-80">{selectedMeta.refreshPolicy}</div>
          </div>
        </div>
      </div>

      {/* Columna 3: Widgets activos en el escritorio del docente */}
      <div className="w-full lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-white/10 p-3.5 flex flex-col gap-3 overflow-y-auto bg-white/60 dark:bg-slate-900/50">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold">Mis Widgets Activos ({activeInstances.length})</h3>
            <p className="text-[10.5px] opacity-60">Ordena, redimensiona o configura</p>
          </div>
          <button
            type="button"
            onClick={() =>
              updatePreferences({
                widgets: { ...prefs.widgets, active: getDefaultWidgets() },
              })
            }
            title="Restaurar los 3 widgets originales"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 opacity-70" />
          </button>
        </div>

        <div className="space-y-2">
          {activeInstances.map((inst, index) => {
            const meta = WIDGET_REGISTRY_BY_ID[inst.widgetId];
            if (!meta) return null;
            return (
              <div
                key={inst.instanceId}
                className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold truncate">{meta.name}</span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveInstance(inst.instanceId, -1)}
                      className="p-1 rounded hover:bg-black/5 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={index === activeInstances.length - 1}
                      onClick={() => handleMoveInstance(inst.instanceId, 1)}
                      className="p-1 rounded hover:bg-black/5 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveInstance(inst.instanceId)}
                      className="p-1 rounded hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] opacity-65">Tamaño:</span>
                  <div className="flex items-center gap-1">
                    {meta.sizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleResizeInstance(inst.instanceId, sz)}
                        className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                          inst.size === sz
                            ? 'os-btn-accent'
                            : 'bg-slate-100 dark:bg-slate-800 opacity-75'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {(meta.configSchema || []).map((field) => (
                  <div key={field.key} className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-white/5 text-[11px]">
                    <span className="opacity-75">{field.label}</span>
                    {field.type === 'boolean' ? (
                      <input
                        type="checkbox"
                        checked={
                          inst.config?.[field.key] !== undefined
                            ? inst.config[field.key]
                            : field.default
                        }
                        onChange={(e) =>
                          handleUpdateConfig(inst.instanceId, field.key, e.target.checked)
                        }
                        className="accent-[var(--os-accent)]"
                      />
                    ) : field.type === 'select' ? (
                      <select
                        value={inst.config?.[field.key] || field.default}
                        onChange={(e) =>
                          handleUpdateConfig(inst.instanceId, field.key, e.target.value)
                        }
                        className="text-[10.5px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800"
                      >
                        {field.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
