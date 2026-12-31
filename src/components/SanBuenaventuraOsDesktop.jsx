import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  CloudRain,
  Calendar as CalendarIcon,
  BookOpen,
  FolderOpen,
  Plus,
  X,
  ExternalLink,
  RefreshCw,
  KeyRound,
  ShieldCheck,
  LogOut,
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
  Compass,
  Shield,
  Zap,
  FileText,
  FileSpreadsheet,
  Award,
  Target,
  DoorOpen,
  Shirt,
  Sun,
  Globe,
  ArrowLeftRight,
  Radio,
  Presentation,
  ChevronLeft,
  ChevronRight,
  Lock,
  CheckCircle2,
  AlertCircle,
  Maximize2,
  Minimize2,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import {
  signInWithSchoolGoogle,
  signOutSchool,
  resolveOsUser,
  consumeOAuthErrorFromUrl,
  getSsoLaunchUrl,
} from '../services/osAuth';
import {
  OS_DOMAINS,
  OS_APPS_CATALOG,
  GOOGLE_WORKSPACE_APPS,
  filterAppsForUser,
} from '../data/osAppsCatalog';
import {
  GoogleGLogo,
  GmailDockIcon,
  DriveDockIcon,
  ClassroomDockIcon,
  CalendarDockIcon,
  DocsDockIcon,
  LaunchpadDockIcon,
  DriveFoldersDockIcon,
} from './OsWorkspaceIcons';
import { SCHOOL_TEACHERS } from '../data/schoolSchedules';

// Cool, serene macOS wallpapers (ZERO brown!)
const WALLPAPERS = {
  arctic: {
    id: 'arctic',
    name: 'Brisa Ártica',
    dark: false,
    style: {
      background:
        'radial-gradient(95% 85% at 12% 10%, rgba(214, 232, 255, 0.85) 0%, rgba(214, 232, 255, 0) 58%), radial-gradient(90% 80% at 88% 14%, rgba(224, 238, 255, 0.9) 0%, rgba(224, 238, 255, 0) 55%), radial-gradient(95% 85% at 70% 90%, rgba(216, 241, 248, 0.75) 0%, rgba(216, 241, 248, 0) 58%), linear-gradient(135deg, #EEF4FB 0%, #F5F8FC 48%, #E7EFF9 100%)',
    },
  },
  polar: {
    id: 'polar',
    name: 'Niebla Polar',
    dark: false,
    style: {
      background:
        'radial-gradient(90% 80% at 20% 15%, rgba(226, 232, 240, 0.8) 0%, rgba(226, 232, 240, 0) 60%), radial-gradient(85% 80% at 85% 85%, rgba(219, 234, 254, 0.65) 0%, rgba(219, 234, 254, 0) 55%), linear-gradient(135deg, #F3F6FA 0%, #FAFBFD 50%, #ECF1F7 100%)',
    },
  },
  nordic: {
    id: 'nordic',
    name: 'Salvia Nórdica',
    dark: false,
    style: {
      background:
        'radial-gradient(90% 85% at 14% 16%, rgba(209, 242, 235, 0.72) 0%, rgba(209, 242, 235, 0) 58%), radial-gradient(90% 80% at 88% 20%, rgba(219, 234, 254, 0.8) 0%, rgba(219, 234, 254, 0) 56%), linear-gradient(135deg, #EDF6F6 0%, #F5FAFA 50%, #E7F0F8 100%)',
    },
  },
  midnight: {
    id: 'midnight',
    name: 'Noche Alpina',
    dark: true,
    style: {
      background:
        'radial-gradient(90% 80% at 18% 15%, rgba(30, 64, 124, 0.42) 0%, rgba(15, 23, 42, 0) 58%), radial-gradient(85% 85% at 85% 82%, rgba(20, 83, 116, 0.35) 0%, rgba(15, 23, 42, 0) 58%), linear-gradient(135deg, #0B1220 0%, #101A2D 52%, #0A101D 100%)',
    },
  },
};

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
  Compass,
  Sparkles,
  Shield,
  Zap,
  FileText,
  FileSpreadsheet,
  Award,
  Target,
  DoorOpen,
  BookOpen,
  Shirt,
  Sun,
  Clock,
  FolderOpen,
  Globe,
  ArrowLeftRight,
  Radio,
  Presentation,
};

function SquircleAppIcon({ app, size = 'desktop' }) {
  const boxClass =
    size === 'dock'
      ? 'w-11 h-11 rounded-[13px]'
      : size === 'small'
        ? 'w-8 h-8 rounded-[10px]'
        : 'w-[60px] h-[60px] rounded-[16px]';

  const iconClass =
    size === 'dock' ? 'w-5 h-5' : size === 'small' ? 'w-4 h-4' : 'w-7 h-7';

  if (app.icon === 'SixtyCrest') {
    return (
      <div
        className={`${boxClass} ${app.squircle} shadow-[0_8px_18px_-4px_rgba(15,23,42,0.14),inset_0_1px_1px_rgba(255,255,255,0.9)] flex flex-col items-center justify-center select-none`}
      >
        <span
          className={`font-extrabold tracking-tight leading-none text-amber-600 ${
            size === 'dock' ? 'text-base' : size === 'small' ? 'text-xs' : 'text-[21px]'
          }`}
        >
          60
        </span>
        {size === 'desktop' && (
          <span className="text-[7px] font-bold uppercase tracking-[0.16em] text-amber-700/80 mt-0.5">
            Años
          </span>
        )}
      </div>
    );
  }

  const Comp = ICON_MAP[app.icon] || Sparkles;
  return (
    <div
      className={`${boxClass} ${app.squircle} shadow-[0_10px_20px_-6px_rgba(15,23,42,0.24),inset_0_1px_1px_rgba(255,255,255,0.42)] flex items-center justify-center select-none`}
    >
      <Comp className={iconClass} strokeWidth={1.9} />
    </div>
  );
}

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function toDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function SanBuenaventuraOsDesktop({
  myTeacherId,
  onSelectTeacherId,
  onUserResolved,
  weeklyPlans = [],
  rainModeToday = false,
  onToggleRainMode,
  onOpenRainProtocol,
  onRadarSlotRef,
  onAulaSlotRef,
  onSwitchToClassic,
}) {
  // Wallpaper & Lock Screen state
  const [wallpaperId, setWallpaperId] = useState(
    () => localStorage.getItem('sb_os_wallpaper') || 'arctic'
  );
  const wallpaper = WALLPAPERS[wallpaperId] || WALLPAPERS.arctic;
  const isDarkWall = wallpaper.dark;

  const [osUser, setOsUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(() => consumeOAuthErrorFromUrl() || '');
  const [guestUnlocked, setGuestUnlocked] = useState(() => {
    return localStorage.getItem('sb_os_preview_unlocked') !== 'false';
  });

  // Top bar menus & overlays
  const [now, setNow] = useState(() => new Date());
  const [wallpaperMenuOpen, setWallpaperMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [launchpadOpen, setLaunchpadOpen] = useState(false);
  const [launchpadDomain, setLaunchpadDomain] = useState('all');
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [toast, setToast] = useState('');
  const spotlightRef = useRef(null);

  // Floating/Maximizable macOS Windows
  // Window item: { id, type: 'url' | 'radar' | 'aula' | 'folders', app, url, ssoMode, minimized, maximized, reloadKey }
  const [windows, setWindows] = useState([]);
  const [focusedWindowId, setFocusedWindowId] = useState(null);

  // Live iOS Widget Data (Activities separated from Substitutions!)
  const [calendarFeed, setCalendarFeed] = useState({ activities: [], substitutions: [] });
  const [viewMonthDate, setViewMonthDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState(null);

  // Custom Weekly Highlights (editable directly by user on the Weekly Widget!)
  const [customWeekItems, setCustomWeekItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sb_os_custom_week_items') || 'null');
      if (Array.isArray(saved)) return saved;
    } catch {
      // ignore
    }
    return [];
  });
  const [addingWeekItem, setAddingWeekItem] = useState(false);
  const [newWeekTime, setNewWeekTime] = useState('09:00');
  const [newWeekText, setNewWeekText] = useState('');

  // Clock tick
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  // Spotlight Cmd+K
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((v) => !v);
        setLaunchpadOpen(false);
      } else if (e.key === 'Escape') {
        setSpotlightOpen(false);
        setLaunchpadOpen(false);
        setWallpaperMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (spotlightOpen) setTimeout(() => spotlightRef.current?.focus(), 40);
    else setSpotlightQuery('');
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
  }, []);

  // Fetch live Calendar & Substitutions feed
  useEffect(() => {
    let active = true;
    fetch('/api/calendar/widgets')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) {
          setCalendarFeed({
            activities: data.activities || [],
            substitutions: data.substitutions || [],
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3400);
  };

  const handleSelectWallpaper = (id) => {
    setWallpaperId(id);
    localStorage.setItem('sb_os_wallpaper', id);
    setWallpaperMenuOpen(false);
  };

  const activeTeacher = useMemo(() => {
    const id = osUser?.teacherId || myTeacherId;
    return SCHOOL_TEACHERS.find((t) => t.id === id) || null;
  }, [osUser?.teacherId, myTeacherId]);

  const userDisplayName = useMemo(() => {
    if (osUser?.name) {
      const parts = osUser.name.split(' ');
      return parts.slice(0, 2).join(' ');
    }
    if (activeTeacher?.name) {
      return activeTeacher.name.split(' ').slice(0, 2).join(' ');
    }
    return 'Claustro';
  }, [osUser, activeTeacher]);

  // 12 Primary Desktop Icons (4x3 grid exactly like Boceto 1)
  const desktopApps = useMemo(
    () =>
      filterAppsForUser(osUser, true)
        .filter((a) => a.onDesktop)
        .sort((a, b) => (a.desktopOrder || 99) - (b.desktopOrder || 99)),
    [osUser]
  );

  const driveDocsApps = useMemo(
    () => OS_APPS_CATALOG.filter((a) => a.domain === 'docs'),
    []
  );

  // Open an app inside a macOS floating window (or new tab if external-only like Drive/Educamos)
  const openAppWindow = async (app) => {
    if (!app) return;
    setLaunchpadOpen(false);
    setSpotlightOpen(false);

    const { url, mode } = await getSsoLaunchUrl(app, osUser);
    if (!url) return;

    if (!app.embeddable) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    if (mode === 'sso') {
      showToast(`${app.name} · Sesión SSO conectada`);
    }

    setWindows((prev) => {
      const exists = prev.find((w) => w.id === app.id);
      if (exists) {
        return prev.map((w) =>
          w.id === app.id ? { ...w, url, ssoMode: mode, minimized: false } : w
        );
      }
      return [
        ...prev,
        {
          id: app.id,
          type: 'url',
          app,
          url,
          ssoMode: mode,
          minimized: false,
          maximized: false,
          reloadKey: 0,
        },
      ];
    });
    setFocusedWindowId(app.id);
  };

  // Open built-in native OS windows (Radar 27, Kit de Aula, or Official Drive Folders)
  const openSystemWindow = (sysId) => {
    setLaunchpadOpen(false);
    setSpotlightOpen(false);

    const metaMap = {
      radar: {
        id: 'sys-radar',
        type: 'radar',
        app: {
          id: 'sys-radar',
          name: 'Horarios, Radar 27 Aulas y Sustituciones',
          icon: 'Radio',
          squircle: 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white',
        },
      },
      aula: {
        id: 'sys-aula',
        type: 'aula',
        app: {
          id: 'sys-aula',
          name: 'Kit de Aula y Pizarra Digital',
          icon: 'Presentation',
          squircle: 'bg-gradient-to-b from-[#60A5FA] to-[#2563EB] text-white',
        },
      },
      folders: {
        id: 'sys-folders',
        type: 'folders',
        app: {
          id: 'sys-folders',
          name: 'Carpetas Oficiales de Google Drive y Sites',
          icon: 'FolderOpen',
          squircle: 'bg-gradient-to-b from-[#64B5F6] to-[#1E88E5] text-white',
        },
      },
    };

    const target = metaMap[sysId];
    if (!target) return;

    setWindows((prev) => {
      const exists = prev.find((w) => w.id === target.id);
      if (exists) {
        return prev.map((w) => (w.id === target.id ? { ...w, minimized: false } : w));
      }
      return [
        ...prev,
        {
          ...target,
          url: '',
          ssoMode: 'native',
          minimized: false,
          maximized: false,
          reloadKey: 0,
        },
      ];
    });
    setFocusedWindowId(target.id);
  };

  const closeWindow = (id) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
    if (focusedWindowId === id) {
      const remaining = windows.filter((w) => w.id !== id && !w.minimized);
      setFocusedWindowId(remaining.length ? remaining[remaining.length - 1].id : null);
    }
  };

  const minimizeWindow = (id) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
    if (focusedWindowId === id) setFocusedWindowId(null);
  };

  const toggleMaximizeWindow = (id) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w))
    );
  };

  const activeWindow = useMemo(
    () => windows.find((w) => w.id === focusedWindowId && !w.minimized) || null,
    [windows, focusedWindowId]
  );

  // Open Google Workspace directly into the teacher's @sanbuenaventura.org account
  const openGoogleWorkspaceApp = (gws) => {
    const email = osUser?.email || activeTeacher?.email || '';
    const url = new URL(gws.baseUrl);
    if (email) url.searchParams.set('authuser', email);
    window.open(url.toString(), '_blank', 'noopener,noreferrer');
  };

  // =========================================================================
  // WIDGET 1 DATA: MINIMALIST MONTHLY DOT CALENDAR (ONLY ACTIVITIES & TRIPS)
  // =========================================================================
  const todayKey = useMemo(() => toDateKey(now), [now]);

  const activitiesByDate = useMemo(() => {
    const map = {};
    for (const act of calendarFeed.activities) {
      if (!map[act.dateKey]) map[act.dateKey] = [];
      map[act.dateKey].push(act);
    }
    return map;
  }, [calendarFeed.activities]);

  const monthGrid = useMemo(() => {
    const year = viewMonthDate.getFullYear();
    const month = viewMonthDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        day,
        dateKey,
        isToday: dateKey === todayKey,
        events: activitiesByDate[dateKey] || [],
      });
    }
    return {
      monthLabel: MONTH_NAMES_ES[month],
      year,
      cells,
    };
  }, [viewMonthDate, todayKey, activitiesByDate]);

  const selectedDayEvents = useMemo(
    () => (selectedDateKey ? activitiesByDate[selectedDateKey] || [] : []),
    [selectedDateKey, activitiesByDate]
  );

  // =========================================================================
  // WIDGET 2 DATA: ACTIVIDADES DE LA SEMANA (CLEAN 3-4 LINES)
  // =========================================================================
  const weeklyActivitiesList = useMemo(() => {
    // 1. Custom items added directly on the desktop widget
    const custom = customWeekItems.map((it) => ({
      id: it.id,
      time: it.time || 'Semana',
      title: it.text,
      isCustom: true,
    }));

    // 2. Live Google Calendar Activities in current 7-day window (or next upcoming if holiday)
    const startWindow = new Date(now);
    startWindow.setHours(0, 0, 0, 0);
    const startKey = toDateKey(startWindow);
    const endWindow = new Date(startWindow);
    endWindow.setDate(endWindow.getDate() + 7);
    const endKey = toDateKey(endWindow);

    let weekCal = calendarFeed.activities.filter(
      (a) => a.dateKey >= startKey && a.dateKey <= endKey
    );

    let isUpcomingFallback = false;
    if (weekCal.length === 0 && custom.length === 0) {
      weekCal = calendarFeed.activities.filter((a) => a.dateKey >= startKey).slice(0, 4);
      isUpcomingFallback = weekCal.length > 0;
    }

    const mappedCal = weekCal.slice(0, 4).map((a) => {
      const [, m, d] = a.dateKey.split('-');
      const shortDate = `${Number(d)}/${Number(m)}`;
      return {
        id: a.id,
        time: a.time && a.time !== '00:00' ? a.time : shortDate,
        title: a.title,
        sub: isUpcomingFallback ? shortDate : '',
      };
    });

    // 3. Fallback to portal's active weekly plan items if calendar is empty
    if (custom.length === 0 && mappedCal.length === 0 && weeklyPlans.length > 0) {
      const plan = weeklyPlans.find((p) => p.isCurrent) || weeklyPlans[0];
      const flat = (plan?.days || [])
        .flatMap((d) =>
          (d.items || []).map((it, idx) => ({
            id: `wp-${d.day}-${idx}`,
            time: d.day.slice(0, 3),
            title: typeof it === 'string' ? it : it.text || '',
          }))
        )
        .filter((x) => x.title)
        .slice(0, 3);
      return { items: flat, isUpcomingFallback: false };
    }

    return {
      items: [...custom, ...mappedCal].slice(0, 4),
      isUpcomingFallback,
    };
  }, [customWeekItems, calendarFeed.activities, now, weeklyPlans]);

  const handleAddCustomWeekItem = (e) => {
    e.preventDefault();
    if (!newWeekText.trim()) return;
    const next = [
      { id: `cw-${Date.now()}`, time: newWeekTime.trim() || 'Hoy', text: newWeekText.trim() },
      ...customWeekItems,
    ];
    setCustomWeekItems(next);
    localStorage.setItem('sb_os_custom_week_items', JSON.stringify(next));
    setNewWeekText('');
    setAddingWeekItem(false);
  };

  const handleRemoveCustomWeekItem = (id) => {
    const next = customWeekItems.filter((x) => x.id !== id);
    setCustomWeekItems(next);
    localStorage.setItem('sb_os_custom_week_items', JSON.stringify(next));
  };

  // =========================================================================
  // WIDGET 3 DATA: SUSTITUCIONES HOY (SEPARATE FROM CALENDAR!)
  // =========================================================================
  const todaySubstitutions = useMemo(() => {
    const todaySubs = calendarFeed.substitutions.filter((s) => s.dateKey === todayKey);
    if (todaySubs.length > 0) {
      return { items: todaySubs.slice(0, 4), isUpcoming: false };
    }
    const upcoming = calendarFeed.substitutions
      .filter((s) => s.dateKey > todayKey)
      .slice(0, 3);
    return { items: upcoming, isUpcoming: true };
  }, [calendarFeed.substitutions, todayKey]);

  // Spotlight search results
  const spotlightMatches = useMemo(() => {
    const q = spotlightQuery.trim().toLowerCase();
    return filterAppsForUser(osUser, true)
      .filter(
        (a) =>
          !q ||
          a.name.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [spotlightQuery, osUser]);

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
  // LOCK SCREEN (@sanbuenaventura.org GATE)
  // =========================================================================
  const isLocked = !osUser && !guestUnlocked;

  if (isLocked) {
    return (
      <div
        style={wallpaper.style}
        className={`h-dvh w-screen overflow-hidden flex flex-col items-center justify-between py-14 px-4 select-none ${
          isDarkWall ? 'text-white' : 'text-slate-800'
        }`}
      >
        {/* Lock screen clock */}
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

        {/* Center Sign-In Glass Card */}
        <div
          className={`w-full max-w-sm rounded-3xl p-7 backdrop-blur-2xl border shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] text-center space-y-5 ${
            isDarkWall
              ? 'bg-slate-900/65 border-white/15 text-white'
              : 'bg-white/75 border-white/90 text-slate-900'
          }`}
        >
          <div className="w-16 h-16 mx-auto rounded-[20px] bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white shadow-[0_12px_26px_-6px_rgba(37,99,235,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] flex items-center justify-center">
            <GraduationCap className="w-8 h-8 text-white" strokeWidth={1.8} />
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-tight">San Buenaventura OS</h1>
            <p className="text-xs opacity-65 mt-1">
              Escritorio docente · Educación Infantil y Primaria
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-[11.5px] text-rose-700 dark:text-rose-200 text-left">
              {authError}
            </div>
          )}

          <div className="space-y-2.5">
            <button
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
              onClick={() => {
                setGuestUnlocked(true);
                localStorage.setItem('sb_os_preview_unlocked', 'true');
              }}
              className="w-full py-2 px-4 rounded-xl text-xs font-medium opacity-65 hover:opacity-100 transition cursor-pointer"
            >
              Abrir vista previa del escritorio →
            </button>
          </div>
        </div>

        <div className="text-[11px] font-medium opacity-55">
          Colegio San Buenaventura · Acceso protegido por Google Workspace
        </div>
      </div>
    );
  }

  // Glass surface tokens
  const widgetGlass = isDarkWall
    ? 'bg-slate-900/60 border-white/12 text-slate-100 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.45)]'
    : 'bg-white/72 border-white/85 text-slate-800 shadow-[0_12px_32px_-10px_rgba(15,23,42,0.09),0_2px_6px_rgba(15,23,42,0.03)]';

  const popoverGlass = isDarkWall
    ? 'bg-slate-900/95 border-white/15 text-slate-100 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.65)]'
    : 'bg-white/96 border-slate-200/90 text-slate-800 shadow-[0_20px_45px_-10px_rgba(15,23,42,0.18)]';

  const menuBarGlass = isDarkWall
    ? 'bg-slate-950/55 border-white/10 text-slate-100'
    : 'bg-white/62 border-white/75 text-slate-800';

  const dockGlass = isDarkWall
    ? 'bg-slate-900/60 border-white/15 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6)]'
    : 'bg-white/65 border-white/85 shadow-[0_18px_42px_-10px_rgba(15,23,42,0.16),0_2px_8px_rgba(15,23,42,0.05)]';

  return (
    <div
      style={wallpaper.style}
      className={`h-dvh w-screen overflow-hidden flex flex-col justify-between relative select-none transition-colors duration-300 ${
        isDarkWall ? 'text-slate-100' : 'text-slate-800'
      }`}
      onClick={() => {
        setWallpaperMenuOpen(false);
        setProfileMenuOpen(false);
      }}
    >
      {/* ====================================================================
          1. BARRA DE MENÚ SUPERIOR ESTILO macOS (28-32px TRANSLÚCIDA)
      ==================================================================== */}
      <header
        className={`h-8 px-3.5 flex items-center justify-between gap-4 backdrop-blur-2xl border-b text-[12px] z-30 shrink-0 ${menuBarGlass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left macOS Menus */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={() => {
              setFocusedWindowId(null);
              setLaunchpadOpen(false);
            }}
            className="flex items-center gap-2 font-bold tracking-[-0.01em] cursor-pointer"
          >
            <span className="w-4 h-4 rounded-[5px] bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white text-[10px] font-bold flex items-center justify-center shadow-2xs">
              SB
            </span>
            <span className="truncate">San Buenaventura OS</span>
          </button>

          <nav className="hidden sm:flex items-center gap-1 font-medium opacity-85">
            <button
              onClick={() => setLaunchpadOpen((v) => !v)}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Aplicaciones
            </button>
            <button
              onClick={() => openSystemWindow('radar')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Horarios y Radar
            </button>
            <button
              onClick={() => openSystemWindow('aula')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Kit de Aula
            </button>
            <button
              onClick={() => openSystemWindow('folders')}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Carpetas Drive
            </button>

            {/* Wallpaper selector */}
            <div className="relative">
              <button
                onClick={() => {
                  setWallpaperMenuOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer inline-flex items-center gap-1"
              >
                <ImageIcon className="w-3 h-3 opacity-70" />
                <span>Fondo</span>
              </button>

              {wallpaperMenuOpen && (
                <div
                  className={`absolute left-0 mt-1.5 w-44 p-1.5 rounded-2xl backdrop-blur-2xl border z-50 ${popoverGlass}`}
                >
                  {Object.values(WALLPAPERS).map((wp) => (
                    <button
                      key={wp.id}
                      onClick={() => handleSelectWallpaper(wp.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                        wallpaperId === wp.id
                          ? 'bg-[#007AFF] text-white'
                          : 'hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{wp.name}</span>
                      {wallpaperId === wp.id && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right macOS Status & Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Minimal Search Pill */}
          <button
            onClick={() => setSpotlightOpen(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${
              isDarkWall
                ? 'bg-white/10 border-white/10 hover:bg-white/15 text-slate-200'
                : 'bg-black/[0.04] border-black/[0.06] hover:bg-black/[0.07] text-slate-600'
            }`}
          >
            <Search className="w-3 h-3 opacity-70" />
            <span className="hidden md:inline">Buscar</span>
            <span className="font-mono text-[10px] opacity-60">⌘K</span>
          </button>

          {/* Subtle Rain Mode Status Icon */}
          <button
            onClick={onToggleRainMode}
            onContextMenu={(e) => {
              e.preventDefault();
              onOpenRainProtocol?.();
            }}
            title={
              rainModeToday
                ? 'Modo Lluvia ACTIVO (clic para desactivar)'
                : 'Activar Modo Lluvia'
            }
            className={`p-1 rounded-md transition cursor-pointer ${
              rainModeToday
                ? 'bg-[#007AFF] text-white'
                : 'opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" />
          </button>

          {/* User Pill + Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setProfileMenuOpen((v) => !v);
                setWallpaperMenuOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11.5px] font-semibold transition cursor-pointer ${
                isDarkWall ? 'hover:bg-white/10' : 'hover:bg-black/5'
              }`}
            >
              {osUser?.avatarUrl ? (
                <img
                  src={osUser.avatarUrl}
                  alt={userDisplayName}
                  className="w-4 h-4 rounded-full object-cover"
                />
              ) : (
                <span className="w-4 h-4 rounded-full bg-[#007AFF] text-white text-[9.5px] font-bold flex items-center justify-center">
                  {userDisplayName[0]}
                </span>
              )}
              <span className="max-w-[110px] truncate">{userDisplayName}</span>
            </button>

            {profileMenuOpen && (
              <div
                className={`absolute right-0 mt-1.5 w-64 p-3 rounded-2xl backdrop-blur-2xl border z-50 space-y-2.5 ${popoverGlass}`}
              >
                <div className="pb-2 border-b border-black/5 dark:border-white/10">
                  <div className="font-bold text-xs truncate">
                    {osUser ? osUser.name : activeTeacher?.name || 'Vista previa docente'}
                  </div>
                  <div className="text-[11px] opacity-65 leading-snug mt-0.5">
                    {osUser
                      ? `${osUser.email} · ${osUser.roleLabel}`
                      : 'Conecta @sanbuenaventura.org para SSO automático'}
                  </div>
                </div>

                {!osUser && (
                  <>
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        signInWithSchoolGoogle().catch((e) => setAuthError(e.message));
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#007AFF] hover:bg-blue-600 text-white font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <GoogleGLogo className="w-3.5 h-3.5 bg-white rounded-full p-0.5" />
                      <span>Iniciar sesión con Google</span>
                    </button>

                    <div>
                      <label className="text-[10px] font-semibold uppercase tracking-wider opacity-60 block mb-1">
                        Simular perfil docente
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
                  </>
                )}

                <div className="pt-1 border-t border-black/5 dark:border-white/10 flex flex-col gap-1 text-xs">
                  {rainModeToday && (
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenRainProtocol?.();
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      Ver distribución de Lluvia
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSwitchToClassic?.();
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer opacity-75"
                  >
                    Abrir Portal clásico anterior
                  </button>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      if (osUser) {
                        signOutSchool();
                      }
                      setGuestUnlocked(false);
                      localStorage.setItem('sb_os_preview_unlocked', 'false');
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

          {/* Clock */}
          <span className="font-medium capitalize tabular-nums opacity-90">
            {formattedBarDate} &nbsp;{formattedClock}
          </span>
        </div>
      </header>

      {/* Toast & Auth Diagnostic Banner */}
      {(toast || authError) && (
        <div className="fixed top-11 right-4 z-50 max-w-sm space-y-2">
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
              <button onClick={() => setAuthError('')} className="ml-1 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          2. ÁREA CENTRAL DEL ESCRITORIO: ICONOS A LA IZQUIERDA + WIDGETS iOS A LA DERECHA
      ==================================================================== */}
      <main className="flex-1 min-h-0 w-full max-w-[1540px] mx-auto px-5 sm:px-9 pt-6 pb-24 flex flex-col lg:flex-row items-start justify-between gap-8 overflow-y-auto lg:overflow-hidden">
        {/* IZQUIERDA: CUADRÍCULA LIMPIA 4x3 DE ICONOS macOS (COMO BOCETO 1) */}
        <section
          aria-label="Aplicaciones del Escritorio"
          className="grid grid-cols-3 sm:grid-cols-4 gap-x-3 sm:gap-x-5 gap-y-6 pt-1"
        >
          {desktopApps.map((app) => {
            const isOpen = windows.some((w) => w.id === app.id);
            return (
              <button
                key={app.id}
                onClick={() => openAppWindow(app)}
                className="group flex flex-col items-center gap-2 w-[104px] cursor-pointer focus:outline-none"
                title={app.description}
              >
                <div className="relative transition-transform duration-200 ease-out group-hover:scale-105 group-active:scale-95">
                  <SquircleAppIcon app={app} size="desktop" />
                  {isOpen && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#007AFF] ring-2 ring-white" />
                  )}
                </div>
                <span
                  className={`text-[12px] font-medium leading-tight text-center tracking-[-0.01em] whitespace-nowrap px-1 rounded ${
                    isDarkWall
                      ? 'text-slate-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]'
                      : 'text-slate-700'
                  }`}
                >
                  {app.desktopLabel || app.name}
                </span>
              </button>
            );
          })}
        </section>

        {/* DERECHA: COLUMNA DE 3 WIDGETS ESTILO iPHONE / macOS (MINIMALISTAS, SIN SATURAR) */}
        <aside
          aria-label="Widgets del Escritorio"
          className="w-full lg:w-[296px] shrink-0 space-y-3.5"
        >
          {/* WIDGET 1: CALENDARIO MENSUAL MINIMALISTA (SOLO NÚMEROS + PUNTITOS DE ACTIVIDADES/SALIDAS) */}
          <div className={`rounded-[24px] p-4 backdrop-blur-2xl border ${widgetGlass}`}>
            <div className="flex items-center justify-between mb-2.5 px-1">
              <button
                onClick={() => {
                  const d = new Date();
                  setViewMonthDate(new Date(d.getFullYear(), d.getMonth(), 1));
                  setSelectedDateKey(null);
                }}
                className="text-[14px] font-bold tracking-tight cursor-pointer hover:opacity-75"
                title="Volver al mes actual"
              >
                {monthGrid.monthLabel}
                {monthGrid.year !== now.getFullYear() ? ` ${monthGrid.year}` : ''}
              </button>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setViewMonthDate(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                    );
                    setSelectedDateKey(null);
                  }}
                  className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-65 hover:opacity-100 cursor-pointer"
                  aria-label="Mes anterior"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setViewMonthDate(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                    );
                    setSelectedDateKey(null);
                  }}
                  className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-65 hover:opacity-100 cursor-pointer"
                  aria-label="Mes siguiente"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Cabecera L M X J V S D */}
            <div className="grid grid-cols-7 text-center text-[10.5px] font-semibold opacity-45 mb-1">
              {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            {/* Días con puntitos sutiles (cero barras saturadas) */}
            <div className="grid grid-cols-7 gap-y-1 text-center">
              {monthGrid.cells.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} className="h-7" />;
                const isSelected = selectedDateKey === cell.dateKey;
                const isWeekend = idx % 7 >= 5;
                const dots = cell.events.slice(0, 3);

                return (
                  <button
                    key={cell.dateKey}
                    onClick={() =>
                      setSelectedDateKey((prev) =>
                        prev === cell.dateKey ? null : cell.dateKey
                      )
                    }
                    className="h-7 flex flex-col items-center justify-center relative cursor-pointer group"
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] tabular-nums transition ${
                        cell.isToday
                          ? 'bg-[#007AFF] text-white font-bold shadow-xs'
                          : isSelected
                            ? 'bg-black/10 dark:bg-white/15 font-bold'
                            : isWeekend
                              ? 'opacity-45 font-medium'
                              : 'font-medium group-hover:bg-black/5 dark:group-hover:bg-white/10'
                      }`}
                    >
                      {cell.day}
                    </span>

                    {dots.length > 0 && (
                      <span className="flex items-center gap-0.5 -mt-0.5">
                        {dots.map((ev, k) => (
                          <span
                            key={k}
                            className={`w-1 h-1 rounded-full ${
                              ev.kind === 'salida'
                                ? 'bg-[#007AFF]'
                                : ev.kind === 'especial'
                                  ? 'bg-emerald-500'
                                  : 'bg-orange-400'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bandeja minimalista desplegable al tocar un día con actividad */}
            {selectedDateKey && (
              <div className="mt-2.5 pt-2.5 border-t border-black/5 dark:border-white/10 space-y-1">
                {selectedDayEvents.length > 0 ? (
                  selectedDayEvents.slice(0, 3).map((ev) => (
                    <div key={ev.id} className="flex items-baseline gap-2 text-[11.5px]">
                      <span className="font-mono text-[10.5px] font-semibold text-[#007AFF] shrink-0 tabular-nums">
                        {ev.time && ev.time !== '00:00' ? ev.time : 'Todo el día'}
                      </span>
                      <span className="truncate font-medium">{ev.title}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-[11px] opacity-55">Sin actividades o salidas este día.</div>
                )}
              </div>
            )}
          </div>

          {/* WIDGET 2: ACTIVIDADES DE LA SEMANA (CON OPCIÓN DE AÑADIR NOTA PROPIA) */}
          <div className={`rounded-[24px] p-4 backdrop-blur-2xl border ${widgetGlass}`}>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5 text-[#007AFF]" />
                <h2 className="text-[13px] font-bold tracking-tight">
                  {weeklyActivitiesList.isUpcomingFallback
                    ? 'Próximas Actividades'
                    : 'Actividades de la Semana'}
                </h2>
              </div>
              <button
                onClick={() => setAddingWeekItem((v) => !v)}
                className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-60 hover:opacity-100 cursor-pointer"
                title="Añadir actividad destacada al widget"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {addingWeekItem && (
              <form onSubmit={handleAddCustomWeekItem} className="mb-2.5 flex items-center gap-1.5">
                <input
                  type="text"
                  value={newWeekTime}
                  onChange={(e) => setNewWeekTime(e.target.value)}
                  placeholder="09:00"
                  className="w-14 text-[11px] font-mono px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
                />
                <input
                  type="text"
                  required
                  value={newWeekText}
                  onChange={(e) => setNewWeekText(e.target.value)}
                  placeholder="Nueva actividad..."
                  className="flex-1 text-[11.5px] px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
                />
                <button
                  type="submit"
                  className="px-2 py-1 rounded-lg bg-[#007AFF] text-white text-[11px] font-semibold cursor-pointer"
                >
                  OK
                </button>
              </form>
            )}

            {weeklyActivitiesList.items.length > 0 ? (
              <ul className="space-y-2">
                {weeklyActivitiesList.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-baseline justify-between gap-2.5 text-[12px] group"
                  >
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-bold tabular-nums text-[11.5px] opacity-80 shrink-0 w-10">
                        {item.time}
                      </span>
                      <span className="line-clamp-2 font-medium opacity-90 leading-snug">
                        {item.title}
                      </span>
                    </div>
                    {item.isCustom && (
                      <button
                        onClick={() => handleRemoveCustomWeekItem(item.id)}
                        className="opacity-0 group-hover:opacity-60 hover:!opacity-100 text-[10px] cursor-pointer"
                        title="Quitar"
                      >
                        ✕
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] opacity-55">Sin actividades programadas esta semana.</p>
            )}
          </div>

          {/* WIDGET 3: SUSTITUCIONES HOY (BANNER LATERAL INDEPENDIENTE) */}
          <div className={`rounded-[24px] p-4 backdrop-blur-2xl border ${widgetGlass}`}>
            <button
              onClick={() =>
                openAppWindow(OS_APPS_CATALOG.find((a) => a.id === 'sustituciones-app'))
              }
              className="w-full flex items-center justify-between mb-2 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-[13px] font-bold tracking-tight">
                  {todaySubstitutions.isUpcoming ? 'Sustituciones' : 'Sustituciones Hoy'}
                </h2>
              </div>
              <span className="text-[10.5px] font-semibold text-[#007AFF] opacity-0 group-hover:opacity-100 transition">
                Abrir
              </span>
            </button>

            {!todaySubstitutions.isUpcoming && todaySubstitutions.items.length > 0 ? (
              <ul className="space-y-1.5">
                {todaySubstitutions.items.map((sub) => (
                  <li key={sub.id} className="text-[12px] flex items-baseline gap-2">
                    <span className="font-bold tabular-nums text-[11.5px] opacity-75 shrink-0">
                      {sub.time || 'Hoy'}
                    </span>
                    <span className="truncate font-medium">
                      {sub.substituteTeacher && sub.absentTeacher
                        ? `${sub.absentTeacher.split(' ')[0]} por ${sub.substituteTeacher.split(' ')[0]}`
                        : sub.title}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-1.5">
                <div className="text-[12px] opacity-65 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Sin sustituciones pendientes hoy</span>
                </div>
                {todaySubstitutions.items.slice(0, 2).map((sub) => {
                  const [, m, d] = sub.dateKey.split('-');
                  return (
                    <div key={sub.id} className="text-[11px] opacity-55 flex items-baseline gap-2">
                      <span className="font-mono shrink-0">
                        {Number(d)}/{Number(m)}
                      </span>
                      <span className="truncate">{sub.title}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* ====================================================================
          3. GESTOR DE VENTANAS FLOTANTES / MAXIMIZABLES ESTILO macOS
      ==================================================================== */}
      {activeWindow && (
        <div
          className={`fixed z-40 transition-all duration-200 ease-out flex flex-col ${
            activeWindow.maximized
              ? 'top-9 inset-x-2 bottom-20'
              : 'top-12 left-1/2 -translate-x-1/2 w-[min(1120px,94vw)] h-[min(760px,78vh)]'
          }`}
        >
          <div
            className={`w-full h-full rounded-2xl overflow-hidden flex flex-col border shadow-[0_32px_90px_-15px_rgba(15,23,42,0.35),0_0_0_1px_rgba(255,255,255,0.2)] ${
              isDarkWall
                ? 'bg-slate-900/95 border-white/15'
                : 'bg-white/95 border-slate-200/90'
            }`}
          >
            {/* Barra de título macOS con semáforo */}
            <div
              className={`h-10 px-4 flex items-center justify-between gap-3 border-b backdrop-blur-xl shrink-0 ${
                isDarkWall
                  ? 'bg-slate-900/90 border-white/10'
                  : 'bg-slate-100/90 border-slate-200/80'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => closeWindow(activeWindow.id)}
                    className="w-3 h-3 rounded-full bg-[#FF5F57] border border-black/10 hover:brightness-90 cursor-pointer"
                    title="Cerrar"
                  />
                  <button
                    onClick={() => minimizeWindow(activeWindow.id)}
                    className="w-3 h-3 rounded-full bg-[#FEBC2E] border border-black/10 hover:brightness-90 cursor-pointer"
                    title="Minimizar al Dock"
                  />
                  <button
                    onClick={() => toggleMaximizeWindow(activeWindow.id)}
                    className="w-3 h-3 rounded-full bg-[#28C840] border border-black/10 hover:brightness-90 cursor-pointer"
                    title={activeWindow.maximized ? 'Restaurar ventana' : 'Maximizar'}
                  />
                </div>

                <span className="text-[12.5px] font-semibold truncate">
                  {activeWindow.app.name}
                </span>

                {activeWindow.ssoMode === 'sso' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    <KeyRound className="w-2.5 h-2.5" />
                    SSO Conectado
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {activeWindow.type === 'url' && (
                  <>
                    <button
                      onClick={() =>
                        setWindows((prev) =>
                          prev.map((w) =>
                            w.id === activeWindow.id
                              ? { ...w, reloadKey: w.reloadKey + 1 }
                              : w
                          )
                        )
                      }
                      className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      title="Recargar"
                    >
                      <RefreshCw className="w-3.5 h-3.5 opacity-70" />
                    </button>
                    <button
                      onClick={() =>
                        window.open(activeWindow.url, '_blank', 'noopener,noreferrer')
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      title="Abrir en pestaña independiente"
                    >
                      <span>Abrir fuera</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => toggleMaximizeWindow(activeWindow.id)}
                  className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  title="Alternar pantalla completa"
                >
                  {activeWindow.maximized ? (
                    <Minimize2 className="w-3.5 h-3.5 opacity-70" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5 opacity-70" />
                  )}
                </button>
              </div>
            </div>

            {/* Cuerpo de la ventana */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white dark:bg-slate-950">
              {activeWindow.type === 'url' && (
                <iframe
                  key={`${activeWindow.id}-${activeWindow.reloadKey}`}
                  src={activeWindow.url}
                  title={activeWindow.app.name}
                  className="w-full h-full flex-1 border-0 bg-white"
                  allow="clipboard-read; clipboard-write; microphone; camera"
                />
              )}

              {activeWindow.type === 'radar' && (
                <div
                  ref={onRadarSlotRef}
                  className="flex-1 min-h-0 flex flex-col overflow-hidden"
                />
              )}

              {activeWindow.type === 'aula' && (
                <div
                  ref={onAulaSlotRef}
                  className="flex-1 min-h-0 flex flex-col overflow-hidden"
                />
              )}

              {activeWindow.type === 'folders' && (
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/70 dark:bg-slate-900">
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
                        className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 hover:border-[#007AFF] hover:shadow-md transition flex flex-col items-start gap-2.5"
                      >
                        <SquircleAppIcon app={doc} size="small" />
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
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          4. DOCK INFERIOR FLOTANTE macOS (GOOGLE WORKSPACE + LAUNCHPAD + APPS ABIERTAS)
      ==================================================================== */}
      <nav
        aria-label="Dock de Google Workspace y Aplicaciones"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[96vw]"
      >
        <div
          className={`flex items-center gap-2 sm:gap-2.5 px-3.5 pt-2 pb-2.5 rounded-[22px] backdrop-blur-2xl border overflow-x-auto ${dockGlass}`}
        >
          {/* Google Workspace Direct Icons */}
          {GOOGLE_WORKSPACE_APPS.map((gws) => (
            <button
              key={gws.id}
              onClick={() => openGoogleWorkspaceApp(gws)}
              title={`Abrir ${gws.name} (@sanbuenaventura.org)`}
              className="transition-transform duration-150 hover:-translate-y-1.5 active:scale-95 cursor-pointer shrink-0"
            >
              {gws.id === 'gws-gmail' && <GmailDockIcon />}
              {gws.id === 'gws-drive' && <DriveDockIcon />}
              {gws.id === 'gws-classroom' && <ClassroomDockIcon />}
              {gws.id === 'gws-calendar' && <CalendarDockIcon dayNumber={now.getDate()} />}
              {gws.id === 'gws-docs' && <DocsDockIcon />}
            </button>
          ))}

          {/* Glass Divider */}
          <div className="w-px h-8 bg-black/10 dark:bg-white/15 mx-0.5 shrink-0" />

          {/* Launchpad (All 33 Apps) */}
          <button
            onClick={() => setLaunchpadOpen((v) => !v)}
            title="Todas las aplicaciones (Launchpad)"
            className="transition-transform duration-150 hover:-translate-y-1.5 active:scale-95 cursor-pointer shrink-0"
          >
            <LaunchpadDockIcon />
          </button>

          {/* Official Drive Folders Finder */}
          <button
            onClick={() => openSystemWindow('folders')}
            title="Carpetas Oficiales de Google Drive"
            className="relative transition-transform duration-150 hover:-translate-y-1.5 active:scale-95 cursor-pointer shrink-0"
          >
            <DriveFoldersDockIcon />
            {windows.some((w) => w.id === 'sys-folders') && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-slate-700 dark:bg-white" />
            )}
          </button>

          {/* Horarios & Radar 27 */}
          <button
            onClick={() => openSystemWindow('radar')}
            title="Horarios, Radar 27 Aulas y Sustituciones"
            className="relative transition-transform duration-150 hover:-translate-y-1.5 active:scale-95 cursor-pointer shrink-0"
          >
            <SquircleAppIcon
              app={{
                icon: 'Radio',
                squircle: 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white',
              }}
              size="dock"
            />
            {windows.some((w) => w.id === 'sys-radar') && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-slate-700 dark:bg-white" />
            )}
          </button>

          {/* Currently Running App Windows in Dock */}
          {windows
            .filter((w) => w.type === 'url' || w.id === 'sys-aula')
            .map((win) => (
              <button
                key={win.id}
                onClick={() => {
                  setWindows((prev) =>
                    prev.map((w) => (w.id === win.id ? { ...w, minimized: false } : w))
                  );
                  setFocusedWindowId(win.id);
                }}
                title={win.app.name}
                className="relative transition-transform duration-150 hover:-translate-y-1.5 active:scale-95 cursor-pointer shrink-0"
              >
                <SquircleAppIcon app={win.app} size="dock" />
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#007AFF]" />
              </button>
            ))}
        </div>
      </nav>

      {/* ====================================================================
          5. LAUNCHPAD A PANTALLA COMPLETA (LAS 33 APLICACIONES Y CARPETAS)
      ==================================================================== */}
      {launchpadOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-2xl flex flex-col items-center pt-12 pb-24 px-6 overflow-y-auto"
          onClick={() => setLaunchpadOpen(false)}
        >
          <div
            className="w-full max-w-4xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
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
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-y-7 gap-x-4 place-items-center pt-2">
              {filterAppsForUser(osUser, true)
                .filter((a) => launchpadDomain === 'all' || a.domain === launchpadDomain)
                .map((app) => (
                  <button
                    key={app.id}
                    onClick={() => openAppWindow(app)}
                    className="group flex flex-col items-center gap-2 w-24 cursor-pointer"
                  >
                    <div className="transition-transform duration-150 group-hover:scale-105">
                      <SquircleAppIcon app={app} size="desktop" />
                    </div>
                    <span className="text-xs font-medium text-white text-center line-clamp-1 drop-shadow">
                      {app.desktopLabel || app.name}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          6. SPOTLIGHT (⌘K) MINIMALISTA ESTILO macOS
      ==================================================================== */}
      {spotlightOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/25 backdrop-blur-xs flex items-start justify-center pt-[16vh] px-4"
          onClick={() => setSpotlightOpen(false)}
        >
          <div
            className={`w-full max-w-lg rounded-2xl backdrop-blur-2xl border overflow-hidden ${widgetGlass}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-black/5 dark:border-white/10">
              <Search className="w-4 h-4 text-[#007AFF]" />
              <input
                ref={spotlightRef}
                type="text"
                value={spotlightQuery}
                onChange={(e) => setSpotlightQuery(e.target.value)}
                placeholder="Abrir aplicación o carpeta..."
                className="flex-1 bg-transparent outline-none text-sm font-medium"
              />
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
              {spotlightMatches.map((app) => (
                <button
                  key={app.id}
                  onClick={() => openAppWindow(app)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#007AFF] hover:text-white transition text-left cursor-pointer group"
                >
                  <SquircleAppIcon app={app} size="small" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{app.name}</div>
                    <div className="text-[11px] opacity-65 group-hover:opacity-90 truncate">
                      {app.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
