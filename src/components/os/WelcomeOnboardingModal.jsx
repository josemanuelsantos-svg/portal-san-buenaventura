import React, { useState } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { OS_WALLPAPERS, OS_ACCENTS } from '../../design/designTokens';
import { WIDGET_REGISTRY } from '../../widgets/widgetRegistry';
import OsAppIcon from './OsAppIcon';

export default function WelcomeOnboardingModal({
  open,
  prefs,
  availableApps = [],
  updatePreferences,
  onClose,
}) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const activeWidgetIds = (prefs.widgets.active || []).map((w) => w.widgetId);

  const toggleFavorite = (appId) => {
    const exists = prefs.favorites.includes(appId);
    updatePreferences({
      favorites: exists
        ? prefs.favorites.filter((id) => id !== appId)
        : [...prefs.favorites, appId],
    });
  };

  const toggleStarterWidget = (widgetMeta) => {
    const exists = activeWidgetIds.includes(widgetMeta.id);
    if (exists) {
      updatePreferences({
        widgets: {
          ...prefs.widgets,
          active: prefs.widgets.active.filter((w) => w.widgetId !== widgetMeta.id),
        },
      });
    } else {
      updatePreferences({
        widgets: {
          ...prefs.widgets,
          active: [
            ...prefs.widgets.active,
            {
              instanceId: `w-${widgetMeta.id}-${Date.now()}`,
              widgetId: widgetMeta.id,
              size: widgetMeta.defaultSize || 'M',
              config: {},
            },
          ],
        },
      });
    }
  };

  const finishOnboarding = () => {
    updatePreferences({ onboardingCompleted: true });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl os-surface-popover p-6 space-y-5 os-window-animate">
        <div className="flex items-center gap-3">
          <img
            src="/app-logo.png"
            alt="Colegio San Buenaventura"
            className="w-11 h-11 rounded-xl object-contain bg-white p-1 border border-slate-200"
          />
          <div>
            <h2 className="text-base font-bold tracking-tight">
              Tu espacio en San Buenaventura OS
            </h2>
            <p className="text-xs opacity-65">
              Paso {step + 1} de 3 · Personaliza tu entorno docente en menos de un minuto
            </p>
          </div>
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-bold mb-2">1. Apariencia del sistema</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light', label: 'Claro' },
                  { id: 'dark', label: 'Oscuro' },
                  { id: 'system', label: 'Automático' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updatePreferences({ appearance: m.id })}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      prefs.appearance === m.id
                        ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold mb-2">Fondo de escritorio</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.values(OS_WALLPAPERS).map((wp) => (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => updatePreferences({ wallpaperId: wp.id })}
                    className={`p-2 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${
                      prefs.wallpaperId === wp.id
                        ? 'border-[var(--os-accent)] ring-1 ring-[var(--os-accent)]'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg border border-black/10 shrink-0"
                      style={{ background: wp.preview }}
                    />
                    <span className="text-xs font-medium truncate">{wp.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold mb-2">Color de acento</div>
              <div className="flex flex-wrap gap-2">
                {Object.values(OS_ACCENTS).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => updatePreferences({ accentId: acc.id })}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs cursor-pointer ${
                      prefs.accentId === acc.id
                        ? 'border-slate-900 dark:border-white font-semibold'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: acc.primary }}
                    />
                    <span>{acc.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div className="text-xs font-bold">
              2. Selecciona tus aplicaciones favoritas ({prefs.favorites.length})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
              {availableApps.slice(0, 18).map((app) => {
                const selected = prefs.favorites.includes(app.id);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => toggleFavorite(app.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left cursor-pointer ${
                      selected
                        ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <OsAppIcon app={app} variant="small" />
                    <span className="text-xs font-medium truncate flex-1">
                      {app.desktopLabel || app.name}
                    </span>
                    {selected && <Check className="w-3.5 h-3.5 os-text-accent shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="text-xs font-bold">
              3. Elige los widgets iniciales de tu escritorio ({activeWidgetIds.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
              {WIDGET_REGISTRY.slice(0, 12).map((w) => {
                const selected = activeWidgetIds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleStarterWidget(w)}
                    className={`p-2.5 rounded-xl border text-left flex items-start justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'border-[var(--os-accent)] bg-[var(--os-accent-soft)]'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{w.name}</div>
                      <div className="text-[10.5px] opacity-65 line-clamp-1">
                        {w.description}
                      </div>
                    </div>
                    {selected && <Check className="w-3.5 h-3.5 os-text-accent shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/10 text-xs">
          <button
            type="button"
            onClick={finishOnboarding}
            className="opacity-65 hover:opacity-100 font-medium cursor-pointer"
          >
            Omitir por ahora
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="px-3.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 font-semibold cursor-pointer"
              >
                Anterior
              </button>
            )}
            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="px-4 py-1.5 rounded-xl os-btn-accent font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Siguiente</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishOnboarding}
                className="px-4 py-1.5 rounded-xl os-btn-accent font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Comenzar a trabajar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
