import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Sun,
  Moon,
  CloudRain,
  Calendar,
  BookOpen,
  FolderOpen,
  Bell,
  Plus,
  X,
  Minus,
  Maximize2,
  Minimize2,
  ExternalLink,
  RefreshCw,
  KeyRound,
  ShieldCheck,
  LogIn,
  LogOut,
  LayoutGrid,
  Clock,
  Sparkles,
  Users,
  Utensils,
  AlertTriangle,
  UserCheck,
  Laptop,
  Wrench,
  ClipboardList,
  Trophy,
  HeartPulse,
  GraduationCap,
  Brain,
  Compass,
  Shield,
  Zap,
  FileText,
  Award,
  Target,
  DoorOpen,
  Shirt,
  Landmark,
  CheckCircle2,
  AlertCircle,
  ArrowLeftRight,
  Radio,
  Presentation,
  Home,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import {
  signInWithSchoolGoogle,
  signOutSchool,
  resolveOsUser,
  getSsoLaunchUrl,
  fetchWorkspaceDay,
  fetchOsNotices,
  publishOsNotice,
} from '../services/osAuth';
import { OS_DOMAINS, OS_APPS_CATALOG, filterAppsForUser } from '../data/osAppsCatalog';
import {
  SCHOOL_TEACHERS,
  SCHOOL_CLASSROOMS,
  TEACHER_SCHEDULES,
  SCHEDULE_PERIOD_COLUMNS,
  SCHEDULE_PERIOD_COLUMNS_INFANTIL,
} from '../data/schoolSchedules';

const ICON_MAP = {
  Users,
  Utensils,
  AlertTriangle,
  UserCheck,
  Laptop,
  Wrench,
  ClipboardList,
  Trophy,
  HeartPulse,
  GraduationCap,
  Brain,
  Compass,
  Sparkles,
  Shield,
  Zap,
  FileText,
  Award,
  Target,
  DoorOpen,
  BookOpen,
  Shirt,
  Landmark,
  Sun,
};

function AppIcon({ name, className = 'w-5 h-5' }) {
  const Comp = ICON_MAP[name] || LayoutGrid;
  return <Comp className={className} />;
}

export default function SanBuenaventuraOsDesktop({
  myTeacherId,
  onSelectTeacherId,
  onUserResolved,
  onOpenRadar,
  onOpenSubstitutions,
  onOpenClassroomKit,
  onOpenTeacherSchedule,
  onOpenClassroomView,
  rainModeToday,
  onToggleRainMode,
  isDark,
  onToggleDark,
  onSwitchToClassic,
}) {
  // Identity & Workspace state
  const [osUser, setOsUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [workspaceData, setWorkspaceData] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  // Authenticated notices (Supabase)
  const [notices, setNotices] = useState([]);
  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeStage, setNoticeStage] = useState('all');
  const [savingNotice, setSavingNotice] = useState(false);

  // OS UI state
  const [now, setNow] = useState(() => new Date());
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [toast, setToast] = useState('');
  const spotlightInputRef = useRef(null);

  // Multi-Window OS App Manager
  // Each window: { id, app, url, ssoMode, minimized, maximized, reloadKey }
  const [openWindows, setOpenWindows] = useState([]);
  const [activeWindowId, setActiveWindowId] = useState(null);

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  // Global Cmd+K / Ctrl+K Spotlight shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      } else if (e.key === 'Escape' && spotlightOpen) {
        setSpotlightOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spotlightOpen]);

  useEffect(() => {
    if (spotlightOpen) {
      setTimeout(() => spotlightInputRef.current?.focus(), 40);
    } else {
      setSpotlightQuery('');
    }
  }, [spotlightOpen]);

  // Hydrate Supabase Google Workspace session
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
        setAuthError('');
        const resolved = await resolveOsUser(session);
        if (mounted) {
          setOsUser(resolved);
          setAuthLoading(false);
          onUserResolved?.(resolved);
        }
      } catch (err) {
        if (mounted) {
          setAuthError(err.message || 'Solo se permite acceso con cuentas @sanbuenaventura.org.');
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
  }, []);

  // Fetch Workspace + Notices once signed in
  useEffect(() => {
    if (!osUser) {
      setWorkspaceData(null);
      setNotices([]);
      return;
    }
    fetchOsNotices().then(setNotices);
    if (osUser.providerToken) {
      setWorkspaceLoading(true);
      fetchWorkspaceDay(osUser)
        .then(setWorkspaceData)
        .finally(() => setWorkspaceLoading(false));
    }
  }, [osUser?.id, osUser?.providerToken]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3800);
  };

  // Current teacher profile (matched via Google SSO or manual selector)
  const activeTeacher = useMemo(() => {
    const id = osUser?.teacherId || myTeacherId;
    return SCHOOL_TEACHERS.find((t) => t.id === id) || null;
  }, [osUser?.teacherId, myTeacherId]);

  const firstName = useMemo(() => {
    if (osUser?.name) return osUser.name.split(' ')[0];
    if (activeTeacher?.name) return activeTeacher.name.split(' ')[0];
    return 'Claustro';
  }, [osUser, activeTeacher]);

  const greeting = useMemo(() => {
    const h = now.getHours();
    if (h < 13) return 'Buenos días';
    if (h < 20) return 'Buenas tardes';
    return 'Buenas noches';
  }, [now]);

  const formattedDate = useMemo(
    () =>
      now.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    [now]
  );

  const formattedTime = useMemo(
    () => now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    [now]
  );

  // Today's teaching sessions for active teacher
  const todaySessions = useMemo(() => {
    if (!activeTeacher) return [];
    const jsDay = now.getDay(); // 1..5
    const dayIdx = jsDay >= 1 && jsDay <= 5 ? jsDay - 1 : 0;
    const sched = TEACHER_SCHEDULES[activeTeacher.id]?.[dayIdx] || {};
    const cols =
      activeTeacher.stage === 'Infantil'
        ? SCHEDULE_PERIOD_COLUMNS_INFANTIL
        : SCHEDULE_PERIOD_COLUMNS;

    return cols
      .map((col) => {
        const raw = sched[col.id];
        if (!raw) return null;
        const label =
          typeof raw === 'string'
            ? raw
            : [raw.subject || raw.label || raw.text, raw.room || raw.group || raw.classroom]
                .filter(Boolean)
                .join(' · ');
        if (!label) return null;
        return {
          id: col.id,
          time: col.time || col.label || col.id,
          label,
        };
      })
      .filter(Boolean);
  }, [activeTeacher, now]);

  // Visible apps for user
  const visibleApps = useMemo(() => {
    const list = filterAppsForUser(osUser);
    if (selectedDomain === 'all') return list;
    return list.filter((a) => a.domain === selectedDomain);
  }, [osUser, selectedDomain]);

  // Launch an app inside an OS Window (or external tab if non-embeddable)
  const openAppInOs = async (app, forceExternal = false) => {
    setSpotlightOpen(false);
    const { url, mode } = await getSsoLaunchUrl(app, osUser);
    if (!url) return;

    if (mode === 'sso') {
      showToast(`Acceso SSO sin contraseña activado para ${app.name}`);
    }

    if (forceExternal || !app.embeddable) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    setOpenWindows((prev) => {
      const existing = prev.find((w) => w.id === app.id);
      if (existing) {
        return prev.map((w) =>
          w.id === app.id
            ? { ...w, url, ssoMode: mode, minimized: false }
            : w
        );
      }
      return [
        ...prev,
        {
          id: app.id,
          app,
          url,
          ssoMode: mode,
          minimized: false,
          maximized: true,
          reloadKey: 0,
        },
      ];
    });
    setActiveWindowId(app.id);
  };

  const closeWindow = (id) => {
    setOpenWindows((prev) => prev.filter((w) => w.id !== id));
    if (activeWindowId === id) {
      setActiveWindowId(null);
    }
  };

  const minimizeWindow = (id) => {
    setOpenWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: true } : w))
    );
    if (activeWindowId === id) {
      setActiveWindowId(null);
    }
  };

  const activeWindow = useMemo(
    () => openWindows.find((w) => w.id === activeWindowId && !w.minimized) || null,
    [openWindows, activeWindowId]
  );

  // Spotlight filtered results
  const spotlightResults = useMemo(() => {
    const q = spotlightQuery.trim().toLowerCase();
    const apps = filterAppsForUser(osUser)
      .filter(
        (a) =>
          !q ||
          a.name.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q)
      )
      .slice(0, 6);

    const teachers = q
      ? SCHOOL_TEACHERS.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            (t.dept || '').toLowerCase().includes(q) ||
            (t.email || '').toLowerCase().includes(q)
        ).slice(0, 5)
      : [];

    const rooms = q
      ? SCHOOL_CLASSROOMS.filter((r) => r.toLowerCase().includes(q)).slice(0, 4)
      : [];

    return { apps, teachers, rooms };
  }, [spotlightQuery, osUser]);

  // Dock pinned apps
  const dockApps = useMemo(() => {
    const ids = ['sanbuenactas', 'orientacion', 'comedor', 'dispositivos', 'incidencias-tic', 'aiudateca'];
    return ids
      .map((id) => OS_APPS_CATALOG.find((a) => a.id === id))
      .filter(Boolean);
  }, []);

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    if (!osUser || !noticeTitle.trim() || !noticeBody.trim()) return;
    setSavingNotice(true);
    try {
      const created = await publishOsNotice(
        { title: noticeTitle, body: noticeBody, stage: noticeStage },
        osUser
      );
      setNotices((prev) => [created, ...prev]);
      setNoticeTitle('');
      setNoticeBody('');
      setShowNoticeForm(false);
      showToast('Aviso publicado en San Buenaventura OS');
    } catch (err) {
      setAuthError(err.message || 'No se pudo publicar el aviso.');
    } finally {
      setSavingNotice(false);
    }
  };

  const bgShell = isDark
    ? 'bg-[#0C0F14] text-stone-100'
    : 'bg-[#F5F2EC] text-stone-900';
  const surface = isDark
    ? 'bg-[#141821]/90 border-white/10'
    : 'bg-white/90 border-stone-200/90';
  const subtleSurface = isDark
    ? 'bg-white/[0.04] border-white/10'
    : 'bg-stone-50/90 border-stone-200/70';

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors ${bgShell}`}>
      {/* ====================================================================
          1. BARRA SUPERIOR DE SISTEMA OPERATIVO (FROSTED GLASS MENU BAR)
      ==================================================================== */}
      <header
        className={`sticky top-0 z-40 h-12 px-3 sm:px-5 flex items-center justify-between gap-3 border-b backdrop-blur-xl ${
          isDark
            ? 'bg-[#0C0F14]/85 border-white/10'
            : 'bg-[#FAF8F4]/85 border-stone-200/80'
        }`}
      >
        {/* Izquierda: Identidad OS + Escenarios vivos */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => setActiveWindowId(null)}
            className="flex items-center gap-2 group cursor-pointer shrink-0"
            title="Volver al Escritorio de San Buenaventura OS"
          >
            <img
              src="/app-logo.png"
              alt="San Buenaventura"
              className="w-7 h-7 rounded-lg object-cover shadow-sm ring-1 ring-black/10"
            />
            <div className="text-left leading-none">
              <span className="font-extrabold text-sm tracking-tight block" style={{ fontFamily: 'Outfit, sans-serif' }}>
                San Buenaventura <span className="text-[#6D4C3D] dark:text-[#E2BFA9]">OS</span>
              </span>
              <span className="text-[10px] font-semibold opacity-60 hidden sm:block">
                Infantil y Primaria
              </span>
            </div>
          </button>

          <div className="hidden lg:flex items-center gap-1 pl-2 border-l border-stone-300/60 dark:border-white/10">
            <button
              onClick={onOpenRadar}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Radar 27</span>
            </button>
            <button
              onClick={onOpenSubstitutions}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Sustituciones</span>
            </button>
            <button
              onClick={onOpenClassroomKit}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Kit Aula</span>
            </button>
            <button
              onClick={onToggleRainMode}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                rainModeToday
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <CloudRain className="w-3.5 h-3.5" />
              <span>{rainModeToday ? 'Lluvia ACTIVA' : 'Lluvia'}</span>
            </button>
          </div>
        </div>

        {/* Centro: Spotlight Search bar */}
        <button
          onClick={() => setSpotlightOpen(true)}
          className={`flex items-center justify-between gap-3 px-3 py-1.5 rounded-xl border text-xs w-44 sm:w-72 md:w-80 transition cursor-pointer ${
            isDark
              ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-stone-300'
              : 'bg-white hover:bg-stone-50 border-stone-200/90 text-stone-500 shadow-2xs'
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 opacity-60 shrink-0" />
            <span className="truncate">Buscar apps, profes o aulas...</span>
          </span>
          <kbd className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 opacity-75">
            ⌘K
          </kbd>
        </button>

        {/* Derecha: Reloj + Tema + Google Workspace + Switch Clásico */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1 text-xs font-semibold tabular-nums opacity-70 px-2">
            <Clock className="w-3.5 h-3.5" />
            {formattedTime}
          </span>

          <button
            onClick={onToggleDark}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-stone-600" />}
          </button>

          <button
            onClick={onSwitchToClassic}
            className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-stone-300/70 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            title="Alternar al diseño clásico del Portal"
          >
            <span>Portal clásico</span>
          </button>

          {osUser ? (
            <div className="flex items-center gap-1.5 pl-1">
              <div className="flex items-center gap-2 px-2 py-1 rounded-xl bg-emerald-600/10 border border-emerald-600/20">
                {osUser.avatarUrl ? (
                  <img
                    src={osUser.avatarUrl}
                    alt={osUser.name}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                )}
                <span className="text-xs font-bold hidden sm:inline max-w-[120px] truncate">
                  {firstName}
                </span>
              </div>
              <button
                onClick={() => signOutSchool()}
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10 transition cursor-pointer"
                title="Cerrar sesión @sanbuenaventura.org"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => signInWithSchoolGoogle().catch((e) => setAuthError(e.message))}
              disabled={authLoading}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-[#6D4C3D] hover:bg-[#563B2F] text-white shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Entrar Workspace</span>
              <span className="sm:hidden">Entrar</span>
            </button>
          )}
        </div>
      </header>

      {/* Notificaciones Toast / Error */}
      {(toast || authError) && (
        <div className="fixed top-14 right-4 z-50 max-w-sm space-y-2">
          {toast && (
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-stone-900 text-white text-xs font-semibold shadow-xl border border-white/10">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toast}</span>
            </div>
          )}
          {authError && (
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-semibold shadow-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
              <button onClick={() => setAuthError('')} className="ml-auto cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          2. VENTANA ACTIVA DEL GESTOR DE APPS (CUANDO HAY UNA APP ABIERTA)
      ==================================================================== */}
      {activeWindow ? (
        <div className="flex-1 flex flex-col p-2 sm:p-4 pb-24">
          <div
            className={`flex-1 flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${surface}`}
            style={{ minHeight: 'calc(100vh - 9.5rem)' }}
          >
            {/* Barra de título estilo ventana OS */}
            <div
              className={`h-11 px-4 flex items-center justify-between gap-3 border-b ${
                isDark ? 'bg-[#191E2A] border-white/10' : 'bg-stone-100/90 border-stone-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => closeWindow(activeWindow.id)}
                    className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-600 transition cursor-pointer"
                    title="Cerrar ventana"
                  />
                  <button
                    onClick={() => minimizeWindow(activeWindow.id)}
                    className="w-3 h-3 rounded-full bg-amber-400 hover:bg-amber-500 transition cursor-pointer"
                    title="Minimizar al Dock"
                  />
                  <button
                    onClick={() =>
                      setOpenWindows((prev) =>
                        prev.map((w) =>
                          w.id === activeWindow.id ? { ...w, maximized: !w.maximized } : w
                        )
                      )
                    }
                    className="w-3 h-3 rounded-full bg-emerald-500 hover:bg-emerald-600 transition cursor-pointer"
                    title="Alternar tamaño"
                  />
                </div>
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${activeWindow.app.tint}`}>
                  <AppIcon name={activeWindow.app.icon} className="w-3.5 h-3.5" />
                </div>
                <span className="font-bold text-xs sm:text-sm truncate">
                  {activeWindow.app.name}
                </span>
                {activeWindow.ssoMode === 'sso' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    <KeyRound className="w-3 h-3" />
                    SSO Activo
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    setOpenWindows((prev) =>
                      prev.map((w) =>
                        w.id === activeWindow.id ? { ...w, reloadKey: w.reloadKey + 1 } : w
                      )
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                  title="Recargar aplicación"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => window.open(activeWindow.url, '_blank', 'noopener,noreferrer')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-stone-300 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                  title="Abrir en pestaña externa"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span className="hidden sm:inline">Pestaña nueva</span>
                </button>
                <button
                  onClick={() => minimizeWindow(activeWindow.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#6D4C3D] text-white hover:bg-[#563B2F] transition cursor-pointer"
                >
                  <Home className="w-3 h-3" />
                  <span className="hidden sm:inline">Escritorio</span>
                </button>
              </div>
            </div>

            {/* Iframe de la app dentro de San Buenaventura OS */}
            <iframe
              key={`${activeWindow.id}-${activeWindow.reloadKey}`}
              src={activeWindow.url}
              title={activeWindow.app.name}
              className="w-full flex-1 bg-white"
              style={{ minHeight: 'calc(100vh - 12.5rem)' }}
              allow="clipboard-read; clipboard-write; microphone; camera"
            />
          </div>
        </div>
      ) : (
        /* ====================================================================
           3. ESCRITORIO PRINCIPAL DE SAN BUENAVENTURA OS
        ==================================================================== */
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 space-y-8">
          {/* CABECERA EDITORIAL DEL ESCRITORIO */}
          <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6D4C3D] dark:text-[#E2BFA9] capitalize">
                {formattedDate}
              </p>
              <h1
                className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1"
                style={{ fontFamily: 'Outfit, sans-serif' }}
              >
                {greeting}, {firstName}
              </h1>
              <p className="text-sm opacity-70 mt-1">
                {osUser
                  ? `${osUser.roleLabel} · ${osUser.email}${activeTeacher?.dept ? ` · ${activeTeacher.dept}` : ''}`
                  : activeTeacher
                    ? `${activeTeacher.name} · ${activeTeacher.dept} · Conecta Google Workspace para activar SSO sin contraseñas`
                    : 'Todo el ecosistema digital de Infantil y Primaria unificado en un solo escritorio.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!osUser && (
                <select
                  value={myTeacherId}
                  onChange={(e) => onSelectTeacherId?.(e.target.value)}
                  className={`text-xs font-semibold px-3 py-2 rounded-xl border outline-none cursor-pointer ${surface}`}
                >
                  <option value="">Elegir perfil docente...</option>
                  <optgroup label="Educación Infantil">
                    {SCHOOL_TEACHERS.filter((t) => t.stage === 'Infantil').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Educación Primaria">
                    {SCHOOL_TEACHERS.filter((t) => t.stage !== 'Infantil').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              )}

              {/* Accesos SSO destacados */}
              <button
                onClick={() => openAppInOs(OS_APPS_CATALOG.find((a) => a.id === 'sanbuenactas'))}
                className="inline-flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#6D4C3D] hover:bg-[#563B2F] text-white shadow-sm transition cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>SanBuenActas</span>
              </button>
              <button
                onClick={() => openAppInOs(OS_APPS_CATALOG.find((a) => a.id === 'orientacion'))}
                className="inline-flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm transition cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Orientación DUA</span>
              </button>
            </div>
          </section>

          {/* CENTRO DE MANDO VIVO: 3 COLUMNAS EDITORIALES */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* WIDGET 1: MI JORNADA Y RADAR EN VIVO */}
            <div className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between ${surface}`}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#6D4C3D] dark:text-[#E2BFA9]" />
                    <h2 className="font-bold text-sm">Tu Jornada Hoy</h2>
                  </div>
                  <button
                    onClick={onOpenRadar}
                    className="text-[11px] font-bold text-[#6D4C3D] dark:text-[#E2BFA9] hover:underline cursor-pointer"
                  >
                    Abrir Radar 27 →
                  </button>
                </div>

                {activeTeacher && todaySessions.length > 0 ? (
                  <ul className="space-y-2">
                    {todaySessions.slice(0, 5).map((s) => (
                      <li
                        key={s.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${subtleSurface}`}
                      >
                        <span className="font-mono text-[11px] opacity-65 shrink-0">{s.time}</span>
                        <span className="font-semibold truncate text-right">{s.label}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className={`p-4 rounded-xl border text-xs opacity-75 ${subtleSurface}`}>
                    {activeTeacher
                      ? 'Sin sesiones lectivas registradas para hoy. Puedes consultar cualquier aula en el Radar.'
                      : 'Inicia sesión con tu cuenta @sanbuenaventura.org (o elige tu nombre arriba) para cargar tu horario automáticamente.'}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-stone-200/70 dark:border-white/10">
                <button
                  onClick={onOpenSubstitutions}
                  className={`flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-xl border hover:border-[#6D4C3D] transition cursor-pointer ${subtleSurface}`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-sky-600" />
                  <span>Sustituciones</span>
                </button>
                <button
                  onClick={onOpenClassroomKit}
                  className={`flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-xl border hover:border-[#6D4C3D] transition cursor-pointer ${subtleSurface}`}
                >
                  <Presentation className="w-3.5 h-3.5 text-amber-600" />
                  <span>Kit de Aula</span>
                </button>
              </div>
            </div>

            {/* WIDGET 2: GOOGLE WORKSPACE EN DIRECTO */}
            <div className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between ${surface}`}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <h2 className="font-bold text-sm">Google Workspace en Vivo</h2>
                  </div>
                  {osUser?.providerToken && (
                    <button
                      onClick={() => {
                        setWorkspaceLoading(true);
                        fetchWorkspaceDay(osUser)
                          .then(setWorkspaceData)
                          .finally(() => setWorkspaceLoading(false));
                      }}
                      className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      title="Actualizar Workspace"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${workspaceLoading ? 'animate-spin' : ''}`} />
                    </button>
                  )}
                </div>

                {!osUser ? (
                  <div className={`p-4 rounded-xl border text-center space-y-3 ${subtleSurface}`}>
                    <p className="text-xs opacity-75">
                      Conecta tu cuenta <strong>@sanbuenaventura.org</strong> para ver aquí tu Calendar, tus clases de Classroom y el <em>10&apos; con Dios</em> del día.
                    </p>
                    <button
                      onClick={() => signInWithSchoolGoogle().catch((e) => setAuthError(e.message))}
                      className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-[#6D4C3D] hover:bg-[#563B2F] text-white cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Conectar con Google</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider opacity-55 mb-1.5">
                        Próximos eventos
                      </p>
                      {workspaceData?.calendarEvents?.length ? (
                        <ul className="space-y-1">
                          {workspaceData.calendarEvents.slice(0, 3).map((ev) => (
                            <li key={ev.id} className="truncate">
                              <a href={ev.link} target="_blank" rel="noreferrer" className="hover:underline font-medium">
                                • {ev.title}
                              </a>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="opacity-60">Sin eventos próximos en tu calendario.</p>
                      )}
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider opacity-55 mb-1.5">
                        Classroom &amp; 10&apos; con Dios
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(workspaceData?.classroomCourses || []).slice(0, 3).map((c) => (
                          <a
                            key={c.id}
                            href={c.link}
                            target="_blank"
                            rel="noreferrer"
                            className={`px-2.5 py-1 rounded-lg border font-semibold hover:border-emerald-500 transition truncate max-w-[160px] ${subtleSurface}`}
                          >
                            {c.name}
                          </a>
                        ))}
                        {(workspaceData?.pastoralFiles || []).slice(0, 2).map((f) => (
                          <a
                            key={f.id}
                            href={f.link}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-200 font-semibold truncate max-w-[160px]"
                          >
                            {f.name}
                          </a>
                        ))}
                        {!workspaceData?.classroomCourses?.length && !workspaceData?.pastoralFiles?.length && (
                          <a
                            href="https://classroom.google.com/"
                            target="_blank"
                            rel="noreferrer"
                            className={`px-2.5 py-1 rounded-lg border font-semibold ${subtleSurface}`}
                          >
                            Abrir Google Classroom ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-200/70 dark:border-white/10 text-xs">
                <a
                  href="https://drive.google.com/"
                  target="_blank"
                  rel="noreferrer"
                  className={`flex-1 flex items-center justify-center gap-1.5 font-semibold py-2 rounded-xl border hover:border-[#6D4C3D] transition ${subtleSurface}`}
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
                  <span>Drive</span>
                </a>
                <a
                  href="https://classroom.google.com/"
                  target="_blank"
                  rel="noreferrer"
                  className={`flex-1 flex items-center justify-center gap-1.5 font-semibold py-2 rounded-xl border hover:border-[#6D4C3D] transition ${subtleSurface}`}
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Classroom</span>
                </a>
              </div>
            </div>

            {/* WIDGET 3: PULSO DEL CLAUSTRO (AVISOS OS AUTENTICADOS) */}
            <div className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between ${surface}`}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <h2 className="font-bold text-sm">Pulso del Claustro</h2>
                  </div>
                  {osUser && (
                    <button
                      onClick={() => setShowNoticeForm((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#6D4C3D] text-white cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Aviso</span>
                    </button>
                  )}
                </div>

                {showNoticeForm && osUser && (
                  <form onSubmit={handlePublishNotice} className={`p-3 rounded-xl border mb-3 space-y-2 ${subtleSurface}`}>
                    <input
                      type="text"
                      required
                      placeholder="Título..."
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-[#0C0F14]"
                    />
                    <textarea
                      required
                      rows={2}
                      placeholder="Mensaje para el claustro..."
                      value={noticeBody}
                      onChange={(e) => setNoticeBody(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-[#0C0F14]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={noticeStage}
                        onChange={(e) => setNoticeStage(e.target.value)}
                        className="text-[11px] px-2 py-1 rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-[#0C0F14]"
                      >
                        <option value="all">EI y EP</option>
                        <option value="Infantil">Solo Infantil</option>
                        <option value="Primaria">Solo Primaria</option>
                      </select>
                      <button
                        type="submit"
                        disabled={savingNotice}
                        className="text-xs font-bold px-3 py-1 rounded-lg bg-[#6D4C3D] text-white cursor-pointer disabled:opacity-60"
                      >
                        {savingNotice ? 'Guardando...' : 'Publicar'}
                      </button>
                    </div>
                  </form>
                )}

                {!osUser ? (
                  <div className={`p-4 rounded-xl border text-xs opacity-75 ${subtleSurface}`}>
                    Tablón privado cifrado en Supabase. Inicia sesión con tu cuenta institucional para leer y publicar avisos internos.
                  </div>
                ) : notices.length === 0 ? (
                  <div className={`p-4 rounded-xl border text-xs opacity-70 ${subtleSurface}`}>
                    Todo tranquilo hoy. Pulsa <strong>+ Aviso</strong> para publicar una nota al claustro de Infantil y Primaria.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {notices.slice(0, 4).map((n) => (
                      <div key={n.id} className={`p-2.5 rounded-xl border text-xs ${subtleSurface}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold truncate">{n.title}</span>
                          <span className="text-[10px] opacity-60 shrink-0">{n.author_name.split(' ')[0]}</span>
                        </div>
                        <p className="opacity-75 mt-0.5 line-clamp-2">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-stone-200/70 dark:border-white/10 flex items-center justify-between text-xs">
                <span className="opacity-70">Protocolo de patios hoy:</span>
                <button
                  onClick={onToggleRainMode}
                  className={`font-bold px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    rainModeToday
                      ? 'bg-sky-600 text-white'
                      : 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {rainModeToday ? '🌧️ Modo Lluvia' : '☀️ Normal'}
                </button>
              </div>
            </div>
          </section>

          {/* LAUNCHPAD UNIFICADO DE LAS 24 APPS DEL COLEGIO */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>
                  Ecosistema de Aplicaciones
                </h2>
                <p className="text-xs opacity-65">
                  Haz clic en cualquier app para abrirla directamente dentro de San Buenaventura OS.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setSelectedDomain('all')}
                  className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                    selectedDomain === 'all'
                      ? 'bg-[#6D4C3D] text-white border-[#6D4C3D]'
                      : `${surface} opacity-80 hover:opacity-100`
                  }`}
                >
                  Todas ({filterAppsForUser(osUser).length})
                </button>
                {OS_DOMAINS.map((dom) => (
                  <button
                    key={dom.id}
                    onClick={() => setSelectedDomain(dom.id)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                      selectedDomain === dom.id
                        ? 'bg-[#6D4C3D] text-white border-[#6D4C3D]'
                        : `${surface} opacity-80 hover:opacity-100`
                    }`}
                  >
                    {dom.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {visibleApps.map((app) => {
                const isOpen = openWindows.some((w) => w.id === app.id);
                return (
                  <button
                    key={app.id}
                    onClick={() => openAppInOs(app)}
                    className={`group text-left p-4 rounded-2xl border shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-start gap-3.5 ${surface}`}
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform ${app.tint}`}
                    >
                      <AppIcon name={app.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-sm truncate leading-tight">
                          {app.name}
                        </span>
                        {isOpen && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Abierta en el Dock" />
                        )}
                      </div>
                      <p className="text-xs opacity-65 mt-1 line-clamp-2 leading-relaxed">
                        {app.description}
                      </p>
                      <div className="flex items-center gap-1.5 mt-2">
                        {app.ssoReady && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                            <KeyRound className="w-2.5 h-2.5" />
                            SSO sin contraseña
                          </span>
                        )}
                        {!app.ssoReady && app.badge && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-500/10 opacity-75">
                            {app.badge}
                          </span>
                        )}
                        {!app.embeddable && (
                          <ExternalLink className="w-3 h-3 opacity-40 ml-auto" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      )}

      {/* ====================================================================
          4. DOCK INFERIOR FLOTANTE ESTILO OS (SIEMPRE VISIBLE)
      ==================================================================== */}
      <nav
        aria-label="Dock de San Buenaventura OS"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw]"
      >
        <div
          className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-2xl border shadow-2xl backdrop-blur-xl overflow-x-auto ${
            isDark
              ? 'bg-[#141821]/90 border-white/15'
              : 'bg-white/90 border-stone-300/80'
          }`}
        >
          {/* Botón Escritorio */}
          <button
            onClick={() => setActiveWindowId(null)}
            className={`relative flex flex-col items-center justify-center w-11 h-11 rounded-xl transition hover:-translate-y-1 cursor-pointer shrink-0 ${
              !activeWindow
                ? 'bg-[#6D4C3D] text-white shadow-md'
                : 'bg-stone-200/70 dark:bg-white/10 hover:bg-stone-300/70'
            }`}
            title="Escritorio San Buenaventura OS"
          >
            <Home className="w-5 h-5" />
          </button>

          <div className="w-px h-7 bg-stone-300/70 dark:bg-white/15 mx-0.5 shrink-0" />

          {/* Apps ancladas en el Dock */}
          {dockApps.map((app) => {
            const win = openWindows.find((w) => w.id === app.id);
            const isActive = activeWindowId === app.id && win && !win.minimized;
            return (
              <button
                key={app.id}
                onClick={() => openAppInOs(app)}
                className={`relative flex items-center justify-center w-11 h-11 rounded-xl transition hover:-translate-y-1.5 cursor-pointer shrink-0 shadow-sm ${app.tint} ${
                  isActive ? 'ring-2 ring-offset-2 ring-[#6D4C3D] dark:ring-offset-[#141821]' : ''
                }`}
                title={`${app.name}${app.ssoReady ? ' (SSO 1 clic)' : ''}`}
              >
                <AppIcon name={app.icon} className="w-5 h-5" />
                {win && (
                  <span className="absolute -bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#6D4C3D] dark:bg-amber-400" />
                )}
              </button>
            );
          })}

          {/* Ventanas adicionales abiertas dinámicamente */}
          {openWindows
            .filter((w) => !dockApps.some((d) => d.id === w.id))
            .map((win) => (
              <button
                key={win.id}
                onClick={() => {
                  setOpenWindows((prev) =>
                    prev.map((w) => (w.id === win.id ? { ...w, minimized: false } : w))
                  );
                  setActiveWindowId(win.id);
                }}
                className={`relative flex items-center justify-center w-11 h-11 rounded-xl transition hover:-translate-y-1.5 cursor-pointer shrink-0 shadow-sm ${win.app.tint}`}
                title={win.app.name}
              >
                <AppIcon name={win.app.icon} className="w-5 h-5" />
                <span className="absolute -bottom-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </button>
            ))}

          <div className="w-px h-7 bg-stone-300/70 dark:bg-white/15 mx-0.5 shrink-0" />

          {/* Herramientas nativas del centro en el Dock */}
          <button
            onClick={onOpenRadar}
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 hover:-translate-y-1 transition cursor-pointer shrink-0"
            title="Radar de 27 Aulas y Horarios"
          >
            <Radio className="w-5 h-5" />
          </button>
          <button
            onClick={onOpenClassroomKit}
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-amber-600/15 text-amber-700 dark:text-amber-300 hover:-translate-y-1 transition cursor-pointer shrink-0"
            title="Kit de Aula & Pizarra Digital"
          >
            <Presentation className="w-5 h-5" />
          </button>
          <button
            onClick={() => setSpotlightOpen(true)}
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:-translate-y-1 transition cursor-pointer shrink-0"
            title="Buscador Universal Spotlight (⌘K)"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      </nav>

      {/* ====================================================================
          5. SPOTLIGHT GLOBAL (⌘K) — APPS + 38 DOCENTES + 27 AULAS
      ==================================================================== */}
      {spotlightOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setSpotlightOpen(false)}
        >
          <div
            className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${surface}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-stone-200 dark:border-white/10">
              <Search className="w-5 h-5 text-[#6D4C3D] dark:text-[#E2BFA9]" />
              <input
                ref={spotlightInputRef}
                type="text"
                value={spotlightQuery}
                onChange={(e) => setSpotlightQuery(e.target.value)}
                placeholder="Abrir app, buscar profesor (ej. Elena, Bea) o aula (ej. 6ºEP-B)..."
                className="flex-1 bg-transparent outline-none text-sm font-medium"
              />
              <button
                onClick={() => setSpotlightOpen(false)}
                className="text-xs px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {spotlightResults.apps.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-55 px-2 mb-1.5">
                    Aplicaciones del OS
                  </p>
                  <div className="space-y-1">
                    {spotlightResults.apps.map((app) => (
                      <button
                        key={app.id}
                        onClick={() => openAppInOs(app)}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${app.tint}`}>
                          <AppIcon name={app.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs">{app.name}</div>
                          <div className="text-[11px] opacity-65 truncate">{app.description}</div>
                        </div>
                        {app.ssoReady && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                            SSO
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {spotlightResults.teachers.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-55 px-2 mb-1.5">
                    Claustro (Infantil y Primaria)
                  </p>
                  <div className="space-y-1">
                    {spotlightResults.teachers.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setSpotlightOpen(false);
                          onOpenTeacherSchedule?.(t.id);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition text-left cursor-pointer"
                      >
                        <div>
                          <div className="font-bold text-xs">{t.name}</div>
                          <div className="text-[11px] opacity-65">{t.dept} · {t.email}</div>
                        </div>
                        <span className="text-[10px] font-semibold opacity-60">Ver horario →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {spotlightResults.rooms.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-55 px-2 mb-1.5">
                    Aulas en Radar
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-2">
                    {spotlightResults.rooms.map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          setSpotlightOpen(false);
                          onOpenClassroomView?.(r);
                        }}
                        className={`text-xs font-bold px-3 py-1.5 rounded-xl border hover:border-[#6D4C3D] cursor-pointer ${subtleSurface}`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
