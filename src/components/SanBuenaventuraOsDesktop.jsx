import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import {
  Search,
  CloudRain,
  Plus,
  X,
  Lock,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  LayoutGrid,
  Layers,
  Pencil,
  Sparkles,
  DownloadCloud,
  ChevronDown,
  Check,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import {
  signInWithSchoolGoogle,
  signOutSchool,
  resolveOsUser,
  consumeOAuthErrorFromUrl,
  getSsoLaunchUrl,
  fetchWorkspaceDay,
} from '../services/osAuth';
import { useOsPreferences } from '../services/preferencesService';
import {
  OS_DOMAINS,
  OS_APPS_CATALOG,
  OS_SYSTEM_APPS,
  filterAppsForUser,
  isPrivateInstitutionalResource,
} from '../data/osAppsCatalog';
import { OS_WALLPAPERS } from '../design/designTokens';
import { GoogleGLogo, SanBuenaventuraShield } from './OsWorkspaceIcons';
import { SCHOOL_TEACHERS } from '../data/schoolSchedules';
import { resolveAllWorkspaces, getActiveWorkspace } from '../workspaces/workspacesConfig';
import OsAppIcon from './os/OsAppIcon';
import DesktopGrid from './os/DesktopGrid';
import OsDock from './os/OsDock';
import WindowManager from './os/WindowManager';
import UniversalSpotlight from './os/UniversalSpotlight';
import MobileTouchOs from './os/MobileTouchOs';
import { RenderWidgetInstance } from '../widgets/WidgetComponents';

// Code-splitting diferido para paneles pesados (óptimo para Chromebooks y equipos modestos)
const SystemSettingsApp = React.lazy(() => import('./os/SystemSettingsApp'));
const WidgetStudioApp = React.lazy(() => import('../widgets/WidgetStudioApp'));
const AboutOsApp = React.lazy(() => import('./os/AboutOsApp'));
const AiBridgeApp = React.lazy(() => import('./os/AiBridgeApp'));
const WelcomeOnboardingModal = React.lazy(() => import('./os/WelcomeOnboardingModal'));
const WorkspaceManagerModal = React.lazy(() => import('../workspaces/WorkspaceManagerModal'));

function PanelLoadingFallback() {
  return (
    <div className="flex-1 flex items-center justify-center p-8 text-xs opacity-60">
      Cargando módulo del sistema...
    </div>
  );
}

function defaultWindowBounds(offsetIndex = 0) {
  if (typeof window === 'undefined') return { x: 96, y: 52, w: 980, h: 650 };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(1040, Math.max(420, vw - 110));
  const h = Math.min(700, Math.max(360, vh - 140));
  const cascade = (offsetIndex % 5) * 24;
  const x = Math.max(16, Math.min(vw - w - 16, Math.round((vw - w) / 2) + cascade - 24));
  const y = Math.max(40, Math.min(vh - h - 84, 52 + cascade));
  return { x, y, w, h };
}

export default function SanBuenaventuraOsDesktop({
  myTeacherId,
  onSelectTeacherId,
  onUserResolved,
  weeklyPlans = [],
  notices = [],
  rainModeToday = false,
  onToggleRainMode,
  onOpenRainProtocol,
  onOpenInfantilPatios,
  onOpenPrimariaPatios,
  onRadarSlotRef,
  onAulaSlotRef,
  onSwitchToClassic,
}) {
  // Autenticación institucional @sanbuenaventura.org
  const [osUser, setOsUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(() => consumeOAuthErrorFromUrl() || '');
  // Pantalla de bloqueo estricta por defecto cuando no hay sesión autenticada
  const [guestUnlocked, setGuestUnlocked] = useState(() => {
    return typeof window !== 'undefined' && sessionStorage.getItem('sb_os_demo_session') === 'true';
  });

  // Preferencias individuales sincronizadas con Supabase public.os_user_preferences + caché localStorage
  const {
    prefs,
    isSystemDark,
    syncState,
    updatePreferences,
    recordAppUsage,
    restoreDefaultDesktop,
  } = useOsPreferences(osUser);

  const wallpaper = OS_WALLPAPERS[prefs.wallpaperId] || OS_WALLPAPERS.arctic;
  const isDarkSurface = isSystemDark || Boolean(wallpaper.isDarkCanvas);

  // Estado de viewport para activar shell táctil específico en móviles (< 768px)
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Actualización controlada del Service Worker PWA sin recargas forzadas
  const [waitingSw, setWaitingSw] = useState(() =>
    typeof window !== 'undefined' ? window.__sbWaitingSW || null : null
  );

  useEffect(() => {
    const onSwReady = (e) => {
      if (e.detail?.worker) setWaitingSw(e.detail.worker);
    };
    window.addEventListener('sb-sw-update-ready', onSwReady);
    return () => window.removeEventListener('sb-sw-update-ready', onSwReady);
  }, []);

  const applyPwaUpdateNow = () => {
    if (!waitingSw) return;
    window.__sbUserApprovedSwReload = true;
    waitingSw.postMessage({ type: 'SKIP_WAITING' });
    setWaitingSw(null);
  };

  // Reloj, menús y modales del sistema
  const [now, setNow] = useState(() => new Date());
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [welcomeModalOpen, setWelcomeModalOpen] = useState(false);
  const [launchpadOpen, setLaunchpadOpen] = useState(false);
  const [launchpadDomain, setLaunchpadDomain] = useState('all');
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [widgetsEditMode, setWidgetsEditMode] = useState(false);
  const [settingsSection, setSettingsSection] = useState('appearance');
  const [toast, setToast] = useState('');

  // Gestor multitarea de ventanas: { id, type, app, url, ssoMode, minimized, maximized, snap, bounds, zIndex, reloadKey, hibernated, lastActiveAt }
  const [windows, setWindows] = useState([]);
  const [focusedWindowId, setFocusedWindowId] = useState(null);
  const zCounterRef = useRef(50);
  const sessionRestoredRef = useRef(false);

  // Datos reales de Calendario Escolar, Sustituciones y Google Workspace personal
  const [calendarFeed, setCalendarFeed] = useState({
    mode: 'demo',
    activities: [],
    substitutions: [],
  });
  const [workspaceDay, setWorkspaceDay] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3400);
  }, []);

  // Atajos globales del sistema (⌘K / Ctrl+K y Escape)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((v) => !v);
        setLaunchpadOpen(false);
        setOverviewOpen(false);
      } else if (e.key === 'Escape') {
        setSpotlightOpen(false);
        setLaunchpadOpen(false);
        setOverviewOpen(false);
        setProfileMenuOpen(false);
        setWorkspaceMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Hidratación de sesión Google Workspace mediante Supabase Auth
  useEffect(() => {
    let mounted = true;
    async function hydrate(session) {
      if (!session) {
        if (mounted) {
          setOsUser(null);
          setAuthLoading(false);
          onUserResolved?.(null);
        }
        return;
      }
      try {
        const resolved = await resolveOsUser(session);
        if (mounted) {
          setOsUser(resolved);
          setGuestUnlocked(true);
          setAuthLoading(false);
          onUserResolved?.(resolved);
        }
      } catch (err) {
        if (mounted) {
          setAuthError(err.message || 'Solo cuentas @sanbuenaventura.org autorizadas.');
          setOsUser(null);
          setAuthLoading(false);
          onUserResolved?.(null);
        }
      }
    }

    supabase.auth.getSession().then(({ data }) => hydrate(data?.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => hydrate(session));
    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe();
    };
  }, [onUserResolved]);

  // Mostrar asistente de bienvenida la primera vez que un docente autenticado entra
  useEffect(() => {
    if (osUser && !prefs.onboardingCompleted) {
      setWelcomeModalOpen(true);
    }
  }, [osUser, prefs.onboardingCompleted]);

  // Carga del feed de Actividades y Sustituciones (con JWT devuelve datos reales; sin JWT devuelve demo ficticio)
  useEffect(() => {
    let active = true;
    const headers = osUser?.accessToken
      ? { Authorization: `Bearer ${osUser.accessToken}` }
      : {};
    fetch('/api/calendar/widgets', { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) {
          setCalendarFeed({
            mode: data.mode || 'demo',
            activities: data.activities || [],
            substitutions: data.substitutions || [],
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [osUser?.accessToken]);

  // Carga de Google Calendar personal y archivos recientes de Google Drive
  useEffect(() => {
    if (!osUser?.providerToken) {
      setWorkspaceDay(null);
      return;
    }
    let active = true;
    setWorkspaceLoading(true);
    fetchWorkspaceDay(osUser)
      .then((data) => {
        if (active) {
          setWorkspaceDay(data);
          setWorkspaceLoading(false);
        }
      })
      .catch(() => {
        if (active) setWorkspaceLoading(false);
      });
    return () => {
      active = false;
    };
  }, [osUser]);

  // La simulación de perfiles docentes solo está permitida en entorno dev o rol Dirección
  const canSimulateProfile = Boolean(import.meta.env.DEV || osUser?.role === 'direccion');

  const activeTeacher = useMemo(() => {
    const id = osUser?.teacherId || (canSimulateProfile ? myTeacherId : '');
    return SCHOOL_TEACHERS.find((t) => t.id === id) || null;
  }, [osUser?.teacherId, myTeacherId, canSimulateProfile]);

  const userDisplayName = useMemo(() => {
    if (osUser?.name) return osUser.name.split(' ').slice(0, 2).join(' ');
    if (activeTeacher?.name) return activeTeacher.name.split(' ').slice(0, 2).join(' ');
    return 'Modo Demo';
  }, [osUser, activeTeacher]);

  // Catálogo autorizado (33 apps institucionales + 6 apps nativas del sistema)
  const authorizedApps = useMemo(
    () => filterAppsForUser(osUser, { includeSystem: true, isDemoMode: !osUser }),
    [osUser]
  );

  const appsById = useMemo(
    () => Object.fromEntries(authorizedApps.map((a) => [a.id, a])),
    [authorizedApps]
  );

  const driveDocsApps = useMemo(
    () => (osUser ? OS_APPS_CATALOG.filter((a) => a.domain === 'docs') : []),
    [osUser]
  );

  // Espacios de trabajo activos (General, Aula, Tutoría, Dirección, Concentración + personalizados)
  const allWorkspaces = useMemo(
    () => resolveAllWorkspaces(prefs.workspaces?.customWorkspaces),
    [prefs.workspaces?.customWorkspaces]
  );
  const activeWorkspace = useMemo(() => getActiveWorkspace(prefs), [prefs]);

  const workspaceFilterIds = useMemo(() => {
    if (!activeWorkspace || activeWorkspace.desktopAppIds === null) return null;
    if (activeWorkspace.desktopAppIds === 'favorites') return prefs.favorites || [];
    return activeWorkspace.desktopAppIds;
  }, [activeWorkspace, prefs.favorites]);

  const visibleWidgets = useMemo(() => {
    const activeList = prefs.widgets.active || [];
    if (!activeWorkspace?.widgetIds) return activeList;
    const mapped = activeWorkspace.widgetIds.map((wId, idx) => {
      const existing = activeList.find((inst) => inst.widgetId === wId);
      return (
        existing || {
          instanceId: `ws-${activeWorkspace.id}-${wId}-${idx}`,
          widgetId: wId,
          size: 'M',
          config: {},
        }
      );
    });
    return mapped;
  }, [prefs.widgets.active, activeWorkspace]);

  // Optimización de memoria para Chromebooks: hibernar automáticamente iframes antiguos cuando superan maxLiveIframes
  const enforceMemoryLimit = useCallback(
    (winList, activeId) => {
      const limit = prefs.session?.maxLiveIframes || 4;
      const liveUrlWins = winList
        .filter((w) => w.type === 'url' && !w.hibernated)
        .sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0));

      if (liveUrlWins.length <= limit) return winList;
      const keepIds = new Set([
        activeId,
        ...liveUrlWins.slice(0, limit).map((w) => w.id),
      ]);
      return winList.map((w) =>
        w.type === 'url' && !keepIds.has(w.id) ? { ...w, hibernated: true } : w
      );
    },
    [prefs.session?.maxLiveIframes]
  );

  // Abrir ventana nativa del sistema (radar, aula, folders, widgets, settings, about)
  const openSystemWindow = useCallback(
    (sysType, sectionArg) => {
      setLaunchpadOpen(false);
      setSpotlightOpen(false);
      setOverviewOpen(false);

      if (sysType === 'settings' && sectionArg) {
        setSettingsSection(sectionArg);
      }

      const sysApp =
        OS_SYSTEM_APPS.find((a) => a.systemType === sysType || a.id === sysType) ||
        OS_SYSTEM_APPS[0];
      if (!sysApp) return;

      recordAppUsage(sysApp.id);
      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;

      setWindows((prev) => {
        const exists = prev.find((w) => w.id === sysApp.id);
        if (exists) {
          return prev.map((w) =>
            w.id === sysApp.id
              ? { ...w, minimized: false, zIndex: nextZ, lastActiveAt: Date.now() }
              : w
          );
        }
        return [
          ...prev,
          {
            id: sysApp.id,
            type: sysApp.systemType,
            app: sysApp,
            url: '',
            ssoMode: 'native',
            minimized: false,
            maximized: false,
            snap: null,
            bounds: defaultWindowBounds(prev.length),
            zIndex: nextZ,
            reloadKey: 0,
            hibernated: false,
            lastActiveAt: Date.now(),
          },
        ];
      });
      setFocusedWindowId(sysApp.id);
    },
    [recordAppUsage]
  );

  // Abrir aplicación institucional (o ventana nativa si es de sistema)
  const openAppWindow = useCallback(
    async (app) => {
      if (!app) return;
      if (app.isSystem && app.systemType) {
        openSystemWindow(app.systemType);
        return;
      }

      setLaunchpadOpen(false);
      setSpotlightOpen(false);
      setOverviewOpen(false);

      if (!osUser && isPrivateInstitutionalResource(app)) {
        showToast(`Inicia sesión con @sanbuenaventura.org para acceder a ${app.name}`);
        return;
      }

      recordAppUsage(app.id);

      if (app.isGoogleWorkspace && app.url) {
        const email = osUser?.email || activeTeacher?.email || '';
        const wsUrl = new URL(app.url);
        if (email) wsUrl.searchParams.set('authuser', email);
        window.open(wsUrl.toString(), '_blank', 'noopener,noreferrer');
        return;
      }

      const { url, mode } = await getSsoLaunchUrl(app, osUser);
      if (!url) return;

      if (!app.embeddable) {
        window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }

      if (mode === 'sso' && !(activeWorkspace?.muteNotifications && prefs.notifications?.muteNonPriorityInFocus)) {
        showToast(`${app.name} · Sesión SSO conectada`);
      }

      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;

      setWindows((prev) => {
        const exists = prev.find((w) => w.id === app.id);
        let updated;
        if (exists) {
          updated = prev.map((w) =>
            w.id === app.id
              ? {
                  ...w,
                  url,
                  ssoMode: mode,
                  minimized: false,
                  hibernated: false,
                  zIndex: nextZ,
                  lastActiveAt: Date.now(),
                }
              : w
          );
        } else {
          updated = [
            ...prev,
            {
              id: app.id,
              type: 'url',
              app,
              url,
              ssoMode: mode,
              minimized: false,
              maximized: false,
              snap: null,
              bounds: defaultWindowBounds(prev.length),
              zIndex: nextZ,
              reloadKey: 0,
              hibernated: false,
              lastActiveAt: Date.now(),
            },
          ];
        }
        return enforceMemoryLimit(updated, app.id);
      });
      setFocusedWindowId(app.id);
    },
    [
      osUser,
      openSystemWindow,
      recordAppUsage,
      showToast,
      enforceMemoryLimit,
      activeWorkspace?.muteNotifications,
      prefs.notifications?.muteNonPriorityInFocus,
    ]
  );

  const openAppById = useCallback(
    (id) => {
      const target = appsById[id] || OS_APPS_CATALOG.find((a) => a.id === id);
      if (target) openAppWindow(target);
    },
    [appsById, openAppWindow]
  );

  // Recuperación segura de ventanas de la sesión anterior
  useEffect(() => {
    if (sessionRestoredRef.current) return;
    if (!guestUnlocked && !osUser) return;
    sessionRestoredRef.current = true;

    if (!prefs.session?.restoreWindowsOnLoad) return;
    const saved = prefs.session?.savedWindows || [];
    if (!Array.isArray(saved) || saved.length === 0) return;

    saved.slice(0, 3).forEach((sw) => {
      const app = appsById[sw.id];
      if (!app) return;
      if (!osUser && isPrivateInstitutionalResource(app)) return;
      if (app.embeddable) {
        openAppWindow(app);
      }
    });
  }, [guestUnlocked, osUser, prefs.session, appsById, openAppWindow]);

  // Guardar disposición segura de ventanas abiertas en preferencias
  useEffect(() => {
    if (!sessionRestoredRef.current) return;
    const snapshot = windows.map((w) => ({
      id: w.id,
      type: w.type,
      maximized: Boolean(w.maximized),
      snap: w.snap || null,
      bounds: w.bounds,
    }));
    const prevJson = JSON.stringify(prefs.session?.savedWindows || []);
    const nextJson = JSON.stringify(snapshot);
    if (prevJson !== nextJson) {
      updatePreferences((prev) => ({
        session: { ...prev.session, savedWindows: snapshot },
      }));
    }
  }, [windows]);

  // Operaciones del gestor de ventanas
  const focusOrRestoreWindow = useCallback(
    (id) => {
      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;
      setWindows((prev) =>
        enforceMemoryLimit(
          prev.map((w) =>
            w.id === id
              ? {
                  ...w,
                  minimized: false,
                  hibernated: false,
                  zIndex: nextZ,
                  lastActiveAt: Date.now(),
                }
              : w
          ),
          id
        )
      );
      setFocusedWindowId(id);
    },
    [enforceMemoryLimit]
  );

  const closeWindow = useCallback(
    (id) => {
      setWindows((prev) => {
        const remaining = prev.filter((w) => w.id !== id);
        if (focusedWindowId === id) {
          const visible = remaining
            .filter((w) => !w.minimized)
            .sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0));
          setFocusedWindowId(visible[0]?.id || null);
        }
        return remaining;
      });
    },
    [focusedWindowId]
  );

  const closeAllWindows = useCallback(() => {
    setWindows([]);
    setFocusedWindowId(null);
    setOverviewOpen(false);
  }, []);

  const minimizeWindow = useCallback(
    (id) => {
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
      if (focusedWindowId === id) {
        const nextTop = windows
          .filter((w) => w.id !== id && !w.minimized)
          .sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0))[0];
        setFocusedWindowId(nextTop?.id || null);
      }
    },
    [focusedWindowId, windows]
  );

  const toggleMaximizeWindow = useCallback((id, forceVal) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? {
              ...w,
              maximized: typeof forceVal === 'boolean' ? forceVal : !w.maximized,
              snap: null,
              minimized: false,
              zIndex: nextZ,
            }
          : w
      )
    );
    setFocusedWindowId(id);
  }, []);

  const snapWindow = useCallback((id, side) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, snap: side, maximized: false, minimized: false, zIndex: nextZ }
          : w
      )
    );
    setFocusedWindowId(id);
  }, []);

  const pairSplitView = useCallback((leftId, rightId) => {
    zCounterRef.current += 2;
    const zBase = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id === leftId) {
          return {
            ...w,
            snap: 'left',
            maximized: false,
            minimized: false,
            hibernated: false,
            zIndex: zBase,
          };
        }
        if (w.id === rightId) {
          return {
            ...w,
            snap: 'right',
            maximized: false,
            minimized: false,
            hibernated: false,
            zIndex: zBase - 1,
          };
        }
        return w;
      })
    );
    setFocusedWindowId(leftId);
  }, []);

  const updateWindowBounds = useCallback((id, bounds) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, bounds } : w)));
  }, []);

  const reloadWindow = useCallback((id) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, reloadKey: w.reloadKey + 1, hibernated: false } : w
      )
    );
  }, []);

  // Apertura directa a Google Workspace con la cuenta @sanbuenaventura.org del docente
  const openGoogleWorkspace = useCallback(
    (gwsOrUrl) => {
      const rawUrl = typeof gwsOrUrl === 'string' ? gwsOrUrl : gwsOrUrl?.baseUrl;
      if (!rawUrl) return;
      const email = osUser?.email || activeTeacher?.email || '';
      const url = new URL(rawUrl);
      if (email) url.searchParams.set('authuser', email);
      window.open(url.toString(), '_blank', 'noopener,noreferrer');
    },
    [osUser?.email, activeTeacher?.email]
  );

  // Añadir aplicación al escritorio desde Launchpad
  const addAppToDesktop = (appId) => {
    const items = prefs.desktop.items || [];
    const alreadyOnDesktop = items.some(
      (it) =>
        (it.type === 'app' && it.id === appId) ||
        (it.type === 'folder' && (it.appIds || []).includes(appId))
    );
    if (alreadyOnDesktop) {
      showToast('Esta aplicación ya está en tu escritorio');
      return;
    }
    updatePreferences({
      desktop: {
        ...prefs.desktop,
        items: [...items, { type: 'app', id: appId }],
      },
    });
    showToast('Acceso añadido al escritorio');
  };

  const toggleFavoriteApp = useCallback(
    (appId) => {
      const exists = prefs.favorites.includes(appId);
      updatePreferences({
        favorites: exists
          ? prefs.favorites.filter((id) => id !== appId)
          : [...prefs.favorites, appId],
      });
    },
    [prefs.favorites, updatePreferences]
  );

  const togglePinDockApp = useCallback(
    (appId) => {
      const pinned = prefs.dock.pinnedAppIds || [];
      const exists = pinned.includes(appId);
      updatePreferences({
        dock: {
          ...prefs.dock,
          pinnedAppIds: exists ? pinned.filter((id) => id !== appId) : [...pinned, appId],
        },
      });
    },
    [prefs.dock, updatePreferences]
  );

  // Acciones rápidas disparadas desde Buscador Universal ⌘K
  const handleSpotlightAction = useCallback(
    (action) => {
      if (action === 'open-rain-protocol') onOpenRainProtocol?.();
      else if (action === 'open-patios-ei') onOpenInfantilPatios?.();
      else if (action === 'open-patios-ep') onOpenPrimariaPatios?.();
      else if (action === 'open-aiudateca') openAppById('aiudateca');
      else if (action === 'open-site-tutoriales') openAppById('site-tutoriales');
      else if (action === 'open-about') openSystemWindow('about');
      else if (action === 'open-widgets') openSystemWindow('widgets');
      else if (action === 'open-overview') setOverviewOpen(true);
      else if (action === 'toggle-rain') onToggleRainMode?.();
      else if (action === 'toggle-dark') {
        updatePreferences({ appearance: isSystemDark ? 'light' : 'dark' });
      } else if (action.startsWith('workspace:')) {
        const wsId = action.split(':')[1];
        updatePreferences({
          workspaces: { ...prefs.workspaces, activeWorkspaceId: wsId },
        });
      }
    },
    [
      onOpenRainProtocol,
      onOpenInfantilPatios,
      onOpenPrimariaPatios,
      openAppById,
      openSystemWindow,
      onToggleRainMode,
      isSystemDark,
      prefs.workspaces,
      updatePreferences,
    ]
  );

  // Contexto compartido con los 19 widgets modulares
  const widgetContext = useMemo(
    () => ({
      now,
      osUser,
      activeTeacher,
      calendarFeed,
      workspaceDay,
      workspaceLoading,
      weeklyPlans,
      notices,
      rainModeToday,
      prefs,
      appsById,
      updatePreferences,
      onToggleRainMode,
      onOpenRainProtocol,
      onOpenApp: openAppWindow,
      onOpenAppById: openAppById,
      onOpenSystemWindow: openSystemWindow,
      onOpenGoogleWorkspace: openGoogleWorkspace,
    }),
    [
      now,
      osUser,
      activeTeacher,
      calendarFeed,
      workspaceDay,
      workspaceLoading,
      weeklyPlans,
      notices,
      rainModeToday,
      prefs,
      appsById,
      updatePreferences,
      onToggleRainMode,
      onOpenRainProtocol,
      openAppWindow,
      openAppById,
      openSystemWindow,
      openGoogleWorkspace,
    ]
  );

  const renderSystemWindowContent = (win) => (
    <Suspense fallback={<PanelLoadingFallback />}>
      {win.type === 'settings' && (
        <SystemSettingsApp
          prefs={prefs}
          updatePreferences={updatePreferences}
          restoreDefaultDesktop={restoreDefaultDesktop}
          syncState={syncState}
          osUser={osUser}
          availableApps={authorizedApps.filter((a) => !a.isSystem)}
          initialSection={settingsSection}
          onOpenWidgetStudio={() => openSystemWindow('widgets')}
          onOpenWelcomeWizard={() => setWelcomeModalOpen(true)}
        />
      )}
      {win.type === 'widgets' && (
        <WidgetStudioApp
          prefs={prefs}
          updatePreferences={updatePreferences}
          widgetContext={widgetContext}
        />
      )}
      {win.type === 'about' && (
        <AboutOsApp
          osUser={osUser}
          onOpenAppById={openAppById}
          onOpenWelcomeWizard={() => setWelcomeModalOpen(true)}
        />
      )}
      {win.type === 'ai-bridge' && (
        <AiBridgeApp
          osUser={osUser}
          activeTeacher={activeTeacher}
          prefs={prefs}
          workspaceDay={workspaceDay}
          driveDocsApps={driveDocsApps}
          updatePreferences={updatePreferences}
          onOpenGoogleWorkspace={openGoogleWorkspace}
          onShowToast={showToast}
        />
      )}
    </Suspense>
  );

  const formattedBarDate = now.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const formattedClock = now.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // =========================================================================
  // 1. PANTALLA DE BLOQUEO INSTITUCIONAL (@sanbuenaventura.org)
  // =========================================================================
  const isLocked = !osUser && !guestUnlocked;

  if (isLocked) {
    return (
      <div
        style={wallpaper.style}
        className={`h-dvh w-screen overflow-hidden flex flex-col items-center justify-between py-14 px-4 select-none ${
          isDarkSurface ? 'text-white' : 'text-slate-800'
        }`}
      >
        <div className="text-center mt-4">
          <div className="text-sm font-semibold capitalize opacity-75 tracking-wide">
            {now.toLocaleDateString('es-ES', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </div>
          <div className="text-7xl sm:text-8xl font-light tracking-tight tabular-nums mt-1">
            {formattedClock}
          </div>
        </div>

        <div className="w-full max-w-sm os-surface-widget p-7 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-[20px] bg-white/95 shadow-[0_12px_26px_-6px_rgba(30,90,168,0.26),inset_0_1px_1px_rgba(255,255,255,0.9)] border border-slate-200/80 flex items-center justify-center p-2">
            <img
              src="/app-logo.png"
              alt="Colegio San Buenaventura"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-tight">San Buenaventura OS</h1>
            <p className="text-xs opacity-65 mt-1">
              Espacio digital docente · Educación Infantil y Primaria
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-[11.5px] text-rose-700 dark:text-rose-200 text-left">
              {authError}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setAuthError('');
                signInWithSchoolGoogle().catch((e) => setAuthError(e.message));
              }}
              disabled={authLoading}
              className="w-full py-2.5 px-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 font-semibold text-xs shadow-md border border-slate-200/80 flex items-center justify-center gap-2.5 transition cursor-pointer"
            >
              <GoogleGLogo className="w-4 h-4" />
              <span>Entrar con @sanbuenaventura.org</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setGuestUnlocked(true);
                sessionStorage.setItem('sb_os_demo_session', 'true');
              }}
              className="w-full py-2 px-4 rounded-xl text-xs font-medium opacity-65 hover:opacity-100 transition cursor-pointer"
            >
              Explorar Modo Demo (datos ficticios) →
            </button>
          </div>
        </div>

        <div className="text-[11px] font-medium opacity-60">
          Colegio San Buenaventura · Acceso institucional protegido por Google Workspace
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. DISTRIBUCIÓN TÁCTIL ESPECÍFICA PARA MÓVILES (< 768px)
  // =========================================================================
  if (isMobileViewport) {
    const mobileApps = workspaceFilterIds
      ? authorizedApps.filter((a) => workspaceFilterIds.includes(a.id))
      : authorizedApps;

    return (
      <>
        <MobileTouchOs
          now={now}
          wallpaperStyle={wallpaper.style}
          isDarkSurface={isDarkSurface}
          osUser={osUser}
          userDisplayName={userDisplayName}
          activeWorkspace={activeWorkspace}
          allWorkspaces={allWorkspaces}
          apps={mobileApps}
          activeWidgets={visibleWidgets}
          widgetContext={widgetContext}
          windows={windows}
          focusedWindowId={focusedWindowId}
          rainModeToday={rainModeToday}
          driveDocsApps={driveDocsApps}
          onSelectWorkspace={(wsId) =>
            updatePreferences({
              workspaces: { ...prefs.workspaces, activeWorkspaceId: wsId },
            })
          }
          onToggleRainMode={onToggleRainMode}
          onOpenSpotlight={() => setSpotlightOpen(true)}
          onOpenProfileMenu={() => setProfileMenuOpen((v) => !v)}
          onOpenApp={openAppWindow}
          onOpenGoogleWorkspace={openGoogleWorkspace}
          onOpenWidgetStudio={() => openSystemWindow('widgets')}
          onOpenSettings={(sec) => openSystemWindow('settings', sec)}
          onFocusWindow={focusOrRestoreWindow}
          onMinimizeWindow={minimizeWindow}
          onCloseWindow={closeWindow}
          onReloadWindow={reloadWindow}
          onRadarSlotRef={onRadarSlotRef}
          onAulaSlotRef={onAulaSlotRef}
          renderSystemWindowContent={renderSystemWindowContent}
        />

        {profileMenuOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/30 flex items-start justify-end p-3 pt-14"
            onClick={() => setProfileMenuOpen(false)}
          >
            <div
              className="w-64 p-3 os-surface-popover space-y-2.5 text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="font-bold truncate">
                {osUser ? osUser.name : 'Modo Demo (datos ficticios)'}
              </div>
              {!osUser && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    signInWithSchoolGoogle().catch((e) => setAuthError(e.message));
                  }}
                  className="w-full py-2 px-3 rounded-xl os-btn-accent font-semibold"
                >
                  Iniciar sesión @sanbuenaventura.org
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onSwitchToClassic?.();
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-black/5"
              >
                Abrir Portal clásico anterior
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  if (osUser) signOutSchool();
                  setGuestUnlocked(false);
                  sessionStorage.removeItem('sb_os_demo_session');
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg text-rose-600 font-semibold flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{osUser ? 'Cerrar sesión' : 'Bloquear'}</span>
              </button>
            </div>
          </div>
        )}

        <UniversalSpotlight
          open={spotlightOpen}
          osUser={osUser}
          allApps={authorizedApps}
          usageCounts={prefs.usageCounts}
          recentAppIds={prefs.recentAppIds}
          workspaces={allWorkspaces}
          onClose={() => setSpotlightOpen(false)}
          onOpenApp={openAppWindow}
          onOpenSettingsSection={(sec) => openSystemWindow('settings', sec)}
          onExecuteAction={handleSpotlightAction}
        />
      </>
    );
  }

  // =========================================================================
  // 3. ESCRITORIO COMPLETO PARA ORDENADORES, CHROMEBOOKS Y TABLETS
  // =========================================================================
  const dockPos = prefs.dock.position || 'bottom';
  const mainPaddingClass =
    dockPos === 'left'
      ? 'pl-20 pr-6 pb-8'
      : dockPos === 'right'
        ? 'pl-7 pr-20 pb-8'
        : 'px-6 sm:px-9 pb-24';

  const handleWidgetMove = (instanceId, delta) => {
    const arr = prefs.widgets.active || [];
    const idx = arr.findIndex((w) => w.instanceId === instanceId);
    if (idx === -1) return;
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= arr.length) return;
    const copy = [...arr];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    updatePreferences({ widgets: { ...prefs.widgets, active: copy } });
  };

  const handleWidgetResize = (instanceId, size) => {
    const next = (prefs.widgets.active || []).map((w) =>
      w.instanceId === instanceId ? { ...w, size } : w
    );
    updatePreferences({ widgets: { ...prefs.widgets, active: next } });
  };

  const handleWidgetRemove = (instanceId) => {
    const next = (prefs.widgets.active || []).filter((w) => w.instanceId !== instanceId);
    updatePreferences({ widgets: { ...prefs.widgets, active: next } });
  };

  return (
    <div
      style={wallpaper.style}
      className={`h-dvh w-screen overflow-hidden flex flex-col justify-between relative select-none transition-colors duration-300 ${
        isSystemDark ? 'text-slate-100' : 'text-slate-800'
      }`}
      onClick={() => {
        setProfileMenuOpen(false);
        setWorkspaceMenuOpen(false);
      }}
    >
      {/* BARRA SUPERIOR TRANSLÚCIDA DEL SISTEMA */}
      <header
        className={`h-8 px-3.5 os-surface-menubar flex items-center justify-between gap-3 text-[12px] z-[55] shrink-0 ${
          isSystemDark ? 'text-slate-100' : 'text-slate-800'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => openSystemWindow('about')}
            className="flex items-center gap-2 font-bold tracking-[-0.01em] cursor-pointer hover:opacity-85"
            title="Acerca de San Buenaventura OS"
          >
            <SanBuenaventuraShield className="w-4 h-4 shrink-0" />
            <span className="truncate">San Buenaventura OS</span>
          </button>

          {/* Selector rápido de Espacios / Modos de Trabajo */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setWorkspaceMenuOpen((v) => !v);
                setProfileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold os-bg-accent-soft cursor-pointer"
              title="Cambiar modo de trabajo"
            >
              <span>{activeWorkspace.shortName || activeWorkspace.name}</span>
              <ChevronDown className="w-3 h-3 opacity-75" />
            </button>

            {workspaceMenuOpen && (
              <div className="absolute left-0 mt-1.5 w-60 p-1.5 os-surface-popover z-50 space-y-0.5">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider opacity-50">
                  Modos de Trabajo
                </div>
                {allWorkspaces.map((ws) => {
                  const selected = ws.id === activeWorkspace.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        updatePreferences({
                          workspaces: { ...prefs.workspaces, activeWorkspaceId: ws.id },
                        });
                        setWorkspaceMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition cursor-pointer ${
                        selected
                          ? 'os-btn-accent font-semibold'
                          : 'hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate">{ws.name}</span>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
                <div className="my-1 border-t border-black/5 dark:border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    setWorkspaceModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  Configurar espacios propios...
                </button>
              </div>
            )}
          </div>

          <nav className="hidden lg:flex items-center gap-0.5 font-medium opacity-85">
            <button
              type="button"
              onClick={() => setLaunchpadOpen((v) => !v)}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Aplicaciones
            </button>
            <button
              type="button"
              onClick={() => openSystemWindow('radar')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Horarios y Radar
            </button>
            <button
              type="button"
              onClick={() => openSystemWindow('aula')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Kit de Aula
            </button>
            <button
              type="button"
              onClick={() => openSystemWindow('ai-bridge')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Gemini & Notebook
            </button>
            <button
              type="button"
              onClick={() => openSystemWindow('widgets')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Widget Studio
            </button>
            <button
              type="button"
              onClick={() => openSystemWindow('settings', 'appearance')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Ajustes
            </button>
          </nav>
        </div>

        {/* Controles derechos de la barra superior */}
        <div className="flex items-center gap-2 shrink-0">
          {!osUser && (
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/25">
              Modo Demo · Datos ficticios
            </span>
          )}

          {windows.length > 0 && (
            <button
              type="button"
              onClick={() => setOverviewOpen((v) => !v)}
              title="Vista general de ventanas abiertas"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-black/[0.04] dark:bg-white/10 hover:opacity-90 cursor-pointer"
            >
              <Layers className="w-3 h-3 opacity-75" />
              <span>{windows.length}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/[0.04] dark:bg-white/10 border border-black/[0.06] dark:border-white/10 hover:opacity-90 transition cursor-pointer"
          >
            <Search className="w-3 h-3 opacity-70" />
            <span className="hidden md:inline">Buscar</span>
            <span className="font-mono text-[10px] opacity-60">⌘K</span>
          </button>

          <button
            type="button"
            onClick={onToggleRainMode}
            onContextMenu={(e) => {
              e.preventDefault();
              onOpenRainProtocol?.();
            }}
            title={
              rainModeToday
                ? 'Modo Lluvia ACTIVO (clic derecho: ver protocolo)'
                : 'Activar Modo Lluvia'
            }
            className={`p-1 rounded-md transition cursor-pointer ${
              rainModeToday
                ? 'os-btn-accent'
                : 'opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" />
          </button>

          {/* Menú de Usuario */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((v) => !v);
                setWorkspaceMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11.5px] font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              {osUser?.avatarUrl ? (
                <img
                  src={osUser.avatarUrl}
                  alt={userDisplayName}
                  className="w-4 h-4 rounded-full object-cover"
                />
              ) : (
                <span className="w-4 h-4 rounded-full os-btn-accent text-[9.5px] font-bold flex items-center justify-center">
                  {userDisplayName[0]}
                </span>
              )}
              <span className="max-w-[115px] truncate">{userDisplayName}</span>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-68 p-3 os-surface-popover z-50 space-y-2.5">
                <div className="pb-2 border-b border-black/5 dark:border-white/10">
                  <div className="font-bold text-xs truncate">
                    {osUser ? osUser.name : 'Vista previa sin autenticar'}
                  </div>
                  <div className="text-[11px] opacity-65 leading-snug mt-0.5">
                    {osUser
                      ? `${osUser.email} · ${osUser.roleLabel}`
                      : 'Datos demostrativos · Inicia sesión con @sanbuenaventura.org'}
                  </div>
                  {osUser && (
                    <div className="text-[10.5px] opacity-60 mt-1 flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          syncState === 'synced' ? 'bg-emerald-500' : 'bg-amber-400'
                        }`}
                      />
                      <span>
                        {syncState === 'synced'
                          ? 'Escritorio sincronizado en la nube'
                          : 'Sincronizando preferencias...'}
                      </span>
                    </div>
                  )}
                </div>

                {!osUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      signInWithSchoolGoogle().catch((e) => setAuthError(e.message));
                    }}
                    className="w-full py-2 px-3 rounded-xl os-btn-accent font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <GoogleGLogo className="w-3.5 h-3.5 bg-white rounded-full p-0.5" />
                    <span>Iniciar sesión con Google</span>
                  </button>
                )}

                {canSimulateProfile && (
                  <div>
                    <label className="text-[10px] font-semibold uppercase tracking-wider opacity-60 block mb-1">
                      Simular perfil docente (Dirección/Dev)
                    </label>
                    <select
                      value={myTeacherId}
                      onChange={(e) => onSelectTeacherId?.(e.target.value)}
                      className="w-full text-xs px-2 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
                    >
                      <option value="">Elegir docente...</option>
                      {SCHOOL_TEACHERS.map((t) => (
                        <option key={t.id} value={t.id} className="text-slate-900">
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="pt-1 border-t border-black/5 dark:border-white/10 flex flex-col gap-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      openSystemWindow('settings', 'appearance');
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 opacity-70" />
                    <span>Configuración del Sistema...</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setWelcomeModalOpen(true);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 opacity-70" />
                    <span>Asistente de personalización</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSwitchToClassic?.();
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer opacity-80"
                  >
                    Abrir Portal clásico anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      if (osUser) signOutSchool();
                      setGuestUnlocked(false);
                      sessionStorage.removeItem('sb_os_demo_session');
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{osUser ? 'Cerrar sesión y bloquear' : 'Bloquear pantalla'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <span className="font-medium capitalize tabular-nums opacity-90">
            {formattedBarDate} &nbsp;{formattedClock}
          </span>
        </div>
      </header>

      {/* Notificaciones discretas y aviso controlado de nueva versión PWA */}
      {(toast || authError || waitingSw) && (
        <div className="fixed top-11 right-4 z-[85] max-w-sm space-y-2">
          {waitingSw && (
            <div className="os-surface-popover p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <DownloadCloud className="w-4 h-4 os-text-accent shrink-0" />
                <span>Nueva actualización lista (sin perder tu trabajo)</span>
              </div>
              <button
                type="button"
                onClick={applyPwaUpdateNow}
                className="px-2.5 py-1 rounded-lg os-btn-accent font-semibold shrink-0 cursor-pointer"
              >
                Actualizar
              </button>
            </div>
          )}
          {toast && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-900/90 text-white backdrop-blur-xl text-xs font-medium shadow-xl">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toast}</span>
            </div>
          )}
          {authError && (
            <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-rose-600/95 text-white backdrop-blur-xl text-xs shadow-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-snug">{authError}</span>
              <button type="button" onClick={() => setAuthError('')} className="ml-1 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* LIENZO PRINCIPAL DEL ESCRITORIO: CUADRÍCULA DINÁMICA + COLUMNA DE WIDGETS */}
      <main
        className={`flex-1 min-h-0 w-full max-w-[1600px] mx-auto pt-5 ${mainPaddingClass} flex flex-col lg:flex-row items-start justify-between gap-8 overflow-y-auto`}
      >
        <DesktopGrid
          items={prefs.desktop.items}
          appsById={appsById}
          iconSize={prefs.desktop.iconSize}
          showLabels={prefs.desktop.showLabels}
          sortBy={prefs.desktop.sortBy}
          usageCounts={prefs.usageCounts}
          favorites={prefs.favorites}
          openWindowIds={windows.map((w) => w.id)}
          isDarkSurface={Boolean(wallpaper.isDarkCanvas)}
          isDemoMode={!osUser}
          workspaceFilterIds={workspaceFilterIds}
          pinnedDockIds={prefs.dock.pinnedAppIds}
          onOpenApp={openAppWindow}
          onUpdateItems={(nextItems) =>
            updatePreferences({ desktop: { ...prefs.desktop, items: nextItems } })
          }
          onChangeDesktopPrefs={(patch) =>
            updatePreferences({ desktop: { ...prefs.desktop, ...patch } })
          }
          onRestoreDefaults={restoreDefaultDesktop}
          onToggleFavorite={toggleFavoriteApp}
          onTogglePinDock={togglePinDockApp}
          onOpenLaunchpad={() => setLaunchpadOpen(true)}
          onOpenWidgetStudio={() => openSystemWindow('widgets')}
          onOpenSettings={() => openSystemWindow('settings', 'desktop')}
        />

        {/* Columna derecha de Widgets Modulares */}
        <aside
          aria-label="Widgets del Escritorio"
          className="w-full lg:w-[306px] shrink-0 space-y-3"
        >
          {visibleWidgets.map((inst) => (
            <RenderWidgetInstance
              key={inst.instanceId}
              instance={inst}
              ctx={widgetContext}
              editMode={widgetsEditMode}
              onMove={handleWidgetMove}
              onResize={handleWidgetResize}
              onRemove={handleWidgetRemove}
            />
          ))}

          {/* Controles discretos al pie de la columna de widgets */}
          <div className="flex items-center justify-end gap-1.5 pt-0.5">
            {!activeWorkspace?.widgetIds && (
              <button
                type="button"
                onClick={() => setWidgetsEditMode((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/[0.06] dark:bg-white/10 hover:opacity-100 opacity-75 transition inline-flex items-center gap-1 cursor-pointer ${
                  wallpaper.isDarkCanvas ? 'text-slate-100' : 'text-slate-800'
                }`}
              >
                <Pencil className="w-3 h-3" />
                <span>{widgetsEditMode ? 'Listo' : 'Ordenar'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openSystemWindow('widgets')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/[0.06] dark:bg-white/10 hover:opacity-100 opacity-80 transition inline-flex items-center gap-1 cursor-pointer ${
                wallpaper.isDarkCanvas ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span>Editar widgets</span>
            </button>
          </div>
        </aside>
      </main>

      {/* GESTOR MULTITAREA DE VENTANAS PERSISTENTES */}
      <WindowManager
        windows={windows}
        focusedWindowId={focusedWindowId}
        overviewOpen={overviewOpen}
        dockPosition={dockPos}
        osUser={osUser}
        driveDocsApps={driveDocsApps}
        onFocusWindow={focusOrRestoreWindow}
        onCloseWindow={closeWindow}
        onCloseAllWindows={closeAllWindows}
        onMinimizeWindow={minimizeWindow}
        onToggleMaximize={toggleMaximizeWindow}
        onSnapWindow={snapWindow}
        onPairSplitView={pairSplitView}
        onUpdateWindowBounds={updateWindowBounds}
        onReloadWindow={reloadWindow}
        onWakeWindow={focusOrRestoreWindow}
        onCloseOverview={() => setOverviewOpen(false)}
        onRadarSlotRef={onRadarSlotRef}
        onAulaSlotRef={onAulaSlotRef}
        renderSystemWindowContent={renderSystemWindowContent}
      />

      {/* DOCK AVANZADO */}
      <OsDock
        now={now}
        dockPrefs={prefs.dock}
        appsById={appsById}
        windows={windows}
        focusedWindowId={focusedWindowId}
        recentAppIds={prefs.recentAppIds}
        onOpenGoogleWorkspace={openGoogleWorkspace}
        onToggleLaunchpad={() => setLaunchpadOpen((v) => !v)}
        onOpenApp={openAppWindow}
        onFocusOrRestoreWindow={focusOrRestoreWindow}
        onMinimizeWindow={minimizeWindow}
        onCloseWindow={closeWindow}
        onToggleOverview={() => setOverviewOpen((v) => !v)}
        onUpdateDockPrefs={(patch) =>
          updatePreferences({ dock: { ...prefs.dock, ...patch } })
        }
        onOpenSettings={(sec) => openSystemWindow('settings', sec)}
      />

      {/* LAUNCHPAD CON LAS 33 APLICACIONES + OPCIÓN DE AÑADIR AL ESCRITORIO */}
      {launchpadOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/50 backdrop-blur-2xl flex flex-col items-center pt-12 pb-24 px-6 overflow-y-auto"
          onClick={() => setLaunchpadOpen(false)}
        >
          <div
            className="w-full max-w-4xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setLaunchpadDomain('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  launchpadDomain === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                Todas
              </button>
              {OS_DOMAINS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setLaunchpadDomain(d.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    launchpadDomain === d.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {d.shortTitle}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setLaunchpadDomain('sistema')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  launchpadDomain === 'sistema'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                Sistema
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-y-7 gap-x-4 place-items-center pt-2">
              {authorizedApps
                .filter((a) => launchpadDomain === 'all' || a.domain === launchpadDomain)
                .map((app) => {
                  const locked = !osUser && isPrivateInstitutionalResource(app);
                  return (
                    <div
                      key={app.id}
                      className="relative group flex flex-col items-center gap-2 w-24"
                    >
                      <button
                        type="button"
                        onClick={() => openAppWindow(app)}
                        className="flex flex-col items-center gap-2 cursor-pointer"
                      >
                        <div className="transition-transform duration-150 group-hover:scale-105">
                          <OsAppIcon app={app} variant="desktop" locked={locked} />
                        </div>
                        <span className="text-xs font-medium text-white text-center line-clamp-1 drop-shadow">
                          {app.desktopLabel || app.name}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => addAppToDesktop(app.id)}
                        title="Añadir acceso al escritorio"
                        className="opacity-0 group-hover:opacity-100 transition absolute -top-1.5 right-2 w-5 h-5 rounded-full bg-white text-slate-900 shadow flex items-center justify-center cursor-pointer hover:scale-110"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* BUSCADOR UNIVERSAL (⌘K) */}
      <UniversalSpotlight
        open={spotlightOpen}
        osUser={osUser}
        allApps={authorizedApps}
        usageCounts={prefs.usageCounts}
        recentAppIds={prefs.recentAppIds}
        workspaces={allWorkspaces}
        onClose={() => setSpotlightOpen(false)}
        onOpenApp={openAppWindow}
        onOpenSettingsSection={(sec) => openSystemWindow('settings', sec)}
        onExecuteAction={handleSpotlightAction}
      />

      {/* MODALES DIFERIDOS: BIENVENIDA Y GESTOR DE ESPACIOS DE TRABAJO */}
      <Suspense fallback={null}>
        {welcomeModalOpen && (
          <WelcomeOnboardingModal
            open={welcomeModalOpen}
            prefs={prefs}
            availableApps={authorizedApps.filter((a) => !a.isSystem)}
            updatePreferences={updatePreferences}
            onClose={() => setWelcomeModalOpen(false)}
          />
        )}
        {workspaceModalOpen && (
          <WorkspaceManagerModal
            open={workspaceModalOpen}
            prefs={prefs}
            availableApps={authorizedApps}
            updatePreferences={updatePreferences}
            onClose={() => setWorkspaceModalOpen(false)}
          />
        )}
      </Suspense>
    </div>
  );
}
