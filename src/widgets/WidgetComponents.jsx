import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowLeftRight,
  Clock,
  UserCheck,
  Radio,
  Bell,
  Mail,
  FolderOpen,
  ClipboardList,
  CloudRain,
  Utensils,
  Sun,
  StickyNote,
  CheckSquare,
  Timer,
  Star,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Lock,
  Pencil,
} from 'lucide-react';
import {
  SCHOOL_CLASSROOMS,
  TEACHER_SCHEDULES,
  getMadridNonTeachingReason,
  getRainProtocolForTeacher,
} from '../data/schoolSchedules';
import { DUA_PROMPTS } from '../data/duaPrompts';
import { OS_APPS_CATALOG } from '../data/osAppsCatalog';
import OsAppIcon from '../components/os/OsAppIcon';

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

const PERIOD_SLOTS_EP = [
  { id: '1H', label: '1.ª Hora', start: '09:00', end: '09:45' },
  { id: '2H', label: '2.ª Hora', start: '09:45', end: '10:30' },
  { id: 'REC', label: 'Recreo', start: '10:30', end: '11:00', isBreak: true },
  { id: '3H', label: '3.ª Hora', start: '11:00', end: '11:45' },
  { id: '4H', label: '4.ª Hora', start: '11:45', end: '12:30' },
  { id: 'COM', label: 'Comedor', start: '12:30', end: '14:15', isLunch: true },
  { id: '5H', label: '5.ª Hora', start: '14:15', end: '15:15' },
  { id: '6H', label: '6.ª Hora', start: '15:15', end: '16:15' },
];

export function toDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentPeriodId(now, isInfantil = false) {
  const mins = now.getHours() * 60 + now.getMinutes();
  if (isInfantil) {
    if (mins >= 525 && mins < 570) return '1H';
    if (mins >= 570 && mins < 600) return '2H';
    if (mins >= 600 && mins < 630) return 'REC';
    if (mins >= 630 && mins < 675) return '3H';
    if (mins >= 675 && mins < 735) return '4H';
    if (mins >= 735 && mins < 840) return 'COM';
    if (mins >= 840 && mins < 900) return '5H';
    if (mins >= 900 && mins < 960) return '6H';
    return null;
  }
  if (mins >= 540 && mins < 585) return '1H';
  if (mins >= 585 && mins < 630) return '2H';
  if (mins >= 630 && mins < 660) return 'REC';
  if (mins >= 660 && mins < 705) return '3H';
  if (mins >= 705 && mins < 750) return '4H';
  if (mins >= 750 && mins < 855) return 'COM';
  if (mins >= 855 && mins < 915) return '5H';
  if (mins >= 915 && mins < 975) return '6H';
  return null;
}

// 1. CALENDARIO ESCOLAR MENSUAL
export function CalendarMonthWidget({ size = 'M', config = {}, ctx }) {
  const { now, calendarFeed } = ctx;
  const [viewMonthDate, setViewMonthDate] = useState(
    () => new Date(now.getFullYear(), now.getMonth(), 1)
  );
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const todayKey = toDateKey(now);

  const activitiesByDate = useMemo(() => {
    const map = {};
    for (const act of calendarFeed.activities || []) {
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
    return { monthLabel: MONTH_NAMES_ES[month], year, cells };
  }, [viewMonthDate, todayKey, activitiesByDate]);

  if (size === 'S') {
    const todayEvents = activitiesByDate[todayKey] || [];
    return (
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider os-text-accent">
            {now.toLocaleDateString('es-ES', { weekday: 'long' })}
          </span>
          <span className="text-[11px] opacity-60">{MONTH_NAMES_ES[now.getMonth()]}</span>
        </div>
        <div className="text-3xl font-bold tracking-tight tabular-nums">{now.getDate()}</div>
        <div className="text-[11.5px] opacity-75 truncate">
          {todayEvents[0]?.title || 'Sin salidas programadas hoy'}
        </div>
      </div>
    );
  }

  const selectedDayEvents = selectedDateKey ? activitiesByDate[selectedDateKey] || [] : [];

  return (
    <div>
      <div className="flex items-center justify-between mb-2 px-0.5">
        <button
          type="button"
          onClick={() => {
            setViewMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
            setSelectedDateKey(null);
          }}
          className="text-[13.5px] font-bold tracking-tight cursor-pointer hover:opacity-75"
        >
          {monthGrid.monthLabel}
          {monthGrid.year !== now.getFullYear() ? ` ${monthGrid.year}` : ''}
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setViewMonthDate((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1));
              setSelectedDateKey(null);
            }}
            className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-65 hover:opacity-100 cursor-pointer"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMonthDate((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1));
              setSelectedDateKey(null);
            }}
            className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-65 hover:opacity-100 cursor-pointer"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 text-center text-[10px] font-semibold opacity-45 mb-1">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {monthGrid.cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className="h-7" />;
          const isSelected = selectedDateKey === cell.dateKey;
          const isWeekend = config.showWeekends !== false && idx % 7 >= 5;
          const dots = cell.events.slice(0, 3);
          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() =>
                setSelectedDateKey((prev) => (prev === cell.dateKey ? null : cell.dateKey))
              }
              className="h-7 flex flex-col items-center justify-center relative cursor-pointer group"
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11.5px] tabular-nums transition ${
                  cell.isToday
                    ? 'os-btn-accent font-bold shadow-2xs'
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
                          ? 'bg-[var(--os-accent)]'
                          : ev.kind === 'especial'
                            ? 'bg-emerald-500'
                            : 'bg-amber-400'
                      }`}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {(selectedDateKey || size === 'L') && (
        <div className="mt-2.5 pt-2.5 border-t border-black/5 dark:border-white/10 space-y-1">
          {(selectedDateKey ? selectedDayEvents : activitiesByDate[todayKey] || [])
            .slice(0, size === 'L' ? 5 : 3)
            .map((ev) => (
              <div key={ev.id} className="flex items-baseline gap-2 text-[11.5px]">
                <span className="font-mono text-[10.5px] font-semibold os-text-accent shrink-0 tabular-nums">
                  {ev.time && ev.time !== '00:00' ? ev.time : 'Día'}
                </span>
                <span className="truncate font-medium">{ev.title}</span>
              </div>
            ))}
          {selectedDateKey && selectedDayEvents.length === 0 && (
            <div className="text-[11px] opacity-55">Sin actividades oficiales este día.</div>
          )}
        </div>
      )}
    </div>
  );
}

// 2. ACTIVIDADES DE LA SEMANA (DIFERENCIA CLARAMENTE OFICIAL VS PERSONAL)
export function WeeklyActivitiesWidget({ size = 'M', config = {}, ctx }) {
  const { now, calendarFeed, weeklyPlans, prefs, updatePreferences } = ctx;
  const [adding, setAdding] = useState(false);
  const [timeDraft, setTimeDraft] = useState('09:00');
  const [textDraft, setTextDraft] = useState('');

  const customItems = prefs.widgets.customWeekItems || [];

  const mergedList = useMemo(() => {
    const personal =
      config.showPersonal === false
        ? []
        : customItems.map((it) => ({
            id: it.id,
            time: it.time || 'Nota',
            title: it.text,
            origin: 'personal',
          }));

    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const startKey = toDateKey(start);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const endKey = toDateKey(end);

    let cal = (calendarFeed.activities || []).filter(
      (a) => a.dateKey >= startKey && a.dateKey <= endKey
    );
    if (cal.length === 0) {
      cal = (calendarFeed.activities || []).filter((a) => a.dateKey >= startKey).slice(0, 4);
    }

    let official = cal.map((a) => {
      const [, m, d] = a.dateKey.split('-');
      return {
        id: a.id,
        time: a.time && a.time !== '00:00' ? a.time : `${Number(d)}/${Number(m)}`,
        title: a.title,
        origin: 'oficial',
      };
    });

    if (official.length === 0 && weeklyPlans?.length > 0) {
      const plan = weeklyPlans.find((p) => p.isCurrent) || weeklyPlans[0];
      official = (plan?.days || [])
        .flatMap((d) =>
          (d.items || []).map((it, idx) => ({
            id: `wp-${d.day}-${idx}`,
            time: d.day.slice(0, 3),
            title: typeof it === 'string' ? it : it.text || '',
            origin: 'oficial',
          }))
        )
        .filter((x) => x.title);
    }

    const maxCount = size === 'S' ? 2 : size === 'L' ? 7 : 4;
    return [...personal, ...official].slice(0, maxCount);
  }, [customItems, calendarFeed.activities, now, weeklyPlans, size, config.showPersonal]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!textDraft.trim()) return;
    const next = [
      { id: `cw-${Date.now()}`, time: timeDraft.trim() || 'Hoy', text: textDraft.trim() },
      ...customItems,
    ];
    updatePreferences({
      widgets: { ...prefs.widgets, customWeekItems: next },
    });
    setTextDraft('');
    setAdding(false);
  };

  const handleRemovePersonal = (id) => {
    const next = customItems.filter((x) => x.id !== id);
    updatePreferences({
      widgets: { ...prefs.widgets, customWeekItems: next },
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <CalendarIcon className="w-3.5 h-3.5 os-text-accent" />
          <h3 className="text-[12.5px] font-bold tracking-tight">Actividades de la Semana</h3>
        </div>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-65 hover:opacity-100 cursor-pointer"
          title="Añadir recordatorio personal"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="flex items-center gap-1.5">
          <input
            type="text"
            value={timeDraft}
            onChange={(e) => setTimeDraft(e.target.value)}
            placeholder="09:00"
            className="w-13 text-[11px] font-mono px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
          />
          <input
            type="text"
            required
            value={textDraft}
            onChange={(e) => setTextDraft(e.target.value)}
            placeholder="Recordatorio personal..."
            className="flex-1 text-[11.5px] px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
          />
          <button
            type="submit"
            className="px-2 py-1 rounded-lg os-btn-accent text-[10.5px] font-semibold cursor-pointer"
          >
            OK
          </button>
        </form>
      )}

      {mergedList.length > 0 ? (
        <ul className="space-y-1.5">
          {mergedList.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-2 text-[11.5px] group"
            >
              <div className="flex items-baseline gap-2 min-w-0 flex-1">
                <span className="font-mono font-semibold tabular-nums text-[10.5px] opacity-75 shrink-0 w-10">
                  {item.time}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-medium leading-snug">{item.title}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                    item.origin === 'personal'
                      ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                      : 'os-bg-accent-soft'
                  }`}
                >
                  {item.origin === 'personal' ? 'Personal' : 'Oficial'}
                </span>
                {item.origin === 'personal' && (
                  <button
                    type="button"
                    onClick={() => handleRemovePersonal(item.id)}
                    className="opacity-0 group-hover:opacity-70 hover:!opacity-100 text-[10px] px-0.5 cursor-pointer"
                    title="Eliminar nota personal"
                  >
                    ✕
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[11.5px] opacity-55">Sin actividades registradas esta semana.</p>
      )}
    </div>
  );
}

// 3. SUSTITUCIONES GENERALES
export function SubstitutionsGeneralWidget({ size = 'M', ctx }) {
  const { now, calendarFeed, onOpenAppById } = ctx;
  const todayKey = toDateKey(now);
  const subs = calendarFeed.substitutions || [];
  const todaySubs = subs.filter((s) => s.dateKey === todayKey);
  const upcoming = subs.filter((s) => s.dateKey > todayKey);
  const limit = size === 'S' ? 2 : size === 'L' ? 6 : 4;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => onOpenAppById('sustituciones-app')}
        className="w-full flex items-center justify-between text-left cursor-pointer group"
      >
        <div className="flex items-center gap-1.5">
          <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-[12.5px] font-bold tracking-tight">Sustituciones Hoy</h3>
        </div>
        <span className="text-[10.5px] font-semibold os-text-accent opacity-0 group-hover:opacity-100 transition">
          Abrir
        </span>
      </button>

      {todaySubs.length > 0 ? (
        <ul className="space-y-1.5">
          {todaySubs.slice(0, limit).map((sub) => (
            <li key={sub.id} className="text-[11.5px] flex items-baseline gap-2">
              <span className="font-mono font-semibold tabular-nums text-[10.5px] opacity-75 shrink-0">
                {sub.time || 'Hoy'}
              </span>
              <span className="truncate font-medium">
                {sub.substituteTeacher && sub.absentTeacher
                  ? `${sub.absentTeacher.split(' ')[0]} → ${sub.substituteTeacher.split(' ')[0]}`
                  : sub.title}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-1.5">
          <div className="text-[11.5px] opacity-70 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span>Sin sustituciones pendientes hoy</span>
          </div>
          {size !== 'S' &&
            upcoming.slice(0, 2).map((sub) => {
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
  );
}

// 4. MI HORARIO Y PRÓXIMA CLASE
export function MyScheduleWidget({ size = 'M', ctx }) {
  const { now, activeTeacher, onOpenSystemWindow } = ctx;

  if (!activeTeacher) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 os-text-accent" />
          <h3 className="text-[12.5px] font-bold">Mi Horario</h3>
        </div>
        <p className="text-[11.5px] opacity-65 leading-snug">
          Inicia sesión con tu cuenta @sanbuenaventura.org para ver tu sesión actual y próxima clase.
        </p>
      </div>
    );
  }

  const nonTeach = getMadridNonTeachingReason(now);
  const day = now.getDay();
  const isWeekend = day === 0 || day === 6;
  const dayIdx = isWeekend ? '0' : String(day - 1);
  const isInf = activeTeacher.stage === 'Infantil';
  const currentPid = !isWeekend && !nonTeach ? getCurrentPeriodId(now, isInf) : null;
  const daySchedule = TEACHER_SCHEDULES[activeTeacher.id]?.[dayIdx] || {};

  const rows = PERIOD_SLOTS_EP.filter((p) => !p.isBreak && !p.isLunch).map((p) => {
    const slot = daySchedule[p.id];
    const [code, aula, mat] = Array.isArray(slot) ? slot : slot ? ['L', slot.aula, slot.materia] : ['F', '', ''];
    return {
      ...p,
      code,
      aula: aula && aula !== 'Sin Aula' ? aula : '',
      materia: mat || (code === 'D' ? 'Guardia / Disp.' : 'Libre'),
      isCurrent: currentPid === p.id,
    };
  });

  const activeOrNext =
    rows.find((r) => r.isCurrent) || rows.find((r) => r.code === 'L' || r.code === 'D') || rows[0];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 os-text-accent" />
          <h3 className="text-[12.5px] font-bold truncate">
            {isWeekend || nonTeach ? 'Horario Lunes' : 'Mi Horario Hoy'}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onOpenSystemWindow('radar')}
          className="text-[10.5px] font-semibold os-text-accent cursor-pointer hover:underline"
        >
          Cuadrante
        </button>
      </div>

      {size === 'S' ? (
        <div className="p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
          <div className="text-[10.5px] font-mono opacity-70">{activeOrNext?.start}</div>
          <div className="text-xs font-bold truncate">{activeOrNext?.materia}</div>
          {activeOrNext?.aula && (
            <div className="text-[11px] os-text-accent font-semibold">{activeOrNext.aula}</div>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          {rows.slice(0, size === 'L' ? 6 : 4).map((r) => (
            <div
              key={r.id}
              className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-[11.5px] ${
                r.isCurrent ? 'os-bg-accent-soft font-bold' : ''
              }`}
            >
              <span className="font-mono text-[10.5px] opacity-70 shrink-0">{r.start}</span>
              <span className="truncate flex-1 font-medium">{r.materia}</span>
              {r.aula && <span className="text-[10.5px] font-semibold opacity-80">{r.aula}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 5. MIS SUSTITUCIONES
export function MySubstitutionsWidget({ ctx }) {
  const { osUser, activeTeacher, calendarFeed, now } = ctx;
  const teacherName = osUser?.name || activeTeacher?.name || '';

  if (!teacherName) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 os-text-accent" />
          <h3 className="text-[12.5px] font-bold">Mis Sustituciones</h3>
        </div>
        <p className="text-[11.5px] opacity-60">Requiere sesión @sanbuenaventura.org.</p>
      </div>
    );
  }

  const todayKey = toDateKey(now);
  const firstToken = teacherName.split(' ')[0].toLowerCase();
  const mine = (calendarFeed.substitutions || []).filter((s) => {
    if (s.dateKey < todayKey) return false;
    const hay = `${s.title} ${s.substituteTeacher || ''} ${s.absentTeacher || ''}`.toLowerCase();
    return firstToken.length >= 3 && hay.includes(firstToken);
  });

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <UserCheck className="w-3.5 h-3.5 os-text-accent" />
        <h3 className="text-[12.5px] font-bold">Mis Sustituciones</h3>
      </div>
      {mine.length > 0 ? (
        <ul className="space-y-1">
          {mine.slice(0, 3).map((s) => (
            <li key={s.id} className="text-[11.5px] flex items-baseline gap-2">
              <span className="font-mono text-[10.5px] os-text-accent font-bold">
                {s.time || s.dateKey.slice(5)}
              </span>
              <span className="truncate font-medium">{s.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-[11.5px] opacity-70 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>No tienes guardias asignadas hoy.</span>
        </div>
      )}
    </div>
  );
}

// 6. RADAR DE 27 AULAS
export function ClassroomRadarWidget({ size = 'M', config = {}, ctx }) {
  const { now, onOpenSystemWindow } = ctx;
  const stageFilter = config.stageFilter || 'all';

  const summary = useMemo(() => {
    const rooms = SCHOOL_CLASSROOMS.filter(
      (c) => stageFilter === 'all' || c.stage === stageFilter
    );
    const nonTeach = getMadridNonTeachingReason(now);
    const day = now.getDay();
    if (nonTeach || day === 0 || day === 6) {
      return { total: rooms.length, active: 0, statusLabel: nonTeach || 'Fin de semana' };
    }
    const dayIdx = String(day - 1);
    const pEp = getCurrentPeriodId(now, false);
    const pEi = getCurrentPeriodId(now, true);
    let occupied = 0;
    for (const room of rooms) {
      const pid = room.stage === 'Infantil' ? pEi : pEp;
      if (!pid || pid === 'REC' || pid === 'COM') continue;
      const hasTeacher = Object.values(TEACHER_SCHEDULES).some((sched) => {
        const slot = sched?.[dayIdx]?.[pid];
        const aula = Array.isArray(slot) ? slot[1] : slot?.aula;
        return aula === room.id || aula === room.name;
      });
      if (hasTeacher) occupied += 1;
    }
    return {
      total: rooms.length,
      active: occupied,
      statusLabel: occupied > 0 ? `${occupied}/${rooms.length} aulas en sesión` : 'Recreo / Fuera de aula',
    };
  }, [now, stageFilter]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-sky-500" />
          <h3 className="text-[12.5px] font-bold">Radar 27 Aulas</h3>
        </div>
        <button
          type="button"
          onClick={() => onOpenSystemWindow('radar')}
          className="text-[10.5px] font-semibold os-text-accent cursor-pointer hover:underline"
        >
          Abrir Radar
        </button>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-xl font-bold tabular-nums">{summary.total} aulas</span>
        <span className="text-[11px] opacity-70">{summary.statusLabel}</span>
      </div>
      {size !== 'S' && (
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="px-2.5 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
            <span className="opacity-65 block">Ed. Infantil</span>
            <span className="font-bold">9 grupos (3–5 años)</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
            <span className="opacity-65 block">Ed. Primaria</span>
            <span className="font-bold">18 grupos (1.º–6.º)</span>
          </div>
        </div>
      )}
    </div>
  );
}

// 7. CALENDARIO PERSONAL GOOGLE WORKSPACE
export function PersonalCalendarWidget({ size = 'M', ctx }) {
  const { osUser, workspaceDay, workspaceLoading, onOpenGoogleWorkspace } = ctx;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <CalendarIcon className="w-3.5 h-3.5 os-text-accent" />
          <h3 className="text-[12.5px] font-bold">Mi Google Calendar</h3>
        </div>
        <button
          type="button"
          onClick={() => onOpenGoogleWorkspace('https://calendar.google.com/calendar/r')}
          className="text-[10.5px] os-text-accent font-semibold cursor-pointer"
        >
          Abrir ↗
        </button>
      </div>

      {!osUser ? (
        <p className="text-[11.5px] opacity-60 flex items-center gap-1.5">
          <Lock className="w-3 h-3 shrink-0" />
          <span>Conecta @sanbuenaventura.org para sincronizar tu agenda personal.</span>
        </p>
      ) : workspaceLoading ? (
        <p className="text-[11.5px] opacity-60">Consultando Google Calendar...</p>
      ) : workspaceDay?.events?.length > 0 ? (
        <ul className="space-y-1.5">
          {workspaceDay.events.slice(0, size === 'L' ? 6 : 3).map((ev) => {
            const timeStr = ev.start?.includes('T')
              ? new Date(ev.start).toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Día';
            return (
              <li key={ev.id} className="text-[11.5px] flex items-baseline gap-2">
                <span className="font-mono text-[10.5px] os-text-accent font-semibold shrink-0">
                  {timeStr}
                </span>
                <a
                  href={ev.htmlLink || 'https://calendar.google.com'}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate font-medium hover:underline"
                >
                  {ev.title}
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-[11.5px] opacity-65">Sin citas personales pendientes hoy.</p>
      )}
    </div>
  );
}

// 8. AVISOS INSTITUCIONALES
export function InstitutionalNoticesWidget({ size = 'M', ctx }) {
  const { osUser, notices = [] } = ctx;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Bell className="w-3.5 h-3.5 text-amber-500" />
        <h3 className="text-[12.5px] font-bold">Avisos Institucionales</h3>
      </div>

      {!osUser ? (
        <p className="text-[11.5px] opacity-60">
          Los comunicados internos del claustro requieren sesión @sanbuenaventura.org.
        </p>
      ) : notices.length > 0 ? (
        <ul className="space-y-2">
          {notices.slice(0, size === 'L' ? 4 : 2).map((n) => (
            <li
              key={n.id}
              className="p-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] text-[11.5px]"
            >
              <div className="font-bold truncate">{n.title}</div>
              <div className="opacity-75 line-clamp-2 text-[11px] mt-0.5">
                {n.content || n.body}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[11.5px] opacity-60">No hay comunicados nuevos en el tablón.</p>
      )}
    </div>
  );
}

// 9. CORREO INSTITUCIONAL (LANZADOR HONESTO MÍNIMOS PRIVILEGIOS)
export function MailLauncherWidget({ ctx }) {
  const { osUser, onOpenGoogleWorkspace } = ctx;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Mail className="w-3.5 h-3.5 text-rose-500" />
          <h3 className="text-[12.5px] font-bold">Gmail Docente</h3>
        </div>
        {osUser?.email && (
          <span className="text-[10px] opacity-60 truncate max-w-[130px]">{osUser.email}</span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => onOpenGoogleWorkspace('https://mail.google.com/mail/')}
          className="px-2.5 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.08] text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1"
        >
          <span>Recibidos</span>
          <ExternalLink className="w-3 h-3 opacity-65" />
        </button>
        <button
          type="button"
          onClick={() => onOpenGoogleWorkspace('https://mail.google.com/mail/?view=cm&fs=1')}
          className="px-2.5 py-1.5 rounded-xl os-btn-accent text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1"
        >
          <span>Redactar</span>
        </button>
      </div>
    </div>
  );
}

// 10. DOCUMENTOS RECIENTES DE GOOGLE DRIVE
export function DriveRecentWidget({ size = 'M', ctx }) {
  const { osUser, workspaceDay, workspaceLoading, onOpenGoogleWorkspace } = ctx;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <FolderOpen className="w-3.5 h-3.5 text-sky-600" />
          <h3 className="text-[12.5px] font-bold">Recientes en Drive</h3>
        </div>
        <button
          type="button"
          onClick={() => onOpenGoogleWorkspace('https://drive.google.com/drive/recent')}
          className="text-[10.5px] font-semibold os-text-accent cursor-pointer"
        >
          Drive ↗
        </button>
      </div>

      {!osUser ? (
        <p className="text-[11.5px] opacity-60 flex items-center gap-1.5">
          <Lock className="w-3 h-3 shrink-0" />
          <span>Inicia sesión para consultar tus documentos recientes.</span>
        </p>
      ) : workspaceLoading ? (
        <p className="text-[11.5px] opacity-60">Cargando archivos de Google Drive...</p>
      ) : workspaceDay?.files?.length > 0 ? (
        <ul className="space-y-1.5">
          {workspaceDay.files.slice(0, size === 'L' ? 6 : 4).map((f) => (
            <li key={f.id} className="text-[11.5px] flex items-center justify-between gap-2">
              <a
                href={f.url}
                target="_blank"
                rel="noreferrer"
                className="truncate font-medium hover:underline flex-1"
              >
                {f.name}
              </a>
              <ExternalLink className="w-3 h-3 opacity-45 shrink-0" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[11.5px] opacity-60">
          Pulsa Drive ↗ para abrir tu unidad @sanbuenaventura.org.
        </p>
      )}
    </div>
  );
}

// 11. PROGRAMACIÓN SEMANAL DEL CLAUSTRO
export function WeeklyPlanWidget({ size = 'M', ctx }) {
  const { weeklyPlans = [] } = ctx;
  const plan = weeklyPlans.find((p) => p.isCurrent) || weeklyPlans[0];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <ClipboardList className="w-3.5 h-3.5 os-text-accent" />
        <h3 className="text-[12.5px] font-bold truncate">Programación Semanal</h3>
      </div>
      {plan ? (
        <div className="space-y-1.5 text-[11.5px]">
          <div className="font-semibold leading-snug">{plan.weekTitle}</div>
          {plan.summary && (
            <p className={`opacity-75 text-[11px] ${size === 'L' ? '' : 'line-clamp-2'}`}>
              {plan.summary}
            </p>
          )}
        </div>
      ) : (
        <p className="text-[11.5px] opacity-60">Sin circular semanal activa.</p>
      )}
    </div>
  );
}

// 12. PROTOCOLO DE LLUVIA
export function RainProtocolWidget({ ctx }) {
  const { rainModeToday, onToggleRainMode, onOpenRainProtocol, activeTeacher } = ctx;
  const teacherRain = useMemo(
    () => getRainProtocolForTeacher(activeTeacher),
    [activeTeacher]
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <CloudRain className="w-3.5 h-3.5 text-sky-500" />
          <h3 className="text-[12.5px] font-bold">Protocolo de Lluvia</h3>
        </div>
        <button
          type="button"
          onClick={onToggleRainMode}
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
            rainModeToday
              ? 'os-btn-accent'
              : 'bg-black/5 dark:bg-white/10 opacity-75 hover:opacity-100'
          }`}
        >
          {rainModeToday ? 'Activo' : 'Normal'}
        </button>
      </div>

      {teacherRain ? (
        <div className="text-[11px] space-y-0.5">
          <div className="font-semibold">{teacherRain.gradeLabel}</div>
          <div className="opacity-75">Patio: {teacherRain.patio}</div>
          <div className="opacity-75">Salida: {teacherRain.recogida}</div>
        </div>
      ) : (
        <p className="text-[11px] opacity-70">
          Distribución oficial de patios cubiertos y salidas por pabellones.
        </p>
      )}

      <button
        type="button"
        onClick={onOpenRainProtocol}
        className="text-[11px] font-semibold os-text-accent hover:underline cursor-pointer"
      >
        Ver cuadrante completo →
      </button>
    </div>
  );
}

// 13. COMEDOR ESCOLAR
export function DiningHallWidget({ ctx }) {
  const { now, onOpenAppById } = ctx;
  const mins = now.getHours() * 60 + now.getMinutes();
  const inDiningShift = mins >= 12 * 60 + 15 && mins < 14 * 60 + 30;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Utensils className="w-3.5 h-3.5 text-orange-500" />
          <h3 className="text-[12.5px] font-bold">Comedor Escolar</h3>
        </div>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
            inDiningShift
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-black/5 dark:bg-white/10 opacity-70'
          }`}
        >
          {inDiningShift ? 'En turno' : '12:30–14:15'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onOpenAppById('comedor')}
          className="px-2.5 py-1.5 rounded-xl os-btn-accent text-[11px] font-semibold cursor-pointer"
        >
          Pase de lista
        </button>
        <button
          type="button"
          onClick={() => onOpenAppById('incidencias-comedor')}
          className="px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 text-[11px] font-semibold cursor-pointer"
        >
          Incidencias EI
        </button>
      </div>
    </div>
  );
}

// 14. PASTORAL (10' CON DIOS)
export function PastoralWidget({ ctx }) {
  const { activeTeacher, onOpenAppById } = ctx;
  const preferInfantil = activeTeacher?.stage === 'Infantil' || /1\.?º|2\.?º/i.test(activeTeacher?.dept || '');

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Sun className="w-3.5 h-3.5 text-amber-500" />
        <h3 className="text-[12.5px] font-bold">10' con Dios · Pastoral</h3>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onOpenAppById('pastoral-ei')}
          className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer ${
            preferInfantil ? 'os-btn-accent' : 'bg-black/5 dark:bg-white/10'
          }`}
        >
          EI, 1.º y 2.º
        </button>
        <button
          type="button"
          onClick={() => onOpenAppById('pastoral-ep')}
          className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer ${
            !preferInfantil ? 'os-btn-accent' : 'bg-black/5 dark:bg-white/10'
          }`}
        >
          3.º a 6.º EP
        </button>
      </div>
    </div>
  );
}

// 15. NOTAS RÁPIDAS
export function QuickNotesWidget({ size = 'M', ctx }) {
  const { prefs, updatePreferences } = ctx;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <StickyNote className="w-3.5 h-3.5 text-amber-500" />
        <h3 className="text-[12.5px] font-bold">Notas Rápidas</h3>
      </div>
      <textarea
        rows={size === 'L' ? 5 : size === 'S' ? 2 : 3}
        value={prefs.widgets.quickNote || ''}
        onChange={(e) =>
          updatePreferences({
            widgets: { ...prefs.widgets, quickNote: e.target.value },
          })
        }
        placeholder="Apunta un recordatorio rápido para tu jornada..."
        className="w-full text-[11.5px] leading-relaxed p-2 rounded-xl bg-black/[0.035] dark:bg-white/[0.06] outline-none resize-none"
      />
    </div>
  );
}

// 16. TAREAS PERSONALES
export function PersonalTodosWidget({ size = 'M', ctx }) {
  const { prefs, updatePreferences } = ctx;
  const [draft, setDraft] = useState('');
  const todos = prefs.widgets.personalTodos || [];

  const addTodo = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const next = [{ id: `td-${Date.now()}`, text: draft.trim(), done: false }, ...todos];
    updatePreferences({ widgets: { ...prefs.widgets, personalTodos: next } });
    setDraft('');
  };

  const toggleTodo = (id) => {
    const next = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    updatePreferences({ widgets: { ...prefs.widgets, personalTodos: next } });
  };

  const removeTodo = (id) => {
    const next = todos.filter((t) => t.id !== id);
    updatePreferences({ widgets: { ...prefs.widgets, personalTodos: next } });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <CheckSquare className="w-3.5 h-3.5 os-text-accent" />
          <h3 className="text-[12.5px] font-bold">Tareas Personales</h3>
        </div>
        <span className="text-[10.5px] opacity-60">
          {todos.filter((t) => !t.done).length} pend.
        </span>
      </div>

      <form onSubmit={addTodo} className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Añadir tarea..."
          className="flex-1 text-[11.5px] px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.08] outline-none"
        />
        <button
          type="submit"
          className="px-2 py-1 rounded-lg os-btn-accent text-[11px] font-semibold cursor-pointer"
        >
          +
        </button>
      </form>

      <ul className="space-y-1 max-h-36 overflow-y-auto">
        {todos.slice(0, size === 'L' ? 8 : 5).map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-2 text-[11.5px] group">
            <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => toggleTodo(t.id)}
                className="accent-[var(--os-accent)]"
              />
              <span className={`truncate ${t.done ? 'line-through opacity-45' : ''}`}>
                {t.text}
              </span>
            </label>
            <button
              type="button"
              onClick={() => removeTodo(t.id)}
              className="opacity-0 group-hover:opacity-65 hover:!opacity-100 text-[10px] cursor-pointer"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 17. CUENTA ATRÁS PARA EVENTOS
export function EventCountdownWidget({ ctx }) {
  const { now, prefs, updatePreferences } = ctx;
  const [editing, setEditing] = useState(false);
  const cfg = prefs.widgets.countdown || {
    label: 'Cierre de Evaluación',
    targetDate: '2027-03-19T14:15',
  };
  const [labelDraft, setLabelDraft] = useState(cfg.label);
  const [dateDraft, setDateDraft] = useState(cfg.targetDate);

  const targetMs = new Date(cfg.targetDate).getTime();
  const diffMs = Number.isFinite(targetMs) ? Math.max(0, targetMs - now.getTime()) : 0;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 min-w-0">
          <Timer className="w-3.5 h-3.5 os-text-accent shrink-0" />
          <h3 className="text-[12.5px] font-bold truncate">{cfg.label}</h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setLabelDraft(cfg.label);
            setDateDraft(cfg.targetDate);
            setEditing((v) => !v);
          }}
          className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 opacity-60 hover:opacity-100 cursor-pointer"
          title="Configurar evento"
        >
          <Pencil className="w-3 h-3" />
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updatePreferences({
              widgets: {
                ...prefs.widgets,
                countdown: { label: labelDraft.trim() || 'Evento', targetDate: dateDraft },
              },
            });
            setEditing(false);
          }}
          className="space-y-1.5 text-[11px]"
        >
          <input
            type="text"
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            className="w-full px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
          />
          <div className="flex items-center gap-1">
            <input
              type="datetime-local"
              value={dateDraft}
              onChange={(e) => setDateDraft(e.target.value)}
              className="flex-1 px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 outline-none"
            />
            <button type="submit" className="px-2 py-1 rounded-lg os-btn-accent font-bold">
              OK
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tabular-nums os-text-accent">{days}d</span>
          <span className="text-sm font-semibold tabular-nums opacity-75">{hours}h</span>
          <span className="text-[11px] opacity-55 ml-auto">
            {Number.isFinite(targetMs)
              ? new Date(targetMs).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
              : ''}
          </span>
        </div>
      )}
    </div>
  );
}

// 18. APLICACIONES FAVORITAS
export function FavoriteAppsWidget({ size = 'M', ctx }) {
  const { prefs, appsById, onOpenApp } = ctx;
  const favApps = (prefs.favorites || [])
    .map((id) => appsById[id])
    .filter(Boolean)
    .slice(0, size === 'S' ? 4 : size === 'L' ? 9 : 6);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Star className="w-3.5 h-3.5 text-amber-500" />
        <h3 className="text-[12.5px] font-bold">Favoritas</h3>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {favApps.map((app) => (
          <button
            key={app.id}
            type="button"
            onClick={() => onOpenApp(app)}
            className="flex flex-col items-center gap-1 p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
          >
            <OsAppIcon app={app} variant="small" />
            <span className="text-[10px] font-medium truncate max-w-full">
              {app.desktopLabel || app.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// 19. AIUDATECA · PROMPTS DUA
export function AiudatecaDuaWidget({ size = 'M', ctx }) {
  const { onOpenAppById } = ctx;
  const [copiedId, setCopiedId] = useState(null);
  const prompts = DUA_PROMPTS.slice(0, size === 'L' ? 4 : 2);

  const copyPrompt = (p) => {
    navigator.clipboard?.writeText(p.template);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <h3 className="text-[12.5px] font-bold">La AIudateca · DUA</h3>
        </div>
        <button
          type="button"
          onClick={() => onOpenAppById('aiudateca')}
          className="text-[10.5px] font-semibold os-text-accent cursor-pointer hover:underline"
        >
          Abrir
        </button>
      </div>

      <div className="space-y-1.5">
        {prompts.map((p) => (
          <div
            key={p.id}
            className="p-2 rounded-xl bg-black/[0.035] dark:bg-white/[0.06] flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold truncate">{p.title}</div>
              <div className="text-[10px] opacity-60 truncate">{p.stage}</div>
            </div>
            <button
              type="button"
              onClick={() => copyPrompt(p)}
              title="Copiar plantilla DUA"
              className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer shrink-0"
            >
              {copiedId === p.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 opacity-70" />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// 20. PUENTE DIRECTO GEMINI & NOTEBOOKLM
export function GeminiNotebookBridgeWidget({ size = 'M', ctx }) {
  const { osUser, activeTeacher, prefs, onOpenGoogleWorkspace, onOpenSystemWindow } = ctx;
  const [quickPrompt, setQuickPrompt] = useState('');
  const savedNotebooks = prefs.aiBridge?.notebooks || [];

  const buildAuthUrl = (rawUrl) => {
    try {
      const u = new URL(rawUrl);
      const email = osUser?.email || activeTeacher?.email || '';
      if (email && u.hostname.endsWith('google.com')) u.searchParams.set('authuser', email);
      return u.toString();
    } catch {
      return rawUrl;
    }
  };

  const handleQuickSend = (e) => {
    e.preventDefault();
    if (quickPrompt.trim()) {
      const stage = activeTeacher?.stage || osUser?.stage || 'Infantil y Primaria';
      navigator.clipboard?.writeText(
        `Contexto: Docente de ${stage} en Colegio San Buenaventura.\n\n${quickPrompt.trim()}`
      );
      setQuickPrompt('');
    }
    onOpenGoogleWorkspace('https://gemini.google.com/app');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <h3 className="text-[12.5px] font-bold tracking-tight">Gemini & NotebookLM</h3>
        </div>
        <button
          type="button"
          onClick={() => onOpenSystemWindow('ai-bridge')}
          className="text-[10.5px] font-semibold os-text-accent hover:underline cursor-pointer"
        >
          Puente IA
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onOpenGoogleWorkspace('https://gemini.google.com/app')}
          className="px-2.5 py-1.5 rounded-xl os-btn-accent text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
        >
          <span>Gemini</span>
          <ExternalLink className="w-3 h-3 opacity-80" />
        </button>
        <button
          type="button"
          onClick={() => onOpenGoogleWorkspace('https://notebooklm.google.com/')}
          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
        >
          <span>NotebookLM</span>
          <ExternalLink className="w-3 h-3 opacity-80" />
        </button>
      </div>

      {size !== 'S' && (
        <form onSubmit={handleQuickSend} className="flex items-center gap-1.5">
          <input
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Preparar consulta para Gemini..."
            className="flex-1 text-[11px] px-2.5 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.08] outline-none"
          />
          <button
            type="submit"
            title="Copiar consulta y abrir Gemini"
            className="px-2 py-1.5 rounded-xl bg-black/[0.06] dark:bg-white/10 hover:bg-black/10 text-[10.5px] font-bold cursor-pointer"
          >
            ↗
          </button>
        </form>
      )}

      {size !== 'S' && savedNotebooks.length > 0 && (
        <div className="space-y-1 pt-0.5">
          {savedNotebooks.slice(0, size === 'L' ? 4 : 2).map((nb) => (
            <a
              key={nb.id}
              href={buildAuthUrl(nb.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-black/[0.035] dark:bg-white/[0.06] hover:bg-black/[0.07] text-[11px]"
            >
              <span className="font-medium truncate">📓 {nb.title}</span>
              <ExternalLink className="w-3 h-3 opacity-55 shrink-0" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export const WIDGET_COMPONENTS = {
  'calendar-month': CalendarMonthWidget,
  'weekly-activities': WeeklyActivitiesWidget,
  'substitutions-general': SubstitutionsGeneralWidget,
  'my-schedule': MyScheduleWidget,
  'my-substitutions': MySubstitutionsWidget,
  'classroom-radar': ClassroomRadarWidget,
  'personal-calendar': PersonalCalendarWidget,
  'institutional-notices': InstitutionalNoticesWidget,
  'mail-launcher': MailLauncherWidget,
  'drive-recent': DriveRecentWidget,
  'weekly-plan': WeeklyPlanWidget,
  'rain-protocol': RainProtocolWidget,
  'dining-hall': DiningHallWidget,
  'pastoral': PastoralWidget,
  'quick-notes': QuickNotesWidget,
  'personal-todos': PersonalTodosWidget,
  'event-countdown': EventCountdownWidget,
  'favorite-apps': FavoriteAppsWidget,
  'aiudateca-dua': AiudatecaDuaWidget,
  'gemini-notebook-bridge': GeminiNotebookBridgeWidget,
};

export function RenderWidgetInstance({ instance, ctx, editMode = false, onRemove, onResize, onMove }) {
  const Comp = WIDGET_COMPONENTS[instance.widgetId];
  if (!Comp) return null;

  return (
    <div className="os-surface-widget p-4 relative group transition-all">
      {editMode && (
        <div className="flex items-center justify-between gap-1 mb-2 pb-1.5 border-b border-black/5 dark:border-white/10 text-[10.5px]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onMove?.(instance.instanceId, -1)}
              className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 cursor-pointer"
              title="Subir"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => onMove?.(instance.instanceId, 1)}
              className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 cursor-pointer"
              title="Bajar"
            >
              ↓
            </button>
          </div>
          <div className="flex items-center gap-1">
            {['S', 'M', 'L'].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onResize?.(instance.instanceId, sz)}
                className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                  instance.size === sz ? 'os-btn-accent' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {sz}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onRemove?.(instance.instanceId)}
              className="ml-1 px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 font-bold cursor-pointer"
              title="Quitar widget"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      <Comp size={instance.size || 'M'} config={instance.config || {}} ctx={ctx} />
    </div>
  );
}
