import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Sun,
  Moon,
  CloudRain,
  Calendar,
  BookOpen,
  FolderOpen,
  Bell,
  BellRing,
  Plus,
  X,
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
  FileSpreadsheet,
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
  PanelLeftClose,
  PanelLeftOpen,
  Star,
  Globe,
  Share2,
  Printer,
  ChevronRight,
  Maximize2,
  ArrowUpRight,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import {
  signInWithSchoolGoogle,
  signOutSchool,
  resolveOsUser,
  consumeOAuthErrorFromUrl,
  getSsoLaunchUrl,
  launchSsoApp,
  fetchWorkspaceDay,
  fetchOsNotices,
  publishOsNotice,
} from '../services/osAuth';
import { OS_DOMAINS, OS_APPS_CATALOG, filterAppsForUser } from '../data/osAppsCatalog';
import {
  SCHOOL_TEACHERS,
  TEACHER_SCHEDULES,
  SCHEDULE_PERIOD_COLUMNS,
  SCHEDULE_PERIOD_COLUMNS_INFANTIL,
  DANIEL_ASENJO_CUSTOM_TIMETABLE,
  getSupportForSession,
  formatSupportText,
  getInfantilPatioInfo,
  getPrimariaPatioInfo,
  getMadridNonTeachingReason,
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
  FileSpreadsheet,
  Award,
  Target,
  DoorOpen,
  BookOpen,
  Shirt,
  Landmark,
  Sun,
  Clock,
  FolderOpen,
  Globe,
  ArrowLeftRight,
};

function AppGlyph({ name, className = 'w-4 h-4' }) {
  const Comp = ICON_MAP[name] || LayoutGrid;
  return <Comp className={className} />;
}

const WEEKDAYS_SHORT = ['L', 'M', 'X', 'J', 'V'];
const WEEKDAYS_FULL = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

function shortAula(aula = '') {
  return String(aula)
    .replace('Educación Infantil', 'EI')
    .replace('Infantil', 'EI')
    .replace('Primaria', 'EP')
    .replace(' años ', '')
    .trim();
}

function shortSubject(subj = '') {
  return String(subj)
    .replace('Lengua Castellana y Literatura', 'Lengua')
    .replace('Conocimiento del Medio', 'Cono. Medio')
    .replace('Educación Física', 'Ed. Física')
    .replace('Valores Cívicos y Éticos', 'Valores')
    .trim();
}

function parseTimeRangeToMinutes(shortTime = '') {
  // Formats like "09:00-09:45" or "9:00 - 9:45"
  const m = String(shortTime).match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return {
    start: Number(m[1]) * 60 + Number(m[2]),
    end: Number(m[3]) * 60 + Number(m[4]),
  };
}

export default function SanBuenaventuraOsDesktop({
  myTeacherId,
  onSelectTeacherId,
  onUserResolved,
  // Calendar state from App.jsx
  activeCalendarSrc,
  activeCalTab,
  onSelectCalTab,
  calViewMode,
  onSelectCalViewMode,
  calendarExternalUrl,
  // Weekly plans & notices from App.jsx
  weeklyPlans = [],
  selectedWeekId,
  onSelectWeekId,
  renderEditorialEmailFn,
  onShareWhatsApp,
  portalNotices = [],
  urgentNotice = null,
  onOpenPortalAdmin,
  // Live helpers & modals from App.jsx
  activeDayForSchedule = 0,
  currentWeekdayIdx = -1,
  livePeriodIdNow = '',
  rainModeToday = false,
  onToggleRainMode,
  onOpenRainProtocol,
  getRainProtocolForTeacherFn,
  onOpenInfantilPatios,
  onOpenPrimariaPatios,
  smartAlertsEnabled = false,
  onToggleSmartAlerts,
  onOpenCommandPalette,
  // Inline heavy spaces from App.jsx
  activeSpace,
  onChangeSpace,
  onRadarSlotRef,
  onAulaSlotRef,
  onJumpToTeacherMatrix,
  onJumpToSubstitutions,
  // Theme & escape hatch
  isDark = false,
  onToggleDark,
  onSwitchToClassic,
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [osUser, setOsUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(() => consumeOAuthErrorFromUrl() || '');
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(() => new Date());

  // Inspector right column tab in "Mi Día"
  const [inspectorTab, setInspectorTab] = useState('hoy'); // 'hoy' | 'workspace' | 'favoritos'
  const [previewDayIdx, setPreviewDayIdx] = useState(activeDayForSchedule);

  // Apps directory state
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [appQuery, setAppQuery] = useState('');
  const [pinnedAppIds, setPinnedAppIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sb_os_pinned_apps') || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return OS_APPS_CATALOG.filter((a) => a.defaultPinned).map((a) => a.id);
  });
  const [embeddedApp, setEmbeddedApp] = useState(null); // { app, url, ssoMode }

  // Space 3 (Programación) email mode
  const [editorialMode, setEditorialMode] = useState(true);
  const [stageOnlyFilter, setStageOnlyFilter] = useState(false);

  // Workspace + Supabase notices
  const [workspaceData, setWorkspaceData] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [osNotices, setOsNotices] = useState([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeStage, setNoticeStage] = useState('all');
  const [savingNotice, setSavingNotice] = useState(false);

  useEffect(() => {
    setPreviewDayIdx(activeDayForSchedule);
  }, [activeDayForSchedule]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  // Keyboard shortcuts 1..5 for spaces & [ for sidebar collapse
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      const editable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;
      if (editable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '1') onChangeSpace('midia');
      else if (e.key === '2') onChangeSpace('radar');
      else if (e.key === '3') onChangeSpace('programacion');
      else if (e.key === '4') onChangeSpace('apps');
      else if (e.key === '5') onChangeSpace('aula');
      else if (e.key === '[') setSidebarCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onChangeSpace]);

  // Hydrate Supabase session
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
          setAuthLoading(false);
          onUserResolved?.(resolved);
        }
      } catch (err) {
        if (mounted) {
          setAuthError(err.message || 'Acceso restringido a @sanbuenaventura.org.');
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

  useEffect(() => {
    if (!osUser) {
      setWorkspaceData(null);
      setOsNotices([]);
      return;
    }
    fetchOsNotices().then(setOsNotices);
    if (osUser.providerToken) {
      setWorkspaceLoading(true);
      fetchWorkspaceDay(osUser)
        .then(setWorkspaceData)
        .finally(() => setWorkspaceLoading(false));
    }
  }, [osUser?.id, osUser?.providerToken]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const togglePinApp = (appId, e) => {
    e?.stopPropagation();
    setPinnedAppIds((prev) => {
      const next = prev.includes(appId) ? prev.filter((x) => x !== appId) : [...prev, appId];
      try {
        localStorage.setItem('sb_os_pinned_apps', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Active teacher resolution
  const activeTeacher = useMemo(() => {
    const id = osUser?.teacherId || myTeacherId;
    return SCHOOL_TEACHERS.find((t) => t.id === id) || null;
  }, [osUser?.teacherId, myTeacherId]);

  const nonTeachingReason = useMemo(() => {
    try {
      return getMadridNonTeachingReason ? getMadridNonTeachingReason(now) : null;
    } catch {
      return null;
    }
  }, [now]);

  // Patio badge calculation (100% faithful to Portal logic)
  const patioBadge = useMemo(() => {
    if (!activeTeacher) return null;
    if (activeTeacher.id === 'dasenjo') {
      return { text: 'Patio asignado', active: true, tone: 'amber' };
    }
    if (activeTeacher.id === 'mvazquez') {
      return { text: 'Turno Patio activo', active: true, tone: 'rose' };
    }
    if (activeTeacher.stage === 'Infantil') {
      const info = getInfantilPatioInfo(activeTeacher.id, now);
      if (info?.isInfantilTutor) {
        return info.hasDutyToday
          ? { text: `Hoy Patio · Turno ${info.teacherLetter}`, active: true, tone: 'emerald' }
          : { text: `Patio · Turno ${info.teacherLetter}`, active: false, tone: 'neutral' };
      }
    } else {
      const prim = getPrimariaPatioInfo(activeTeacher.id, now);
      if (prim?.hasPatioAssigned) {
        return prim.hasDutyToday
          ? { text: `Hoy Fila y Patio · ${prim.assignment.space}`, active: true, tone: 'emerald' }
          : {
              text: `Patio ${prim.assignment.dayName} · ${prim.assignment.space}`,
              active: false,
              tone: 'neutral',
            };
      }
    }
    return null;
  }, [activeTeacher, now]);

  const rainInfo = useMemo(() => {
    if (!rainModeToday || !activeTeacher || !getRainProtocolForTeacherFn) return null;
    return getRainProtocolForTeacherFn(activeTeacher);
  }, [rainModeToday, activeTeacher, getRainProtocolForTeacherFn]);

  // Detailed sessions for previewDayIdx + live countdown calculation
  const { daySlots, liveSummary } = useMemo(() => {
    if (!activeTeacher) return { daySlots: [], liveSummary: null };

    const nowMins = now.getHours() * 60 + now.getMinutes();
    const isRealToday =
      !nonTeachingReason &&
      currentWeekdayIdx >= 0 &&
      currentWeekdayIdx <= 4 &&
      currentWeekdayIdx === previewDayIdx;

    if (activeTeacher.id === 'dasenjo') {
      const raw = DANIEL_ASENJO_CUSTOM_TIMETABLE[String(previewDayIdx)] || [];
      const mapped = raw.map((ses, idx) => {
        const [sH, sM] = ses.start.split(':').map(Number);
        const [eH, eM] = ses.end.split(':').map(Number);
        const start = sH * 60 + sM;
        const end = eH * 60 + eM;
        const isNow = isRealToday && nowMins >= start && nowMins < end;
        return {
          id: `da-${idx}`,
          order: `${idx + 1}.ª`,
          time: ses.time,
          start,
          end,
          type: 'L',
          aula: shortAula(ses.aula),
          subject: shortSubject(ses.materia),
          support: ses.studentsShort || ses.students || '',
          isNow,
        };
      });
      const current = mapped.find((s) => s.isNow);
      const next = isRealToday ? mapped.find((s) => s.start > nowMins) : null;
      return {
        daySlots: mapped,
        liveSummary: current
          ? {
              state: 'live',
              label: `${current.subject} · ${current.aula}`,
              minsLeft: current.end - nowMins,
              progress: Math.min(
                100,
                Math.max(4, Math.round(((nowMins - current.start) / (current.end - current.start)) * 100))
              ),
            }
          : next
            ? {
                state: 'next',
                label: `Próxima: ${next.subject} (${next.aula})`,
                minsUntil: next.start - nowMins,
              }
            : null,
      };
    }

    const isInf = activeTeacher.stage === 'Infantil';
    const cols = (isInf ? SCHEDULE_PERIOD_COLUMNS_INFANTIL : SCHEDULE_PERIOD_COLUMNS).filter(
      (c) => !c.isBreak
    );

    const mapped = cols.map((col, idx) => {
      const slot = TEACHER_SCHEDULES[activeTeacher.id]?.[String(previewDayIdx)]?.[col.id];
      const type = slot ? slot[0] : 'N';
      const aulaRaw = slot ? slot[1] : '';
      const materiaRaw = slot ? slot[2] : '';
      const range = parseTimeRangeToMinutes(col.shortTime || col.time || '');
      const isNow =
        isRealToday &&
        (livePeriodIdNow === col.id ||
          (range && nowMins >= range.start && nowMins < range.end));

      const supports =
        slot && aulaRaw
          ? getSupportForSession(previewDayIdx, col.id, aulaRaw, activeTeacher.id)
          : [];

      return {
        id: col.id,
        order: `${idx + 1}.ª`,
        time: col.shortTime || col.label || '',
        start: range?.start ?? null,
        end: range?.end ?? null,
        type,
        aula: aulaRaw ? shortAula(aulaRaw) : type === 'D' ? 'APOYO' : '',
        subject:
          type === 'L'
            ? shortSubject(materiaRaw)
            : type === 'D'
              ? shortSubject(materiaRaw || 'Guardia / Apoyo')
              : 'Libre / Comp.',
        support: supports.length > 0 ? formatSupportText(supports) : '',
        isNow,
      };
    });

    const current = mapped.find((s) => s.isNow && s.type !== 'N');
    const next = isRealToday
      ? mapped.find((s) => s.type !== 'N' && s.start !== null && s.start > nowMins)
      : null;

    return {
      daySlots: mapped,
      liveSummary: current
        ? {
            state: 'live',
            label: `${current.subject}${current.aula ? ` · ${current.aula}` : ''}`,
            minsLeft: current.end ? Math.max(1, current.end - nowMins) : null,
            progress:
              current.start && current.end
                ? Math.min(
                    100,
                    Math.max(
                      5,
                      Math.round(((nowMins - current.start) / (current.end - current.start)) * 100)
                    )
                  )
                : 50,
          }
        : next
          ? {
              state: 'next',
              label: `Siguiente: ${next.subject}${next.aula ? ` (${next.aula})` : ''}`,
              minsUntil: next.start - nowMins,
            }
          : null,
    };
  }, [activeTeacher, previewDayIdx, now, nonTeachingReason, currentWeekdayIdx, livePeriodIdNow]);

  // Launch app (new tab with SSO or embedded canvas)
  const handleLaunchApp = async (app, openEmbedded = false) => {
    if (!app) return;
    if (openEmbedded && app.embeddable) {
      const { url, mode } = await getSsoLaunchUrl(app, osUser);
      setEmbeddedApp({ app, url, ssoMode: mode });
      if (activeSpace !== 'apps') onChangeSpace('apps');
      if (mode === 'sso') notify(`Sesión SSO iniciada en ${app.name}`);
      return;
    }
    const res = await launchSsoApp(app, osUser);
    if (res.mode === 'sso') notify(`Abriendo ${app.name} con SSO sin contraseña`);
  };

  const handlePublishOsNotice = async (e) => {
    e.preventDefault();
    if (!osUser || !noticeTitle.trim() || !noticeBody.trim()) return;
    setSavingNotice(true);
    try {
      const created = await publishOsNotice(
        { title: noticeTitle, body: noticeBody, stage: noticeStage },
        osUser
      );
      setOsNotices((prev) => [created, ...prev]);
      setNoticeTitle('');
      setNoticeBody('');
      setComposerOpen(false);
      notify('Aviso publicado');
    } catch (err) {
      setAuthError(err.message || 'No se pudo publicar el aviso.');
    } finally {
      setSavingNotice(false);
    }
  };

  // Filtered apps for Space 4
  const filteredApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    return filterAppsForUser(osUser).filter((app) => {
      const domainOk = selectedDomain === 'all' || app.domain === selectedDomain;
      const queryOk =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q);
      return domainOk && queryOk;
    });
  }, [osUser, selectedDomain, appQuery]);

  const pinnedApps = useMemo(
    () =>
      pinnedAppIds
        .map((id) => OS_APPS_CATALOG.find((a) => a.id === id))
        .filter(Boolean),
    [pinnedAppIds]
  );

  // Active weekly plan for today's summary and Space 3
  const currentWeeklyPlan = useMemo(
    () => weeklyPlans.find((p) => p.id === selectedWeekId) || weeklyPlans.find((p) => p.isCurrent) || weeklyPlans[0] || null,
    [weeklyPlans, selectedWeekId]
  );

  const todayPlanItems = useMemo(() => {
    const activePlan = weeklyPlans.find((p) => p.isCurrent) || weeklyPlans[0];
    if (!activePlan?.days?.length) return [];
    const dayName = WEEKDAYS_FULL[previewDayIdx] || 'Lunes';
    const found = activePlan.days.find((d) =>
      (d.day || '').toLowerCase().includes(dayName.toLowerCase())
    );
    return found?.items || [];
  }, [weeklyPlans, previewDayIdx]);

  const combinedNotices = useMemo(() => {
    const supa = osNotices.map((n) => ({
      id: `os-${n.id}`,
      title: n.title,
      content: n.body,
      author: n.author_name,
      date: new Date(n.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
      source: 'OS',
    }));
    const legacy = (portalNotices || []).map((n) => ({
      id: `p-${n.id}`,
      title: n.title,
      content: n.content,
      author: n.author || 'Dirección',
      date: n.date || '',
      source: 'Portal',
    }));
    return [...supa, ...legacy];
  }, [osNotices, portalNotices]);

  const SPACES = [
    { id: 'midia', label: 'Mi Día', keyHint: '1', icon: Calendar },
    { id: 'radar', label: 'Radar y Sustituciones', keyHint: '2', icon: Radio },
    { id: 'programacion', label: 'Programación y Avisos', keyHint: '3', icon: ClipboardList },
    { id: 'apps', label: 'Aplicaciones y Docs', keyHint: '4', icon: LayoutGrid },
    { id: 'aula', label: 'Aula y DUA', keyHint: '5', icon: Presentation },
  ];

  const formattedClock = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const formattedShortDate = now.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="min-h-screen md:h-dvh md:overflow-hidden flex flex-col md:flex-row bg-[#F4F4F5] dark:bg-[#09090B] text-zinc-950 dark:text-zinc-100 select-none md:select-auto">
      {/* ====================================================================
          BARRA LATERAL DE ALTA PRECISIÓN (ESTILO LINEAR / VERCEL)
      ==================================================================== */}
      <aside
        className={`hidden md:flex flex-col justify-between shrink-0 transition-[width] duration-150 ease-out py-2.5 ${
          sidebarCollapsed ? 'w-[58px] px-2' : 'w-[228px] px-2.5'
        }`}
      >
        {/* Top: Brand + Search + Spaces */}
        <div className="space-y-3">
          {/* Brand row */}
          <div className="flex items-center justify-between px-1.5 h-8">
            <button
              onClick={() => onChangeSpace('midia')}
              className="flex items-center gap-2 min-w-0 cursor-pointer group"
              title="San Buenaventura OS"
            >
              <div className="w-6 h-6 rounded-md bg-[#6D4C3D] text-white flex items-center justify-center font-mono font-bold text-xs shadow-2xs shrink-0">
                τ
              </div>
              {!sidebarCollapsed && (
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-semibold text-[13px] tracking-[-0.015em] text-zinc-900 dark:text-zinc-100 truncate">
                    San Buenaventura
                  </span>
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-zinc-200/80 dark:bg-white/10 text-zinc-600 dark:text-zinc-300">
                    OS
                  </span>
                </div>
              )}
            </button>

            {!sidebarCollapsed && (
              <button
                onClick={() => setSidebarCollapsed(true)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] transition cursor-pointer"
                title="Contraer barra lateral ([)"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(false)}
              className="w-full flex items-center justify-center p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] transition cursor-pointer"
              title="Expandir barra lateral ([)"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          {/* Command Palette Trigger */}
          <button
            onClick={onOpenCommandPalette}
            className={`w-full flex items-center justify-between gap-2 rounded-lg border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#121215] hover:border-zinc-300 dark:hover:border-white/15 text-zinc-500 dark:text-zinc-400 transition cursor-pointer shadow-2xs ${
              sidebarCollapsed ? 'p-2 justify-center' : 'px-2.5 py-1.5 text-xs'
            }`}
            title="Buscar apps, profesores, aulas o acciones (⌘K)"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
              {!sidebarCollapsed && <span className="truncate text-[12px]">Buscar...</span>}
            </span>
            {!sidebarCollapsed && <kbd className="os-kbd">⌘K</kbd>}
          </button>

          {/* Primary Spaces Navigation */}
          <div className="space-y-0.5 pt-1">
            {!sidebarCollapsed && (
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
                Espacios
              </div>
            )}
            {SPACES.map((sp) => {
              const Icon = sp.icon;
              const active = activeSpace === sp.id;
              return (
                <button
                  key={sp.id}
                  onClick={() => {
                    if (sp.id !== 'apps') setEmbeddedApp(null);
                    onChangeSpace(sp.id);
                  }}
                  title={`${sp.label} (${sp.keyHint})`}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg transition cursor-pointer ${
                    sidebarCollapsed ? 'p-2 justify-center' : 'px-2.5 py-1.5'
                  } ${
                    active
                      ? 'bg-white dark:bg-[#1A1A20] text-zinc-950 dark:text-white font-semibold shadow-2xs ring-1 ring-zinc-200/90 dark:ring-white/[0.1]'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200 hover:bg-zinc-200/55 dark:hover:bg-white/[0.04] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active
                          ? 'text-[#6D4C3D] dark:text-[#E2BFA9]'
                          : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    />
                    {!sidebarCollapsed && (
                      <span className="text-[12.5px] tracking-[-0.01em] truncate">{sp.label}</span>
                    )}
                  </span>
                  {!sidebarCollapsed && (
                    <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                      {sp.keyHint}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Pinned SSO & Quick Operational Shortcuts */}
          {!sidebarCollapsed && (
            <div className="space-y-0.5 pt-2 border-t border-zinc-200/70 dark:border-white/[0.06]">
              <div className="px-2 pb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
                <span>Acceso Directo</span>
                <button
                  onClick={() => onChangeSpace('apps')}
                  className="hover:text-zinc-700 dark:hover:text-zinc-300 cursor-pointer normal-case tracking-normal"
                >
                  Editar
                </button>
              </div>
              {pinnedApps.slice(0, 5).map((app) => (
                <button
                  key={app.id}
                  onClick={() => handleLaunchApp(app, false)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-200/55 dark:hover:bg-white/[0.04] transition cursor-pointer group"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${app.dot}`} />
                    <span className="truncate">{app.shortName || app.name}</span>
                  </span>
                  {app.ssoReady ? (
                    <span className="text-[9px] font-mono font-semibold px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      SSO
                    </span>
                  ) : (
                    <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-60 transition shrink-0" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bottom: Operational Controls + Workspace Identity */}
        <div className="space-y-2 pt-2 border-t border-zinc-200/80 dark:border-white/[0.07]">
          {/* Protocolo Lluvia & Patios */}
          {!sidebarCollapsed ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-zinc-200/45 dark:bg-white/[0.03]">
                <button
                  onClick={onOpenRainProtocol}
                  className="flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-700 dark:text-zinc-300 hover:underline cursor-pointer"
                  title="Ver distribución de Protocolo de Lluvia"
                >
                  <CloudRain className={`w-3.5 h-3.5 ${rainModeToday ? 'text-sky-500' : 'text-zinc-400'}`} />
                  <span>Modo Lluvia</span>
                </button>
                <button
                  onClick={onToggleRainMode}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer ${
                    rainModeToday
                      ? 'bg-sky-600 text-white'
                      : 'bg-zinc-300/70 dark:bg-white/10 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {rainModeToday ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1">
                <button
                  onClick={onOpenInfantilPatios}
                  className="px-2 py-1 rounded-md text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-white/[0.05] text-left truncate cursor-pointer"
                >
                  Patios Infantil
                </button>
                <button
                  onClick={onOpenPrimariaPatios}
                  className="px-2 py-1 rounded-md text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-white/[0.05] text-left truncate cursor-pointer"
                >
                  Patios Primaria
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={onToggleRainMode}
              title="Alternar Modo Lluvia"
              className={`w-full flex items-center justify-center p-2 rounded-lg cursor-pointer ${
                rainModeToday ? 'bg-sky-600 text-white' : 'text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06]'
              }`}
            >
              <CloudRain className="w-4 h-4" />
            </button>
          )}

          {/* Theme + Classic switch */}
          <div className={`flex items-center ${sidebarCollapsed ? 'flex-col gap-1' : 'justify-between px-1'}`}>
            <button
              onClick={onToggleDark}
              className="inline-flex items-center gap-1.5 p-1.5 rounded-md text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] cursor-pointer"
              title={isDark ? 'Modo claro' : 'Modo oscuro'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              {!sidebarCollapsed && <span>{isDark ? 'Claro' : 'Oscuro'}</span>}
            </button>
            {!sidebarCollapsed && (
              <button
                onClick={onSwitchToClassic}
                className="text-[11px] font-medium text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 px-1.5 py-1 rounded cursor-pointer"
                title="Cambiar a la vista clásica anterior"
              >
                Vista clásica
              </button>
            )}
          </div>

          {/* Identity Footer */}
          {osUser ? (
            <div
              className={`flex items-center justify-between gap-2 p-2 rounded-xl bg-white dark:bg-[#141418] border border-zinc-200/90 dark:border-white/[0.08] shadow-2xs ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {osUser.avatarUrl ? (
                  <img
                    src={osUser.avatarUrl}
                    alt={osUser.name}
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {osUser.name[0]}
                  </div>
                )}
                {!sidebarCollapsed && (
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold truncate leading-tight">
                      {osUser.name}
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                      {osUser.roleLabel}
                    </div>
                  </div>
                )}
              </div>
              {!sidebarCollapsed && (
                <button
                  onClick={() => signOutSchool()}
                  className="p-1 rounded-md text-zinc-400 hover:text-rose-600 transition cursor-pointer"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={() => {
                setAuthError('');
                signInWithSchoolGoogle().catch((e) => setAuthError(e.message));
              }}
              disabled={authLoading}
              className={`w-full flex items-center justify-center gap-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 text-[12px] font-semibold shadow-2xs transition cursor-pointer disabled:opacity-60 ${
                sidebarCollapsed ? 'p-2' : 'px-3 py-2'
              }`}
              title="Iniciar sesión con Google Workspace (@sanbuenaventura.org)"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              {!sidebarCollapsed && <span>Conectar Workspace</span>}
            </button>
          )}
        </div>
      </aside>

      {/* ====================================================================
          LIENZO PRINCIPAL ENMARCADO (INSET CANVAS · SIN SCROLL INFINITO)
      ==================================================================== */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col md:my-2 md:mr-2 md:rounded-xl bg-white dark:bg-[#101013] md:border border-zinc-200/90 dark:border-white/[0.08] md:shadow-xs overflow-hidden pb-16 md:pb-0">
        {/* Banner de Alerta Urgente o Diagnóstico OAuth */}
        {authError && (
          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 dark:border-rose-800/60 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="font-medium">{authError}</span>
            </div>
            <button onClick={() => setAuthError('')} className="p-1 hover:opacity-75 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {urgentNotice && (
          <div className="px-4 py-1.5 bg-rose-600 text-white flex items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 truncate">
              <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.2 rounded bg-white/20">
                Urgente
              </span>
              <span className="font-semibold truncate">
                {urgentNotice.title}: {urgentNotice.content}
              </span>
            </div>
            {urgentNotice.linkUrl && (
              <a
                href={urgentNotice.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold underline shrink-0"
              >
                Abrir ↗
              </a>
            )}
          </div>
        )}

        {toast && (
          <div className="fixed top-4 right-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold shadow-lg">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* ==================================================================
            ESPACIO 1: MI DÍA (PROTAGONISTAS: HORARIO EN VIVO + CALENDARIO)
        ================================================================== */}
        {activeSpace === 'midia' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:overflow-hidden">
            {/* 1A. Barra Superior de Precisión */}
            <header className="h-11 px-4 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <h1 className="text-[13.5px] font-semibold tracking-[-0.015em] text-zinc-900 dark:text-zinc-100 shrink-0">
                  Mi Día
                </h1>
                <span className="text-zinc-300 dark:text-zinc-700">/</span>

                {/* Teacher Selector (auto-populated on Google login, always switchable) */}
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.05] border border-zinc-200/80 dark:border-white/[0.07] text-xs max-w-[230px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <select
                    value={activeTeacher?.id || ''}
                    onChange={(e) => onSelectTeacherId?.(e.target.value)}
                    className="bg-transparent font-medium text-zinc-800 dark:text-zinc-200 outline-none cursor-pointer truncate w-full text-[12px]"
                    title="Seleccionar horario docente"
                  >
                    <option value="" className="dark:bg-zinc-900">
                      Elegir perfil docente (38)...
                    </option>
                    <optgroup label="Educación Infantil" className="dark:bg-zinc-900">
                      {SCHOOL_TEACHERS.filter((t) => t.stage === 'Infantil').map((t) => (
                        <option key={t.id} value={t.id} className="dark:bg-zinc-900">
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Educación Primaria" className="dark:bg-zinc-900">
                      {SCHOOL_TEACHERS.filter((t) => t.stage !== 'Infantil').map((t) => (
                        <option key={t.id} value={t.id} className="dark:bg-zinc-900">
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* Patio Duty Pill */}
                {patioBadge && (
                  <span
                    className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0 ${
                      patioBadge.active
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-zinc-100 dark:bg-white/[0.04] text-zinc-600 dark:text-zinc-400 border-zinc-200/80 dark:border-white/[0.07]'
                    }`}
                  >
                    {patioBadge.active && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                    <span>{patioBadge.text}</span>
                  </span>
                )}

                {/* Rain Protocol live pill */}
                {rainModeToday && (
                  <button
                    onClick={onOpenRainProtocol}
                    className="hidden xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/30 cursor-pointer shrink-0"
                  >
                    <CloudRain className="w-3 h-3" />
                    <span>
                      {rainInfo ? `Lluvia: ${rainInfo.patio}` : 'Protocolo Lluvia activo'}
                    </span>
                  </button>
                )}
              </div>

              {/* Right Quick Actions & Clock */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() =>
                    handleLaunchApp(OS_APPS_CATALOG.find((a) => a.id === 'sanbuenactas'))
                  }
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 transition cursor-pointer"
                  title="Abrir SanBuenActas con SSO sin contraseña"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Actas</span>
                </button>
                <button
                  onClick={() =>
                    handleLaunchApp(OS_APPS_CATALOG.find((a) => a.id === 'orientacion'))
                  }
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-semibold border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
                  title="Abrir Orientación Escolar DUA con SSO sin contraseña"
                >
                  <Brain className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>Orientación</span>
                </button>
                <button
                  onClick={onToggleSmartAlerts}
                  className={`p-1.5 rounded-md border transition cursor-pointer ${
                    smartAlertsEnabled
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-200 dark:border-white/10 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                  title="Avisos sonoros 5 min antes de clase o patio"
                >
                  {smartAlertsEnabled ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                </button>
                <span className="hidden lg:inline-block pl-2 text-[11.5px] font-mono text-zinc-500 dark:text-zinc-400 capitalize tabular-nums">
                  {formattedShortDate} · {formattedClock}
                </span>
              </div>
            </header>

            {/* 1B. PROTAGONISTA 1: HORARIO DOCENTE EN VIVO (MATRIZ HORIZONTAL DE ALTA DENSIDAD) */}
            <section className="px-4 py-2.5 border-b border-zinc-200/80 dark:border-white/[0.07] bg-zinc-50/70 dark:bg-[#0D0D10] shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-500 dark:text-zinc-400">
                    Horario en vivo
                  </span>

                  {/* Day switcher L M X J V */}
                  <div className="inline-flex items-center p-0.5 rounded-md bg-zinc-200/70 dark:bg-white/[0.06]">
                    {WEEKDAYS_SHORT.map((d, idx) => (
                      <button
                        key={d}
                        onClick={() => setPreviewDayIdx(idx)}
                        className={`w-6 h-5 rounded text-[10.5px] font-mono font-semibold transition cursor-pointer ${
                          previewDayIdx === idx
                            ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                        title={WEEKDAYS_FULL[idx]}
                      >
                        {d}
                      </button>
                    ))}
                  </div>

                  {/* Live countdown / status pill */}
                  {liveSummary?.state === 'live' ? (
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[11.5px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{liveSummary.label}</span>
                      {liveSummary.minsLeft !== null && (
                        <span className="font-mono text-[11px] opacity-80 tabular-nums">
                          · {liveSummary.minsLeft}m restantes
                        </span>
                      )}
                    </div>
                  ) : liveSummary?.state === 'next' ? (
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-[11px] font-medium">
                      <Clock className="w-3 h-3" />
                      <span>{liveSummary.label}</span>
                      <span className="font-mono tabular-nums">en {liveSummary.minsUntil}m</span>
                    </div>
                  ) : nonTeachingReason ? (
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      No lectivo ({nonTeachingReason}) · Mostrando {WEEKDAYS_FULL[previewDayIdx]}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 text-[11.5px]">
                  <button
                    onClick={onJumpToSubstitutions}
                    className="font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition cursor-pointer"
                  >
                    Sustituciones
                  </button>
                  {activeTeacher && (
                    <button
                      onClick={() => onJumpToTeacherMatrix?.(activeTeacher.id)}
                      className="inline-flex items-center gap-1 font-semibold text-[#6D4C3D] dark:text-[#E2BFA9] hover:underline cursor-pointer"
                    >
                      <span>Cuadrante semanal</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* 6-Session Matrix */}
              {activeTeacher ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                  {daySlots.map((slot) => (
                    <button
                      key={slot.id}
                      onClick={() => onJumpToTeacherMatrix?.(activeTeacher.id)}
                      className={`group px-2.5 py-2 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between min-h-[64px] ${
                        slot.isNow
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-500/60 ring-1 ring-emerald-500/40'
                          : slot.type === 'L'
                            ? 'bg-white dark:bg-[#141418] border-zinc-200/90 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/20'
                            : slot.type === 'D'
                              ? 'bg-white/80 dark:bg-[#141418]/80 border-emerald-300/60 dark:border-emerald-500/25 hover:border-emerald-400'
                              : 'bg-zinc-100/60 dark:bg-white/[0.02] border-zinc-200/50 dark:border-white/[0.04] opacity-60 hover:opacity-90'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {slot.time || slot.order}
                        </span>
                        {slot.aula && (
                          <span
                            className={`font-mono text-[9.5px] font-semibold px-1.5 py-0.2 rounded ${
                              slot.type === 'D'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-zinc-900 text-white dark:bg-zinc-200 dark:text-zinc-950'
                            }`}
                          >
                            {slot.aula}
                          </span>
                        )}
                      </div>

                      <div className="text-[12px] font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-1">
                        {slot.subject}
                      </div>

                      {slot.support && (
                        <div
                          className="text-[10px] font-medium text-amber-700 dark:text-amber-300 truncate mt-0.5 flex items-center gap-1"
                          title={`Apoyo: ${slot.support}`}
                        >
                          <span className="w-1 h-1 rounded-full bg-amber-500 shrink-0" />
                          <span className="truncate">Apoyo: {slot.support}</span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-3.5 py-3 rounded-lg border border-dashed border-zinc-300 dark:border-white/15 flex items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400">
                  <span>
                    Conecta tu cuenta <strong>@sanbuenaventura.org</strong> (o elige tu nombre arriba) para activar tu horario en vivo, apoyos en aula y turno de patio.
                  </span>
                  <button
                    onClick={() => signInWithSchoolGoogle().catch((e) => setAuthError(e.message))}
                    className="px-2.5 py-1 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 font-semibold shrink-0 cursor-pointer"
                  >
                    Conectar Google
                  </button>
                </div>
              )}
            </section>

            {/* 1C. PROTAGONISTA 2: CALENDARIO ESCOLAR INTEGRADO + INSPECTOR LATERAL */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/80 dark:divide-white/[0.07]">
              {/* Columna Principal (8/9 cols): Calendario Escolar con Filtros */}
              <section className="lg:col-span-8 xl:col-span-9 flex flex-col min-h-[460px] lg:min-h-0">
                <div className="h-10 px-4 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
                  {/* Filtros de Calendario */}
                  <div className="flex items-center gap-1 shrink-0">
                    {[
                      { id: 'unificados', label: 'Unificado', dot: 'bg-zinc-900 dark:bg-white' },
                      { id: 'actividades', label: 'Actividades', dot: 'bg-sky-500' },
                      { id: 'salon', label: 'Salón de Actos', dot: 'bg-violet-500' },
                      { id: 'sustituciones', label: 'Sustituciones', dot: 'bg-amber-500' },
                    ].map((tab) => {
                      const active = activeCalTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => onSelectCalTab?.(tab.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] transition cursor-pointer ${
                            active
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold shadow-2xs'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05] font-medium'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              active ? 'bg-current opacity-80' : tab.dot
                            }`}
                          />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Vista Mes / Semana / Agenda + Abrir */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center p-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/70 dark:border-white/[0.06]">
                      {[
                        { id: 'MONTH', label: 'Mes' },
                        { id: 'WEEK', label: 'Semana' },
                        { id: 'AGENDA', label: 'Agenda' },
                      ].map((v) => (
                        <button
                          key={v.id}
                          onClick={() => onSelectCalViewMode?.(v.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium transition cursor-pointer ${
                            calViewMode === v.id
                              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold shadow-2xs'
                              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>

                    <a
                      href={calendarExternalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 px-2 py-1 rounded-md hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition"
                      title="Abrir en Google Calendar"
                    >
                      <span>Calendar</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex-1 min-h-0 w-full bg-white dark:bg-[#101013]">
                  <iframe
                    src={activeCalendarSrc}
                    title="Calendario Escolar San Buenaventura"
                    className={`w-full h-full border-0 bg-white ${
                      isDark ? 'invert hue-rotate-180 contrast-95 opacity-95' : ''
                    }`}
                  />
                </div>
              </section>

              {/* Columna Lateral Inspectora (4/3 cols): Hoy & Avisos · Workspace · Favoritos */}
              <aside className="lg:col-span-4 xl:col-span-3 flex flex-col min-h-0 bg-zinc-50/40 dark:bg-[#0C0C0F]">
                <div className="h-10 px-2 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-1 shrink-0">
                  <div className="flex items-center gap-0.5">
                    {[
                      { id: 'hoy', label: 'Hoy & Avisos' },
                      { id: 'workspace', label: 'Workspace' },
                      { id: 'favoritos', label: 'Apps' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setInspectorTab(t.id)}
                        className={`px-2.5 py-1 rounded-md text-[11.5px] transition cursor-pointer ${
                          inspectorTab === t.id
                            ? 'bg-white dark:bg-[#1A1A20] text-zinc-950 dark:text-white font-semibold shadow-2xs ring-1 ring-zinc-200/80 dark:ring-white/[0.08]'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 font-medium'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {inspectorTab === 'hoy' && osUser && (
                    <button
                      onClick={() => setComposerOpen((v) => !v)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 cursor-pointer"
                      title="Publicar aviso al claustro"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Aviso</span>
                    </button>
                  )}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
                  {inspectorTab === 'hoy' && (
                    <>
                      {composerOpen && osUser && (
                        <form
                          onSubmit={handlePublishOsNotice}
                          className="p-2.5 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/10 space-y-2"
                        >
                          <input
                            type="text"
                            required
                            placeholder="Título del aviso..."
                            value={noticeTitle}
                            onChange={(e) => setNoticeTitle(e.target.value)}
                            className="w-full text-xs px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-white/10 bg-transparent outline-none"
                          />
                          <textarea
                            required
                            rows={2}
                            placeholder="Mensaje breve para el claustro..."
                            value={noticeBody}
                            onChange={(e) => setNoticeBody(e.target.value)}
                            className="w-full text-xs px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-white/10 bg-transparent outline-none"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <select
                              value={noticeStage}
                              onChange={(e) => setNoticeStage(e.target.value)}
                              className="text-[11px] px-2 py-1 rounded border border-zinc-200 dark:border-white/10 bg-transparent"
                            >
                              <option value="all">EI y EP</option>
                              <option value="Infantil">Infantil</option>
                              <option value="Primaria">Primaria</option>
                            </select>
                            <button
                              type="submit"
                              disabled={savingNotice}
                              className="px-2.5 py-1 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-[11px] font-semibold cursor-pointer"
                            >
                              {savingNotice ? 'Publicando...' : 'Publicar'}
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Resumen de la Programación Semanal para el día */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
                            Semana · {WEEKDAYS_FULL[previewDayIdx]}
                          </span>
                          <button
                            onClick={() => onChangeSpace('programacion')}
                            className="text-[11px] font-medium text-[#6D4C3D] dark:text-[#E2BFA9] hover:underline cursor-pointer"
                          >
                            Ver circular →
                          </button>
                        </div>
                        {todayPlanItems.length > 0 ? (
                          <ul className="space-y-1.5">
                            {todayPlanItems.map((it, i) => (
                              <li
                                key={i}
                                className="px-2.5 py-2 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200/80 dark:border-white/[0.07] text-[12px] leading-snug text-zinc-800 dark:text-zinc-200"
                              >
                                {typeof it === 'string' ? it : it.text || it.title || ''}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="px-2.5 py-2 rounded-lg border border-zinc-200/70 dark:border-white/[0.06] text-[11.5px] text-zinc-500">
                            {currentWeeklyPlan?.summary || 'Sin hitos específicos registrados para este día.'}
                          </div>
                        )}
                      </div>

                      {/* Tablón de Avisos */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
                            Avisos del Claustro ({combinedNotices.length})
                          </span>
                          <button
                            onClick={onOpenPortalAdmin}
                            className="text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                          >
                            Admin
                          </button>
                        </div>
                        {combinedNotices.length > 0 ? (
                          <div className="space-y-1.5">
                            {combinedNotices.slice(0, 6).map((n) => (
                              <div
                                key={n.id}
                                className="p-2.5 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200/80 dark:border-white/[0.07]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[12px] font-semibold truncate">{n.title}</span>
                                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                                    {n.date}
                                  </span>
                                </div>
                                <p className="text-[11.5px] text-zinc-600 dark:text-zinc-400 mt-0.5 line-clamp-3">
                                  {n.content}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11.5px] text-zinc-500">
                            Sin avisos activos en este momento.
                          </p>
                        )}
                      </div>
                    </>
                  )}

                  {inspectorTab === 'workspace' && (
                    <>
                      {!osUser ? (
                        <div className="p-3.5 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200/80 dark:border-white/[0.07] space-y-2.5">
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                            Inicia sesión con <strong>@sanbuenaventura.org</strong> para sincronizar tus clases de Google Classroom, tu agenda personal y los recursos de <em>10&apos; con Dios</em>.
                          </p>
                          <button
                            onClick={() => signInWithSchoolGoogle().catch((e) => setAuthError(e.message))}
                            className="w-full py-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                          >
                            Conectar Google Workspace
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
                              Mis Clases (Classroom)
                            </span>
                            <button
                              onClick={() => {
                                if (!osUser.providerToken) return;
                                setWorkspaceLoading(true);
                                fetchWorkspaceDay(osUser)
                                  .then(setWorkspaceData)
                                  .finally(() => setWorkspaceLoading(false));
                              }}
                              className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                            >
                              <RefreshCw className={`w-3 h-3 ${workspaceLoading ? 'animate-spin' : ''}`} />
                            </button>
                          </div>

                          {workspaceData?.classroomCourses?.length ? (
                            <div className="space-y-1">
                              {workspaceData.classroomCourses.map((c) => (
                                <a
                                  key={c.id}
                                  href={c.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200/80 dark:border-white/[0.07] hover:border-zinc-300 text-xs font-medium"
                                >
                                  <span className="truncate">{c.name}</span>
                                  <ExternalLink className="w-3 h-3 text-zinc-400 shrink-0" />
                                </a>
                              ))}
                            </div>
                          ) : (
                            <a
                              href="https://classroom.google.com/"
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200/80 dark:border-white/[0.07] text-xs font-medium"
                            >
                              <span>Abrir Google Classroom</span>
                              <ExternalLink className="w-3 h-3 text-zinc-400" />
                            </a>
                          )}

                          <div>
                            <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-400 block mb-1.5">
                              10&apos; con Dios &amp; Drive Reciente
                            </span>
                            <div className="space-y-1">
                              {[
                                ...(workspaceData?.pastoralFiles || []).slice(0, 3),
                                ...(workspaceData?.recentDriveFiles || []).slice(0, 4),
                              ].map((f) => (
                                <a
                                  key={f.id}
                                  href={f.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200/80 dark:border-white/[0.07] hover:border-zinc-300 text-xs"
                                >
                                  <span className="truncate">{f.name}</span>
                                  <ExternalLink className="w-3 h-3 text-zinc-400 shrink-0" />
                                </a>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {inspectorTab === 'favoritos' && (
                    <div className="space-y-1">
                      {pinnedApps.map((app) => (
                        <button
                          key={app.id}
                          onClick={() => handleLaunchApp(app, false)}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white dark:bg-[#141418] border border-zinc-200/80 dark:border-white/[0.07] hover:border-zinc-300 dark:hover:border-white/20 text-left transition cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <AppGlyph name={app.icon} className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                            <span className="text-xs font-medium truncate">{app.name}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {app.ssoReady && (
                              <span className="text-[9.5px] font-mono font-semibold px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                SSO
                              </span>
                            )}
                            {app.shortcut && <kbd className="os-kbd">{app.shortcut}</kbd>}
                          </div>
                        </button>
                      ))}
                      <button
                        onClick={() => onChangeSpace('apps')}
                        className="w-full mt-2 py-1.5 text-xs font-semibold text-[#6D4C3D] dark:text-[#E2BFA9] hover:underline cursor-pointer"
                      >
                        Explorar las 33 aplicaciones y carpetas →
                      </button>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* ==================================================================
            ESPACIO 2: RADAR DE 27 AULAS, SUSTITUCIONES Y CUADRANTES (INLINE)
        ================================================================== */}
        {activeSpace === 'radar' && (
          <div
            ref={onRadarSlotRef}
            className="flex-1 min-h-0 flex flex-col overflow-hidden"
          />
        )}

        {/* ==================================================================
            ESPACIO 3: PROGRAMACIÓN SEMANAL & CIRCULAR (SPLIT MASTER-DETAIL)
        ================================================================== */}
        {activeSpace === 'programacion' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <header className="h-11 px-4 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <h1 className="text-[13.5px] font-semibold tracking-[-0.015em]">
                  Programación Semanal y Avisos
                </h1>
                <select
                  value={selectedWeekId}
                  onChange={(e) => onSelectWeekId?.(e.target.value)}
                  className="text-xs font-medium px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.08] outline-none cursor-pointer max-w-[240px] truncate"
                >
                  {weeklyPlans.map((wp) => (
                    <option key={wp.id} value={wp.id} className="dark:bg-zinc-900">
                      {wp.weekTitle} {wp.isCurrent ? '· Actual' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                {activeTeacher && (
                  <button
                    onClick={() => setStageOnlyFilter((v) => !v)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${
                      stageOnlyFilter
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent'
                        : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    Solo {activeTeacher.stage}
                  </button>
                )}
                {currentWeeklyPlan && (
                  <button
                    onClick={() => onShareWhatsApp?.(currentWeeklyPlan)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.05] cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </button>
                )}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Imprimir</span>
                </button>
              </div>
            </header>

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/80 dark:divide-white/[0.07]">
              {/* Left Pane: Daily Breakdown */}
              <div className="lg:col-span-5 overflow-y-auto p-4 space-y-3">
                {currentWeeklyPlan?.summary && (
                  <div className="p-3 rounded-lg bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.07] text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {currentWeeklyPlan.summary}
                  </div>
                )}

                {(currentWeeklyPlan?.days || []).map((d, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-zinc-200/80 dark:border-white/[0.07] overflow-hidden"
                  >
                    <div className="px-3 py-1.5 bg-zinc-50 dark:bg-white/[0.03] border-b border-zinc-200/70 dark:border-white/[0.06] flex items-center justify-between">
                      <span className="text-xs font-semibold">{d.day}</span>
                      {d.date && <span className="text-[11px] font-mono text-zinc-400">{d.date}</span>}
                    </div>
                    <ul className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                      {(d.items || []).length > 0 ? (
                        d.items.map((item, k) => {
                          const text = typeof item === 'string' ? item : item.text || '';
                          const otherStage =
                            stageOnlyFilter &&
                            activeTeacher &&
                            ((activeTeacher.stage === 'Infantil' && /primaria|\bep\b/i.test(text) && !/infantil|\bei\b/i.test(text)) ||
                              (activeTeacher.stage !== 'Infantil' && /infantil|\bei\b/i.test(text) && !/primaria|\bep\b/i.test(text)));
                          return (
                            <li
                              key={k}
                              className={`px-3 py-2 text-xs leading-relaxed ${
                                otherStage ? 'opacity-35' : 'text-zinc-800 dark:text-zinc-200'
                              }`}
                            >
                              {text}
                            </li>
                          );
                        })
                      ) : (
                        <li className="px-3 py-2 text-xs text-zinc-400">Sin eventos especiales</li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Right Pane: Full Circular / Email Reader */}
              <div className="lg:col-span-7 flex flex-col min-h-0 bg-zinc-50/40 dark:bg-[#0D0D10]">
                <div className="h-9 px-4 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between shrink-0">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
                    Circular / Correo Completo de la Semana
                  </span>
                  <div className="inline-flex items-center p-0.5 rounded-md bg-zinc-200/70 dark:bg-white/[0.06] text-[11px]">
                    <button
                      onClick={() => setEditorialMode(true)}
                      className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                        editorialMode ? 'bg-white dark:bg-zinc-800 font-semibold shadow-2xs' : 'text-zinc-500'
                      }`}
                    >
                      Editorial
                    </button>
                    <button
                      onClick={() => setEditorialMode(false)}
                      className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                        !editorialMode ? 'bg-white dark:bg-zinc-800 font-semibold shadow-2xs' : 'text-zinc-500'
                      }`}
                    >
                      Original
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-5">
                  {currentWeeklyPlan?.fullEmailText ? (
                    editorialMode && renderEditorialEmailFn ? (
                      renderEditorialEmailFn(currentWeeklyPlan.fullEmailText)
                    ) : (
                      <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed text-zinc-700 dark:text-zinc-300">
                        {currentWeeklyPlan.fullEmailText}
                      </pre>
                    )
                  ) : (
                    <p className="text-xs text-zinc-500">
                      Esta semana no incluye texto completo de correo adjunto.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            ESPACIO 4: APLICACIONES, SSO & DOCUMENTACIÓN OFICIAL (LINEAR DIRECTORY)
        ================================================================== */}
        {activeSpace === 'apps' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {embeddedApp ? (
              /* Vista integrada con SSO dentro del lienzo del OS */
              <div className="flex-1 min-h-0 flex flex-col">
                <header className="h-10 px-4 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-3 bg-zinc-50 dark:bg-[#141418] shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      onClick={() => setEmbeddedApp(null)}
                      className="px-2 py-1 rounded-md text-xs font-semibold border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                    >
                      ← Volver al directorio
                    </button>
                    <span className="font-semibold text-xs truncate">{embeddedApp.app.name}</span>
                    {embeddedApp.ssoMode === 'sso' && (
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        SSO Activo
                      </span>
                    )}
                  </div>
                  <a
                    href={embeddedApp.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:underline"
                  >
                    <span>Abrir en pestaña nueva</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </header>
                <iframe
                  src={embeddedApp.url}
                  title={embeddedApp.app.name}
                  className="flex-1 w-full border-0 bg-white"
                  allow="clipboard-read; clipboard-write; microphone; camera"
                />
              </div>
            ) : (
              <>
                <header className="h-11 px-4 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    <button
                      onClick={() => setSelectedDomain('all')}
                      className={`px-2.5 py-1 rounded-md text-xs transition cursor-pointer shrink-0 ${
                        selectedDomain === 'all'
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05] font-medium'
                      }`}
                    >
                      Todas ({filterAppsForUser(osUser).length})
                    </button>
                    {OS_DOMAINS.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => setSelectedDomain(d.id)}
                        className={`px-2.5 py-1 rounded-md text-xs transition cursor-pointer shrink-0 ${
                          selectedDomain === d.id
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                            : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05] font-medium'
                        }`}
                      >
                        {d.shortTitle}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-48 sm:w-64 shrink-0">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={appQuery}
                      onChange={(e) => setAppQuery(e.target.value)}
                      placeholder="Filtrar aplicaciones..."
                      className="w-full pl-8 pr-3 py-1 rounded-md text-xs bg-zinc-100 dark:bg-white/[0.05] border border-zinc-200/80 dark:border-white/[0.08] outline-none"
                    />
                  </div>
                </header>

                <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/[0.05]">
                  {filteredApps.map((app) => {
                    const isPinned = pinnedAppIds.includes(app.id);
                    return (
                      <div
                        key={app.id}
                        onClick={() => handleLaunchApp(app, false)}
                        className="px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-white/[0.03] flex items-center justify-between gap-4 transition cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.08] flex items-center justify-center shrink-0">
                            <AppGlyph name={app.icon} className="w-4 h-4 text-zinc-700 dark:text-zinc-200" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {app.name}
                              </span>
                              {app.ssoReady && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                  <KeyRound className="w-2.5 h-2.5" />
                                  SSO 1 clic
                                </span>
                              )}
                              {!app.ssoReady && app.badge && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-200/70 dark:bg-white/10 text-zinc-600 dark:text-zinc-300">
                                  {app.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {app.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {app.shortcut && <kbd className="os-kbd hidden sm:inline-block">{app.shortcut}</kbd>}

                          {app.embeddable && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLaunchApp(app, true);
                              }}
                              className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-200 dark:border-white/10 opacity-0 group-hover:opacity-100 hover:bg-zinc-100 dark:hover:bg-white/10 transition cursor-pointer"
                              title="Abrir integrada dentro de San Buenaventura OS"
                            >
                              <Maximize2 className="w-3 h-3" />
                              <span>Abrir aquí</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => togglePinApp(app.id, e)}
                            className={`p-1.5 rounded-md transition cursor-pointer ${
                              isPinned
                                ? 'text-amber-500'
                                : 'text-zinc-300 dark:text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-amber-500'
                            }`}
                            title={isPinned ? 'Quitar de Acceso Directo' : 'Fijar en barra lateral'}
                          >
                            <Star className="w-3.5 h-3.5" fill={isPinned ? 'currentColor' : 'none'} />
                          </button>

                          <ExternalLink className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* ==================================================================
            ESPACIO 5: KIT DE AULA & DUA (INLINE A PANTALLA COMPLETA)
        ================================================================== */}
        {activeSpace === 'aula' && (
          <div
            ref={onAulaSlotRef}
            className="flex-1 min-h-0 flex flex-col overflow-hidden"
          />
        )}
      </div>

      {/* ====================================================================
          NAVEGACIÓN INFERIOR MÓVIL (5 ESPACIOS LIMPIOS)
      ==================================================================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#101013]/95 backdrop-blur-lg border-t border-zinc-200 dark:border-white/10 px-2 py-1.5 safe-area-bottom flex items-center justify-around">
        {SPACES.map((sp) => {
          const Icon = sp.icon;
          const active = activeSpace === sp.id;
          return (
            <button
              key={sp.id}
              onClick={() => onChangeSpace(sp.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                active ? 'text-[#6D4C3D] dark:text-[#E2BFA9]' : 'text-zinc-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[64px]">{sp.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
