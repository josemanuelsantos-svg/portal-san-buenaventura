import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './supabaseClient';
import { OS_APPS_CATALOG, OS_SYSTEM_APPS } from '../data/osAppsCatalog';
import { applyDesignTokensToRoot, resolveSystemDark } from '../design/designTokens';

export const PREFS_STORAGE_KEY = 'sb_os_prefs_v2';
export const PREFS_SCHEMA_VERSION = 3;

export function getDefaultDesktopItems() {
  return [...OS_APPS_CATALOG, ...OS_SYSTEM_APPS]
    .filter((a) => a.onDesktop)
    .sort((a, b) => (a.desktopOrder || 99) - (b.desktopOrder || 99))
    .map((a) => ({ type: 'app', id: a.id }));
}

export function getDefaultWidgets() {
  return [
    { instanceId: 'w-calendar-month', widgetId: 'calendar-month', size: 'M', config: {} },
    { instanceId: 'w-weekly-activities', widgetId: 'weekly-activities', size: 'M', config: {} },
    { instanceId: 'w-substitutions-general', widgetId: 'substitutions-general', size: 'M', config: {} },
    { instanceId: 'w-gemini-notebook', widgetId: 'gemini-notebook-bridge', size: 'M', config: {} },
  ];
}

export function buildDefaultPreferences() {
  return {
    schemaVersion: PREFS_SCHEMA_VERSION,
    wallpaperId: 'arctic',
    appearance: 'light', // 'light' | 'dark' | 'system'
    accentId: 'colegio',
    density: 'standard', // 'compact' | 'standard' | 'comfortable'
    accessibility: {
      highContrast: false,
      reducedMotion: false,
      fontScale: 'normal', // 'normal' | 'large'
    },
    notifications: {
      smartAlerts: true,
      soundChime: true,
      muteNonPriorityInFocus: true,
    },
    desktop: {
      items: getDefaultDesktopItems(),
      iconSize: 'medium', // 'small' | 'medium' | 'large'
      showLabels: true,
      sortBy: 'manual', // 'manual' | 'name' | 'category' | 'frequency'
    },
    dock: {
      showWorkspaceApps: true,
      pinnedAppIds: ['sys-ai-bridge', 'sys-folders', 'sys-radar', 'sys-aula', 'sys-widgets', 'sys-settings'],
      position: 'bottom', // 'bottom' | 'left' | 'right'
      size: 'medium', // 'small' | 'medium' | 'large'
      autoHide: false,
      showRecents: true,
    },
    favorites: [
      'sanbuenactas',
      'orientacion',
      'comedor',
      'dispositivos',
      'sustituciones-app',
      'aiudateca',
      'gemini-app',
      'notebooklm-app',
    ],
    usageCounts: {},
    recentAppIds: [],
    recentSearches: [],
    aiBridge: {
      notebooks: [],
    },
    widgets: {
      active: getDefaultWidgets(),
      customWeekItems: [],
      quickNote: '',
      personalTodos: [],
      countdown: {
        label: 'Cierre de Evaluación',
        targetDate: '2027-03-19T14:15',
      },
    },
    workspaces: {
      activeWorkspaceId: 'general',
      customWorkspaces: [],
    },
    session: {
      restoreWindowsOnLoad: true,
      maxLiveIframes: 4,
      savedWindows: [],
    },
    onboardingCompleted: false,
    updatedAt: 0,
  };
}

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

// Migra preferencias previas en localStorage sin borrar las claves originales
export function migrateLegacyLocalStorage(base = buildDefaultPreferences()) {
  if (typeof window === 'undefined') return base;
  const next = JSON.parse(JSON.stringify(base));

  const legacyWall = localStorage.getItem('sb_os_wallpaper');
  if (legacyWall) next.wallpaperId = legacyWall;

  const legacyAppearance = localStorage.getItem('sb_os_appearance');
  const legacyTheme = localStorage.getItem('sb_theme_mode');
  if (legacyAppearance && ['light', 'dark', 'system'].includes(legacyAppearance)) {
    next.appearance = legacyAppearance;
  } else if (legacyTheme === 'dark' || legacyTheme === 'light') {
    next.appearance = legacyTheme;
  }

  const legacyHighContrast = localStorage.getItem('sb_high_contrast');
  if (legacyHighContrast === 'true') next.accessibility.highContrast = true;

  const legacyTextSize = localStorage.getItem('sb_text_size');
  if (legacyTextSize === 'large') next.accessibility.fontScale = 'large';

  const legacyAlerts = localStorage.getItem('sb_smart_alerts_enabled');
  if (legacyAlerts === 'false') next.notifications.smartAlerts = false;

  const legacyFavs = safeJsonParse(localStorage.getItem('sb_favorite_apps'), null);
  if (Array.isArray(legacyFavs) && legacyFavs.length > 0) {
    const validIds = legacyFavs.filter((id) => typeof id === 'string');
    if (validIds.length > 0) next.favorites = Array.from(new Set([...validIds, ...next.favorites])).slice(0, 12);
  }

  const legacyPinned = safeJsonParse(localStorage.getItem('sb_os_pinned_apps'), null);
  if (Array.isArray(legacyPinned) && legacyPinned.length > 0) {
    next.dock.pinnedAppIds = Array.from(new Set([...next.dock.pinnedAppIds, ...legacyPinned]));
  }

  const legacyWeekItems = safeJsonParse(localStorage.getItem('sb_os_custom_week_items'), null);
  if (Array.isArray(legacyWeekItems) && legacyWeekItems.length > 0) {
    next.widgets.customWeekItems = legacyWeekItems;
  }

  const legacyQuickNote = localStorage.getItem('sb_teacher_quick_note');
  if (legacyQuickNote) next.widgets.quickNote = legacyQuickNote;

  const legacyTodos = safeJsonParse(localStorage.getItem('sb_teacher_todos'), null);
  if (Array.isArray(legacyTodos) && legacyTodos.length > 0) {
    next.widgets.personalTodos = legacyTodos.map((t, idx) => ({
      id: t.id || `todo-${idx}`,
      text: t.text || String(t),
      done: Boolean(t.done || t.completed),
    }));
  }

  const legacyCountdown = safeJsonParse(localStorage.getItem('sb_custom_countdown'), null);
  if (legacyCountdown?.targetMs) {
    const iso = new Date(legacyCountdown.targetMs).toISOString().slice(0, 16);
    next.widgets.countdown = {
      label: legacyCountdown.label || legacyCountdown.secret || 'Evento destacado',
      targetDate: iso,
    };
  }

  return next;
}

export function mergePreferencesWithDefaults(partial) {
  const defaults = buildDefaultPreferences();
  if (!partial || typeof partial !== 'object') return defaults;

  const isUpgradeToV3 = (partial.schemaVersion || 2) < 3;

  let desktopItems =
    Array.isArray(partial.desktop?.items) && partial.desktop.items.length > 0
      ? [...partial.desktop.items]
      : defaults.desktop.items;

  let dockPinned = Array.isArray(partial.dock?.pinnedAppIds)
    ? [...partial.dock.pinnedAppIds]
    : defaults.dock.pinnedAppIds;

  let activeWidgets =
    Array.isArray(partial.widgets?.active) && partial.widgets.active.length > 0
      ? [...partial.widgets.active]
      : defaults.widgets.active;

  if (isUpgradeToV3) {
    const existingDesktopIds = new Set(
      desktopItems.flatMap((it) => (it.type === 'folder' ? it.appIds || [] : [it.id]))
    );
    for (const newId of ['gemini-app', 'notebooklm-app', 'sys-ai-bridge']) {
      if (!existingDesktopIds.has(newId)) {
        desktopItems.push({ type: 'app', id: newId });
      }
    }
    if (!dockPinned.includes('sys-ai-bridge')) {
      dockPinned = ['sys-ai-bridge', ...dockPinned];
    }
    if (!activeWidgets.some((w) => w.widgetId === 'gemini-notebook-bridge')) {
      activeWidgets.push({
        instanceId: 'w-gemini-notebook',
        widgetId: 'gemini-notebook-bridge',
        size: 'M',
        config: {},
      });
    }
  }

  return {
    ...defaults,
    ...partial,
    schemaVersion: PREFS_SCHEMA_VERSION,
    accessibility: { ...defaults.accessibility, ...(partial.accessibility || {}) },
    notifications: { ...defaults.notifications, ...(partial.notifications || {}) },
    desktop: {
      ...defaults.desktop,
      ...(partial.desktop || {}),
      items: desktopItems,
    },
    dock: {
      ...defaults.dock,
      ...(partial.dock || {}),
      pinnedAppIds: dockPinned,
    },
    aiBridge: {
      ...defaults.aiBridge,
      ...(partial.aiBridge || {}),
      notebooks: Array.isArray(partial.aiBridge?.notebooks) ? partial.aiBridge.notebooks : [],
    },
    widgets: {
      ...defaults.widgets,
      ...(partial.widgets || {}),
      active: activeWidgets,
      customWeekItems: Array.isArray(partial.widgets?.customWeekItems)
        ? partial.widgets.customWeekItems
        : defaults.widgets.customWeekItems,
      personalTodos: Array.isArray(partial.widgets?.personalTodos)
        ? partial.widgets.personalTodos
        : defaults.widgets.personalTodos,
      countdown: {
        ...defaults.widgets.countdown,
        ...(partial.widgets?.countdown || {}),
      },
    },
    workspaces: {
      ...defaults.workspaces,
      ...(partial.workspaces || {}),
      customWorkspaces: Array.isArray(partial.workspaces?.customWorkspaces)
        ? partial.workspaces.customWorkspaces
        : [],
    },
    session: {
      ...defaults.session,
      ...(partial.session || {}),
      savedWindows: Array.isArray(partial.session?.savedWindows)
        ? partial.session.savedWindows
        : [],
    },
  };
}

export function loadLocalPreferences() {
  if (typeof window === 'undefined') return buildDefaultPreferences();
  const cached = safeJsonParse(localStorage.getItem(PREFS_STORAGE_KEY), null);
  if (cached && typeof cached === 'object') {
    return mergePreferencesWithDefaults(cached);
  }
  const migrated = migrateLegacyLocalStorage(buildDefaultPreferences());
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(migrated));
  } catch {
    // ignore quota errors
  }
  return migrated;
}

export function useOsPreferences(osUser) {
  const [prefs, setPrefs] = useState(() => loadLocalPreferences());
  const [syncState, setSyncState] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'
  const [prefersDarkMedia, setPrefersDarkMedia] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const saveTimerRef = useRef(null);
  const hydratedUserIdRef = useRef(null);

  // Media query listener for automatic system dark mode & reduced motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setPrefersDarkMedia(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isSystemDark = resolveSystemDark(prefs.appearance, prefersDarkMedia);

  // Apply CSS custom properties & data attributes to documentElement
  useEffect(() => {
    applyDesignTokensToRoot({
      appearance: isSystemDark ? 'dark' : 'light',
      accentId: prefs.accentId,
      density: prefs.density,
      highContrast: prefs.accessibility.highContrast,
      reducedMotion: prefs.accessibility.reducedMotion,
      fontScale: prefs.accessibility.fontScale,
    });
  }, [
    isSystemDark,
    prefs.accentId,
    prefs.density,
    prefs.accessibility.highContrast,
    prefs.accessibility.reducedMotion,
    prefs.accessibility.fontScale,
  ]);

  // Hydrate from Supabase public.os_user_preferences when user authenticates
  useEffect(() => {
    if (!osUser?.id) {
      hydratedUserIdRef.current = null;
      setSyncState('local');
      return;
    }
    if (hydratedUserIdRef.current === osUser.id) return;

    let cancelled = false;
    setSyncState('syncing');

    supabase
      .from('os_user_preferences')
      .select('preferences, updated_at')
      .eq('user_id', osUser.id)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setSyncState('error');
          return;
        }
        hydratedUserIdRef.current = osUser.id;
        if (data?.preferences && Object.keys(data.preferences).length > 0) {
          const merged = mergePreferencesWithDefaults(data.preferences);
          setPrefs(merged);
          try {
            localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
          setSyncState('synced');
        } else {
          // First login from this device: upload migrated local preferences to Supabase
          const initialPayload = { ...prefs, updatedAt: Date.now() };
          const { error: upsertErr } = await supabase.from('os_user_preferences').upsert(
            {
              user_id: osUser.id,
              email: osUser.email,
              preferences: initialPayload,
              schema_version: PREFS_SCHEMA_VERSION,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );
          setSyncState(upsertErr ? 'error' : 'synced');
        }
      })
      .catch(() => {
        if (!cancelled) setSyncState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [osUser?.id, osUser?.email]);

  // Persist locally immediately (preserving legacy keys for Classic Portal compatibility) + debounced upsert to Supabase
  const updatePreferences = useCallback(
    (updater) => {
      setPrefs((prev) => {
        const patch = typeof updater === 'function' ? updater(prev) : updater;
        const next = mergePreferencesWithDefaults({
          ...prev,
          ...patch,
          updatedAt: Date.now(),
        });

        try {
          localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
          localStorage.setItem('sb_os_wallpaper', next.wallpaperId);
          localStorage.setItem('sb_os_appearance', next.appearance);
          localStorage.setItem(
            'sb_os_custom_week_items',
            JSON.stringify(next.widgets.customWeekItems)
          );
          localStorage.setItem('sb_teacher_quick_note', next.widgets.quickNote || '');
          localStorage.setItem('sb_teacher_todos', JSON.stringify(next.widgets.personalTodos));
        } catch {
          // ignore storage quota errors
        }

        if (osUser?.id) {
          setSyncState('syncing');
          if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
          saveTimerRef.current = setTimeout(async () => {
            try {
              const { error } = await supabase.from('os_user_preferences').upsert(
                {
                  user_id: osUser.id,
                  email: osUser.email,
                  preferences: next,
                  schema_version: PREFS_SCHEMA_VERSION,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id' }
              );
              setSyncState(error ? 'error' : 'synced');
            } catch {
              setSyncState('error');
            }
          }, 700);
        }

        return next;
      });
    },
    [osUser?.id, osUser?.email]
  );

  const recordAppUsage = useCallback(
    (appId) => {
      if (!appId) return;
      updatePreferences((prev) => ({
        usageCounts: {
          ...prev.usageCounts,
          [appId]: (prev.usageCounts[appId] || 0) + 1,
        },
        recentAppIds: [appId, ...prev.recentAppIds.filter((id) => id !== appId)].slice(0, 8),
      }));
    },
    [updatePreferences]
  );

  const restoreDefaultDesktop = useCallback(() => {
    updatePreferences((prev) => ({
      desktop: {
        ...prev.desktop,
        items: getDefaultDesktopItems(),
        sortBy: 'manual',
      },
    }));
  }, [updatePreferences]);

  return {
    prefs,
    isSystemDark,
    syncState,
    updatePreferences,
    recordAppUsage,
    restoreDefaultDesktop,
  };
}
