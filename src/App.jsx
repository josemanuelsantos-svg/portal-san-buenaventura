import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import IconRenderer from './components/IconHelper';
import ErrorBoundary from './components/ErrorBoundary';
import SubstitutionEngineTab from './components/SubstitutionEngineTab';
import SanBuenaventuraOsBar from './components/SanBuenaventuraOsBar';
import SanBuenaventuraOsDesktop from './components/SanBuenaventuraOsDesktop';
import { launchSsoApp } from './services/osAuth';
import { DUA_CATEGORIES, DUA_PROMPTS } from './data/duaPrompts';
import {
  SCHOOL_TEACHERS,
  SCHOOL_CLASSROOMS,
  INFANTIL_CLASSROOMS,
  PRIMARIA_CLASSROOMS,
  SCHEDULE_PERIOD_COLUMNS,
  SCHEDULE_PERIOD_COLUMNS_INFANTIL,
  TEACHER_SCHEDULES,
  DANIEL_ASENJO_DRIVE_URL,
  DANIEL_ASENJO_CUSTOM_TIMETABLE,
  DANIEL_ASENJO_STUDENTS,
  DANIEL_ASENJO_OBSERVATIONS,
  DANIEL_ASENJO_MATRIX_SLOTS,
  MARIA_VAZQUEZ_CUSTOM_TIMETABLE,
  MARIA_VAZQUEZ_STUDENTS,
  MARIA_VAZQUEZ_OBSERVATIONS,
  MARIA_VAZQUEZ_MATRIX_SLOTS,
  SCHOOL_SUPPORT_ASSIGNMENTS,
  getSupportForSession,
  formatSupportText,
  INFANTIL_TUTOR_LETTERS,
  INFANTIL_PATIO_NOVEMBER_2026,
  INFANTIL_PATIO_WEEKS_NOVEMBER_2026,
  getInfantilPatioInfo,
  getInfantilPatioLetterForDate,
  getInfantilPatioWeeksForMonth,
  getMadridNonTeachingReason,
  PRIMARIA_PATIO_ASSIGNMENTS,
  PRIMARIA_PATIO_GRID,
  getPrimariaPatioInfo,
  OFRENDA_ALMUDENA_DATA,
  getOfrendaForClassroom,
  getOfrendaForTeacher,
  getRainProtocolForTeacher
} from './data/schoolSchedules';

function GoogleTauFranciscanLogo({ className = "w-14 h-14" }) {
  return (
    <img
      src="/app-logo.png"
      alt="Logo Colegio San Buenaventura"
      className={className + " object-cover rounded-xl sm:rounded-2xl shadow-sm ring-1 ring-slate-900/10 dark:ring-white/15"}
    />
  );
}

const SCHOOL_PERIODS = [
  { id: "1H", name: "1.ª Hora Mañana", start: "09:00", end: "09:45", type: "class", nextEvent: "2.ª Hora" },
  { id: "2H", name: "2.ª Hora Mañana", start: "09:45", end: "10:30", type: "class", nextEvent: "☕ Recreo" },
  { id: "REC", name: "☕ Recreo / Patio", start: "10:30", end: "11:00", type: "break", nextEvent: "3.ª Hora" },
  { id: "3H", name: "3.ª Hora Mañana", start: "11:00", end: "11:45", type: "class", nextEvent: "4.ª Hora" },
  { id: "4H", name: "4.ª Hora Mañana", start: "11:45", end: "12:30", type: "class", nextEvent: "🍽️ Comedor / Mediodía" },
  { id: "COM", name: "🍽️ Comedor & Mediodía", start: "12:30", end: "14:15", type: "lunch", nextEvent: "5.ª Hora (Tarde)" },
  { id: "5H", name: "5.ª Hora (Tarde)", start: "14:15", end: "15:15", type: "class", nextEvent: "6.ª Hora (Tarde)" },
  { id: "6H", name: "6.ª Hora (Tarde)", start: "15:15", end: "16:15", type: "class", nextEvent: "Claustro / Salida" },
  { id: "CLAU", name: "👥 Reuniones / Extraescolares", start: "16:15", end: "18:00", type: "meeting", nextEvent: "Fin de Jornada" }
];


function formatShortAula(aula) {
  if (!aula) return "";
  if (aula.includes("/")) {
    return aula.split("/").map(s => formatShortAula(s.trim())).join(" / ");
  }
  const mInf = aula.match(/^(\d)\s*años?[- ]*([A-C])$/i);
  if (mInf) return `${mInf[1]}º${mInf[2].toUpperCase()}`;
  const mPrim = aula.match(/^(\d)º?\s*EP[- ]*([A-C])$/i);
  if (mPrim) return `${mPrim[1]}º${mPrim[2].toUpperCase()}`;
  return aula;
}

function formatShortSubject(materia) {
  if (!materia) return "";
  const m = materia.trim();
  if (m.startsWith("Apoyo")) return m;
  // Infantil
  if (m.includes("Descubrimiento")) return "Desc. Entorno";
  if (m.includes("Comunicación") || m.includes("representación")) return "Comunicación";
  if (m.includes("Crecimiento")) return "Crec. Armonía";
  // Asignaturas específicas de Primaria
  if (m.includes("musical") || m.includes("Música")) return "Música";
  if (m.includes("Valores")) return "Valores";
  if (m.includes("Plástica") || m.includes("Artística")) return "Plástica";
  if (m.includes("Lengua Castellana") || m.includes("Lengua y Literatura")) return "Lengua";
  if (m.includes("Ciencias de la Naturaleza") || m.includes("Naturales")) return "C. Naturales";
  if (m.includes("Ciencias Sociales") || m.includes("Sociales")) return "C. Sociales";
  if (m.includes("Educación Física") || m.includes("Ed. Física")) return "Ed. Física";
  if (m.includes("Robótica") || m.includes("robótica") || m.includes("Programación")) return "Robótica";
  if (m.includes("extranjera") || m.includes("Inglés") || m.includes("Ingles")) return "Inglés";
  if (m.includes("Psicomotricidad")) return "Psicomotricidad";
  if (m.includes("Matemáticas")) return "Matemáticas";
  if (m.includes("Religión")) return "Religión";
  if (m.startsWith("PT ") && m.length > 20) {
    return m.split("(")[0].trim();
  }
  return m;
}

function getLivePeriodId(now = new Date(), isInfantil = false) {
  const mins = now.getHours() * 60 + now.getMinutes();
  if (isInfantil) {
    if (mins >= 8 * 60 + 45 && mins < 9 * 60 + 30) return "1H";
    if (mins >= 9 * 60 + 30 && mins < 10 * 60 + 0) return "2H";
    if (mins >= 10 * 60 + 0 && mins < 10 * 60 + 30) return "REC";
    if (mins >= 10 * 60 + 30 && mins < 11 * 60 + 15) return "3H";
    if (mins >= 11 * 60 + 15 && mins < 12 * 60 + 15) return "4H";
    if (mins >= 12 * 60 + 15 && mins < 14 * 60 + 0) return "COM";
    if (mins >= 14 * 60 + 0 && mins < 15 * 60 + 0) return "5H";
    if (mins >= 15 * 60 + 0 && mins < 16 * 60 + 0) return "6H";
    return "1H";
  }
  if (mins >= 9 * 60 && mins < 9 * 60 + 45) return "1H";
  if (mins >= 9 * 60 + 45 && mins < 10 * 60 + 30) return "2H";
  if (mins >= 10 * 60 + 30 && mins < 11 * 60 + 45) return "3H";
  if (mins >= 11 * 60 + 45 && mins < 12 * 60 + 30) return "4H";
  if (mins >= 12 * 60 + 30 && mins < 15 * 60 + 15) return "5H";
  if (mins >= 15 * 60 + 15 && mins < 16 * 60 + 30) return "6H";
  return "1H";
}

function getTeacherLiveStatus(teacher, now = new Date()) {
  if (!teacher) return { state: "off", label: "" };
  const nonTeach = getMadridNonTeachingReason(now);
  if (nonTeach) {
    return { state: "off", label: nonTeach };
  }
  const day = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  if (day === 0 || day === 6 || mins < 8 * 60 + 45 || mins >= 16 * 60 + 30) {
    return { state: "off", label: "Fuera de horario" };
  }
  const dayIdx = String(day - 1);
  if (teacher.id === "dasenjo" || teacher.id === "mvazquez") {
    const customTable = teacher.id === "dasenjo" ? DANIEL_ASENJO_CUSTOM_TIMETABLE : MARIA_VAZQUEZ_CUSTOM_TIMETABLE;
    const sessions = customTable[dayIdx] || [];
    for (let i = 0; i < sessions.length; i++) {
      const ses = sessions[i];
      const [sH, sM] = ses.start.split(":").map(Number);
      const [eH, eM] = ses.end.split(":").map(Number);
      if (mins >= sH * 60 + sM && mins < eH * 60 + eM) {
        const g = ses.aula ? formatShortAula(ses.aula) : "Sesión";
        const m = ses.materia ? formatShortSubject(ses.materia) : "Apoyo";
        return { state: "class", label: `${g} · ${m}` };
      }
    }
    if (mins >= 10 * 60 + 30 && mins < 11 * 60) return { state: "break", label: "Recreo" };
    return { state: "free", label: "Coordinación / Apoyo" };
  }
  const isInf = teacher.stage === "Infantil";
  if (!isInf && mins >= 10 * 60 + 30 && mins < 11 * 60) return { state: "break", label: "Recreo" };
  if (!isInf && mins >= 12 * 60 + 30 && mins < 14 * 60 + 30) return { state: "lunch", label: "Comedor" };
  const pId = getLivePeriodId(now, isInf);
  if (pId === "REC") return { state: "break", label: "Recreo" };
  if (pId === "COM") return { state: "lunch", label: "Comedor" };
  const slot = TEACHER_SCHEDULES[teacher.id]?.[dayIdx]?.[pId];
  if (!slot) return { state: "free", label: "Sin clase lectiva" };
  const [typeCode, rawAula, rawMat] = Array.isArray(slot) ? slot : ["L", slot.aula, slot.materia];
  if (typeCode === "D") {
    return { state: "support", label: rawMat ? `Disp. · ${formatShortSubject(rawMat)}` : "Disponible / Guardia" };
  }
  if (typeCode !== "L") return { state: "free", label: "Sin clase lectiva" };
  const aula = rawAula && rawAula !== "Sin Aula" ? formatShortAula(rawAula) : "";
  const mat = rawMat ? formatShortSubject(rawMat) : "";
  const txt = [aula, mat].filter(Boolean).join(" · ");
  return { state: "class", label: txt || "En clase" };
}


function playTimerChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // Do5, Mi5, Sol5, Do6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + idx * 0.16 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.16 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.7);
    });
  } catch (e) {}
}

function renderFormattedText(text) {
  if (!text || typeof text !== "string") return text;
  const tokenRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s)]+)/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      const label = match[1];
      const url = match[2];
      parts.push(
        <a
          key={`md-${match.index}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-lg bg-tau-soft text-tau hover:opacity-85 border border-tau font-bold text-[11px] transition shadow-2xs align-baseline underline-offset-2 hover:underline"
        >
          <span>{label}</span>
          <IconRenderer name="ArrowUpRight" className="w-3 h-3 shrink-0" />
        </a>
      );
    } else if (match[3]) {
      const url = match[3].replace(/[.,;]+$/, "");
      const trailing = match[3].slice(url.length);
      let shortLabel = "Abrir enlace";
      try {
        const parsed = new URL(url);
        shortLabel = parsed.hostname.replace(/^www\./, "");
      } catch (e) {}
      parts.push(
        <a
          key={`url-${match.index}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-lg bg-tau-soft text-tau hover:opacity-85 border border-tau font-bold text-[11px] transition shadow-2xs align-baseline"
        >
          <span>🔗 {shortLabel}</span>
          <IconRenderer name="ArrowUpRight" className="w-3 h-3 shrink-0" />
        </a>
      );
      if (trailing) parts.push(trailing);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

function renderEditorialEmail(fullText) {
  if (!fullText || typeof fullText !== "string") return null;
  const blocks = fullText.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);

  return (
    <div className="space-y-4">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
        const firstLine = lines[0] || "";
        const isAllCapsHeading =
          lines.length > 1 &&
          firstLine.length >= 4 &&
          firstLine.length <= 75 &&
          firstLine === firstLine.toUpperCase() &&
          /[A-ZÁÉÍÓÚÑ]/.test(firstLine);
        const isDashHeading =
          lines.length > 1 &&
          firstLine.length <= 70 &&
          !firstLine.endsWith(".") &&
          !firstLine.endsWith(":") &&
          (firstLine.includes(" – ") || firstLine.includes(" - ") || /^(Reuniones|Juntas|Semana|Nuevo horario|Comienzo|Previsión|Educación Vial|Hoja de pagos|Personas autorizadas|Museo Naval|Repesca)/i.test(firstLine));

        const isGospelReflection = /Evangelio|mirada franciscana|viña|banquete|piedra angular/i.test(block);

        if (isGospelReflection) {
          return (
            <div
              key={bIdx}
              className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-amber-50/80 dark:from-amber-950/30 dark:via-slate-900 dark:to-amber-950/20 border border-amber-200/90 dark:border-amber-500/30 shadow-xs space-y-2"
            >
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-extrabold text-xs uppercase tracking-wider">
                <span>🕊️</span>
                <span>Reflexión Pedagógica & Franciscana</span>
              </div>
              <div className="space-y-2 text-xs sm:text-[13px] text-amber-950/90 dark:text-amber-100/90 leading-relaxed italic">
                {lines.map((line, lIdx) => (
                  <p key={lIdx}>{renderFormattedText(line)}</p>
                ))}
              </div>
            </div>
          );
        }

        if (isAllCapsHeading || isDashHeading) {
          const bodyLines = lines.slice(1);
          return (
            <div
              key={bIdx}
              className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-2"
            >
              <h4 className="font-extrabold text-xs sm:text-sm text-stone-900 dark:text-amber-200 flex items-center gap-2 border-b border-stone-100 dark:border-slate-800/80 pb-1.5">
                <span className="w-2 h-2 rounded-full bg-[#6D4C3D] shrink-0"></span>
                <span>{firstLine}</span>
              </h4>
              <div className="space-y-1.5 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                {bodyLines.map((line, lIdx) => (
                  <p key={lIdx}>{renderFormattedText(line)}</p>
                ))}
              </div>
            </div>
          );
        }

        return (
          <div key={bIdx} className="space-y-1.5 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed px-1">
            {lines.map((line, lIdx) => (
              <p key={lIdx}>{renderFormattedText(line)}</p>
            ))}
          </div>
        );
      })}
    </div>
  );
}


// WIDGET INTELIGENTE: EN DIRECTO / PRÓXIMA SESIÓN DOCENTE (PROPUESTA 1)
function LiveTeacherNextClassBanner({
  myTeacherObj,
  activeDayForSchedule,
  currentWeekdayIdx,
  onOpenSchedule,
  onOpenClassroomKit,
  onOpenDuaAssistant
}) {
  const [nowDate, setNowDate] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNowDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!myTeacherObj) return null;

  const dayOfWeek = nowDate.getDay(); // 0 Sun, 6 Sat
  const nonTeachingReason = getMadridNonTeachingReason(nowDate);
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 || Boolean(nonTeachingReason);
  const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
  const nowSecs = nowDate.getSeconds();

  const isInf = myTeacherObj.stage === "Infantil";
  const patioInfo = isInf ? getInfantilPatioInfo(myTeacherObj.id, nowDate) : null;
  const primariaPatio = !isInf ? getPrimariaPatioInfo(myTeacherObj.id, nowDate) : null;
  const periodCols = (isInf ? SCHEDULE_PERIOD_COLUMNS_INFANTIL : SCHEDULE_PERIOD_COLUMNS).filter(c => !c.isBreak);

  // Obtain today schedule slots
  const todaySched = TEACHER_SCHEDULES[myTeacherObj.id]?.[String(activeDayForSchedule)] || {};

  // For Daniel Asenjo custom sessions
  if (myTeacherObj.id === "dasenjo") {
    const daySessions = DANIEL_ASENJO_CUSTOM_TIMETABLE[String(activeDayForSchedule)] || [];
    let activeSes = null;
    let nextSes = null;
    let minsRemaining = 0;

    for (let i = 0; i < daySessions.length; i++) {
      const ses = daySessions[i];
      const [sH, sM] = ses.start.split(":").map(Number);
      const [eH, eM] = ses.end.split(":").map(Number);
      const sTotal = sH * 60 + sM;
      const eTotal = eH * 60 + eM;

      if (!isWeekend && nowMins >= sTotal && nowMins < eTotal) {
        activeSes = ses;
        minsRemaining = eTotal - nowMins;
        nextSes = daySessions[i + 1] || null;
        break;
      } else if (!isWeekend && nowMins < sTotal && !nextSes) {
        nextSes = ses;
      }
    }

    // Recreo de Daniel Asenjo (10:30 - 11:00)
    if (!isWeekend && nowMins >= 630 && nowMins < 660) {
      const minsLeftRecreo = 660 - nowMins;
      return (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in border border-amber-300 ring-2 ring-amber-400">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0 border border-white/20">
              🛝
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/30 text-white px-2 py-0.5 rounded-full border border-white/30 animate-pulse">
                  ⭐ ¡Te toca patio a diario por pesado!
                </span>
                <span className="text-xs font-mono opacity-80 font-bold">(10:30 - 11:00 · Faltan {minsLeftRecreo} min)</span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
                Vigilancia de Patio · Daniel Asenjo
              </h3>
              <p className="text-xs text-amber-100 font-medium truncate">
                Supervisión obligatoria de recreo asignada a diario por pesado.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSchedule}
              className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
            >
              Cuadrante →
            </button>
          </div>
        </div>
      );
    }

    if (activeSes) {
      return (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in border border-emerald-400/30">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0 border border-white/20">
              ⚡
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-400/30 text-white px-2 py-0.5 rounded-full border border-white/30 animate-pulse">
                  🟢 Sesión en Curso · Faltan {minsRemaining} min
                </span>
                <span className="text-xs font-mono opacity-80 font-bold">({activeSes.time})</span>
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/30 text-amber-200 px-2 py-0.5 rounded-full border border-amber-300/40">
                  🛝 Patio a diario por pesado
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
                {formatShortAula(activeSes.aula)} · {formatShortSubject(activeSes.materia)}
              </h3>
              <p className="text-xs text-emerald-100 font-medium truncate flex items-center gap-1.5">
                <span>👥 {activeSes.students}</span>
                {nextSes && <span className="opacity-75">· Siguiente: {formatShortAula(nextSes.aula)} ({nextSes.time})</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={onOpenClassroomKit}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold transition backdrop-blur-sm flex items-center gap-1.5 border border-white/20"
              title="Abrir temporizador o semáforo de aula"
            >
              <IconRenderer name="Timer" className="w-3.5 h-3.5 text-amber-300" />
              <span>Temporizador</span>
            </button>
            <button
              type="button"
              onClick={onOpenDuaAssistant}
              className="px-3 py-1.5 rounded-xl bg-purple-500/80 hover:bg-purple-500 text-white text-xs font-extrabold transition shadow-sm flex items-center gap-1.5"
              title="Generar adaptación o dinámicas DUA para esta sesión"
            >
              <IconRenderer name="Sparkles" className="w-3.5 h-3.5 text-amber-200" />
              <span>Asistente DUA</span>
            </button>
            <button
              type="button"
              onClick={onOpenSchedule}
              className="px-2.5 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
              title="Ver cuadrante completo"
            >
              Cuadrante →
            </button>
          </div>
        </div>
      );
    }

    if (nextSes && !isWeekend && nowMins < 16 * 60 + 15) {
      const [nsH, nsM] = nextSes.start.split(":").map(Number);
      const nextStartTotal = nsH * 60 + nsM;
      const minsToNext = Math.max(0, nextStartTotal - nowMins);

      return (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-purple-700 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 border border-indigo-400/30">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0">
              ⏳
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 text-white px-2 py-0.5 rounded-full border border-white/20">
                  👉 Próxima Sesión {minsToNext > 0 ? `(en ${minsToNext} min)` : "preparada"}
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/30 text-amber-200 px-2 py-0.5 rounded-full border border-amber-300/40">
                  🛝 Patio a diario por pesado
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
                {formatShortAula(nextSes.aula)} · {formatShortSubject(nextSes.materia)} <span className="text-xs font-mono opacity-80">({nextSes.time})</span>
              </h3>
              <p className="text-xs text-indigo-100 font-medium truncate">
                👥 {nextSes.students}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenDuaAssistant}
              className="px-3 py-1.5 rounded-xl bg-purple-500/80 hover:bg-purple-500 text-white text-xs font-extrabold transition shadow-sm flex items-center gap-1.5"
            >
              <IconRenderer name="Sparkles" className="w-3.5 h-3.5 text-amber-200" />
              <span>Preparar con DUA</span>
            </button>
            <button
              type="button"
              onClick={onOpenSchedule}
              className="px-3 py-1.5 rounded-xl bg-white text-indigo-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
            >
              Ver Horario →
            </button>
          </div>
        </div>
      );
    }
  }

  // Comprobación específica para Recreo de Educación Infantil (10:00 - 10:30)
  if (isInf && !isWeekend && nowMins >= 600 && nowMins < 630) {
    const minsLeftRecreo = 630 - nowMins;
    const hasDuty = patioInfo?.hasDutyToday;

    return (
      <div className={`p-3.5 rounded-2xl text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in border ${
        hasDuty
          ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 border-emerald-300 ring-2 ring-emerald-400"
          : "bg-gradient-to-r from-amber-700 via-amber-800 to-slate-900 border-amber-500/40"
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0 border border-white/20">
            {hasDuty ? "🛝" : "☕"}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/30 ${
                hasDuty ? "bg-amber-300 text-slate-950 font-black animate-pulse" : "bg-white/20 text-white"
              }`}>
                {hasDuty ? "⭐ ¡Te toca vigilancia de patio!" : "☕ Recreo Infantil en curso"}
              </span>
              <span className="text-xs font-mono opacity-80 font-bold">(10:00 - 10:30 · Faltan {minsLeftRecreo} min)</span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
              {hasDuty
                ? `Supervisión de Patio Infantil · Turno Grupo ${patioInfo.teacherLetter}`
                : `Recreo Infantil · Turno de patio hoy: ${patioInfo.activeLetter ? `Grupo ${patioInfo.activeLetter}` : "Sin turno asignado"}`}
            </h3>
            <p className="text-xs text-amber-100 font-medium truncate">
              {hasDuty
                ? "Te corresponde la atención y vigilancia de patio en el turno de hoy."
                : patioInfo.teacherLetter
                ? `Hoy no te toca patio (tu turno habitual es el Grupo ${patioInfo.teacherLetter}). ¡Disfruta del descanso!`
                : "Tiempo de descanso y preparación para la 3.ª hora (10:30)."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onOpenSchedule}
            className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
          >
            Ver Turnos de Patio →
          </button>
        </div>
      </div>
    );
  }

  // Comprobación específica para Recreo de María Vázquez (10:30 - 11:00)
  if (myTeacherObj.id === "mvazquez" && !isWeekend && nowMins >= 630 && nowMins < 660) {
    const minsLeftRecreo = 660 - nowMins;
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in border border-rose-300 ring-2 ring-rose-400">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0 border border-white/20">
            🛝
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider bg-white/25 text-white px-2 py-0.5 rounded-full border border-white/30 animate-pulse">
                ⭐ ¡Te toca vigilancia de patio a diario!
              </span>
              <span className="text-xs font-mono opacity-80 font-bold">(10:30 - 11:00 · Faltan {minsLeftRecreo} min)</span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
              Supervisión de Patio · María Vázquez
            </h3>
            <p className="text-xs text-rose-100 font-medium truncate">
              Vigilancia obligatoria de recreo asignada a diario por CULPA de Dani.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onOpenSchedule}
            className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
          >
            Ver Horario →
          </button>
        </div>
      </div>
    );
  }

  // Comprobación específica para Recreo de Primaria con Fila y Patio
  if (!isInf && !isWeekend && nowMins >= 630 && nowMins < 660 && primariaPatio?.hasDutyToday) {
    const minsLeftRecreo = 660 - nowMins;
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in border border-emerald-300 ring-2 ring-emerald-400">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0 border border-white/20">
            🛝
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider bg-white/25 text-white px-2 py-0.5 rounded-full border border-white/30 animate-pulse">
                ⭐ ¡Hoy te toca Fila y Patio!
              </span>
              <span className="text-xs font-mono opacity-80 font-bold">(10:30 - 11:00 · Faltan {minsLeftRecreo} min)</span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
              Supervisión de Patio y Filas · {primariaPatio.assignment.space}
            </h3>
            <p className="text-xs text-emerald-100 font-medium truncate">
              Te corresponde la vigilancia del patio y la subida de filas de Primaria hoy.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onOpenSchedule}
            className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
          >
            Ver Horario →
          </button>
        </div>
      </div>
    );
  }

  // General teachers schedule
  // Parse periods
  const periodRanges = periodCols.map(col => {
    const [startStr, endStr] = col.time.split(" - ");
    const [sH, sM] = startStr.split(":").map(Number);
    const [eH, eM] = endStr.split(":").map(Number);
    return {
      col,
      pId: col.id,
      startMins: sH * 60 + sM,
      endMins: eH * 60 + eM,
      slot: todaySched[col.id] || null
    };
  });

  let activePeriodObj = null;
  let nextPeriodObj = null;
  let minsRemaining = 0;

  if (!isWeekend) {
    for (let i = 0; i < periodRanges.length; i++) {
      const pr = periodRanges[i];
      if (nowMins >= pr.startMins && nowMins < pr.endMins) {
        activePeriodObj = pr;
        minsRemaining = pr.endMins - nowMins;
        nextPeriodObj = periodRanges[i + 1] || null;
        break;
      } else if (nowMins < pr.startMins && !nextPeriodObj) {
        nextPeriodObj = pr;
      }
    }
  }

  // If currently in class
  if (activePeriodObj && activePeriodObj.slot) {
    const [typeCode, aula, materia] = activePeriodObj.slot;
    const isLectiva = typeCode === "L";
    const isDisp = typeCode === "D";
    const supportList = (isLectiva && aula)
      ? getSupportForSession(activeDayForSchedule, activePeriodObj.pId, aula, myTeacherObj.id)
      : [];

    const isUrgentSwitch = minsRemaining <= 5;

    return (
      <div className={`p-3.5 rounded-2xl text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in border ${
        isUrgentSwitch
          ? "bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 border-amber-300/40 ring-2 ring-amber-400"
          : isLectiva
          ? "bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-800 border-indigo-400/30"
          : isDisp
          ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 border-emerald-400/30"
          : "bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 border-slate-600/30"
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0 border border-white/20">
            {isUrgentSwitch ? "🔔" : isLectiva ? "🎒" : isDisp ? "🟢" : "☕"}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/30 ${
                isUrgentSwitch ? "bg-amber-300 text-slate-950 font-black animate-bounce" : "bg-white/20 text-white animate-pulse"
              }`}>
                {isUrgentSwitch ? `⚠️ ¡Fin de hora! Faltan ${minsRemaining} min` : `⚡ En curso · Faltan ${minsRemaining} min`}
              </span>
              <span className="text-xs font-mono opacity-80 font-bold">({activePeriodObj.col.time})</span>
              {patioInfo?.hasDutyToday && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-400/30 text-white px-2 py-0.5 rounded-full border border-white/30">
                  🛝 Hoy te toca patio (Turno {patioInfo.teacherLetter})
                </span>
              )}
              {myTeacherObj.id === "mvazquez" && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-rose-400/30 text-rose-100 px-2 py-0.5 rounded-full border border-rose-300/40">
                  🛝 Patio a diario por CULPA de Dani
                </span>
              )}
              {primariaPatio?.hasDutyToday && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-400/30 text-white px-2 py-0.5 rounded-full border border-white/30">
                  🛝 Hoy te toca Fila y Patio ({primariaPatio.assignment.space})
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
              {isLectiva
                ? `${formatShortAula(aula)} · ${formatShortSubject(materia)}`
                : isDisp
                ? (aula ? `Apoyo en ${formatShortAula(aula)} (${materia || "Disponibilidad"})` : `🟢 ${materia || "Disponibilidad / Guardia"}`)
                : "Sin clase lectiva en este tramo"}
            </h3>
            <p className="text-xs text-indigo-100 font-medium truncate flex items-center gap-1.5">
              {supportList.length > 0 && (
                <span className="bg-amber-400/25 text-amber-200 px-1.5 py-0.2 rounded font-bold">
                  🤝 Apoyo: {formatSupportText(supportList)}
                </span>
              )}
              {nextPeriodObj && (
                <span className="opacity-80">
                  · A continuación: {nextPeriodObj.col.label} {nextPeriodObj.slot && nextPeriodObj.slot[0] === "L" ? `(${formatShortAula(nextPeriodObj.slot[1])} · ${formatShortSubject(nextPeriodObj.slot[2])})` : ""}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <a
            href="https://educamos.smconectados.com/"
            target="_blank"
            rel="noreferrer"
            className="px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition flex items-center gap-1 border border-white/20"
            title="Abrir Educamos para pasar lista"
          >
            <span>📋 Pasar Lista</span>
          </a>
          <button
            type="button"
            onClick={onOpenClassroomKit}
            className="px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition flex items-center gap-1 border border-white/20"
            title="Abrir Kit de Aula (Temporizador y Semáforo)"
          >
            <IconRenderer name="Timer" className="w-3.5 h-3.5 text-amber-300" />
            <span>Temporizador</span>
          </button>
          <button
            type="button"
            onClick={onOpenDuaAssistant}
            className="px-2.5 py-1.5 rounded-xl bg-purple-500/80 hover:bg-purple-500 text-white text-xs font-extrabold transition shadow-sm flex items-center gap-1"
            title="Generar adaptación o dinámicas DUA para esta sesión"
          >
            <IconRenderer name="Sparkles" className="w-3.5 h-3.5 text-amber-200" />
            <span>Asistente DUA</span>
          </button>
          <button
            type="button"
            onClick={onOpenSchedule}
            className="px-2.5 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
            title="Ver cuadrante completo"
          >
            Horario →
          </button>
        </div>
      </div>
    );
  }

  // If between classes or before next class
  if (nextPeriodObj && !isWeekend && nowMins < 16 * 60 + 15) {
    const minsToNext = Math.max(0, nextPeriodObj.startMins - nowMins);
    const nextSlot = nextPeriodObj.slot;

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 border border-indigo-500/30">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center text-lg font-black shrink-0 border border-white/10">
            ⏳
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded-full border border-indigo-400/30">
                👉 Próxima Clase {minsToNext > 0 ? `en ${minsToNext} min` : "a continuación"} · {nextPeriodObj.col.label} ({nextPeriodObj.col.time})
              </span>
              {patioInfo?.hasDutyToday && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-400/30">
                  🛝 Hoy te toca patio (Turno {patioInfo.teacherLetter})
                </span>
              )}
              {myTeacherObj.id === "mvazquez" && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-rose-500/30 text-rose-200 px-2 py-0.5 rounded-full border border-rose-400/30">
                  🛝 Patio a diario por CULPA de Dani
                </span>
              )}
              {primariaPatio?.hasDutyToday && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-400/30">
                  🛝 Hoy te toca Fila y Patio ({primariaPatio.assignment.space})
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-extrabold truncate text-white mt-0.5">
              {nextSlot && nextSlot[0] === "L"
                ? `${formatShortAula(nextSlot[1])} · ${formatShortSubject(nextSlot[2])}`
                : nextSlot && nextSlot[0] === "D"
                ? (nextSlot[1] ? `Apoyo en ${formatShortAula(nextSlot[1])} (${nextSlot[2]})` : `🟢 ${nextSlot[2] || "Disponibilidad / Apoyo"}`)
                : "Sin sesión lectiva"}
            </h3>
            <p className="text-xs text-slate-400 font-medium">
              Todo preparado para la siguiente hora escolar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenDuaAssistant}
            className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold transition shadow-sm flex items-center gap-1.5"
            title="Generar actividades o recursos adaptados para esta clase"
          >
            <IconRenderer name="Sparkles" className="w-3.5 h-3.5 text-amber-200" />
            <span>Asistente DUA</span>
          </button>
          <button
            type="button"
            onClick={onOpenSchedule}
            className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-black transition hover:bg-slate-100 shadow-sm"
          >
            Ver Horario →
          </button>
        </div>
      </div>
    );
  }

  return null;
}

const PeriodBellTracker = React.memo(function PeriodBellTracker({ onOpenClassroomKit }) {
  const [timeInfo, setTimeInfo] = useState(null);

  useEffect(() => {
    const updatePeriod = () => {
      const now = new Date();
      const dayOfWeek = now.getDay(); // 0 Sun, 6 Sat
      const hours = now.getHours();
      const minutes = now.getMinutes();
      const seconds = now.getSeconds();
      const currentMinOfDay = hours * 60 + minutes;
      const clockStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

      const nonTeaching = getMadridNonTeachingReason(now);
      if (nonTeaching || dayOfWeek === 0 || dayOfWeek === 6) {
        const label =
          nonTeaching === "Vacaciones de Navidad"
            ? "🎄 Vacaciones de Navidad"
            : nonTeaching === "Semana Santa"
            ? "🌿 Semana Santa"
            : dayOfWeek === 0 || dayOfWeek === 6
            ? "🌿 Fin de Semana"
            : `🗓️ ${nonTeaching}`;
        setTimeInfo({
          clockStr,
          current: { name: label, start: "Descanso", end: "", type: "weekend" },
          next: null,
          minsLeft: 0,
          secsLeft: 0,
          progressPercent: 100,
          isOutside: true
        });
        return;
      }

      for (let i = 0; i < SCHOOL_PERIODS.length; i++) {
        const p = SCHOOL_PERIODS[i];
        const [sh, sm] = p.start.split(":").map(Number);
        const [eh, em] = p.end.split(":").map(Number);
        const startMin = sh * 60 + sm;
        const endMin = eh * 60 + em;

        if (currentMinOfDay >= startMin && currentMinOfDay < endMin) {
          const endSec = endMin * 60;
          const currentSec = currentMinOfDay * 60 + seconds;
          const secondsRemaining = endSec - currentSec;
          const minsLeft = Math.floor(secondsRemaining / 60);
          const secsLeft = secondsRemaining % 60;
          const totalDurationSec = (endMin - startMin) * 60;
          const progressPercent = Math.min(100, Math.max(0, ((currentSec - startMin * 60) / totalDurationSec) * 100));

          setTimeInfo({
            clockStr,
            current: p,
            next: SCHOOL_PERIODS[i + 1] || null,
            minsLeft,
            secsLeft,
            progressPercent,
            isOutside: false
          });
          return;
        }
      }

      if (currentMinOfDay < 9 * 60) {
        const startSec = 9 * 60 * 60;
        const currentSec = currentMinOfDay * 60 + seconds;
        const secondsRemaining = startSec - currentSec;
        const minsLeft = Math.floor(secondsRemaining / 60);
        const secsLeft = secondsRemaining % 60;
        setTimeInfo({
          clockStr,
          current: { name: "🌅 Acogida Matinal", start: "08:00", end: "09:00", type: "idle" },
          next: SCHOOL_PERIODS[0],
          minsLeft,
          secsLeft,
          progressPercent: 0,
          isOutside: true
        });
      } else {
        setTimeInfo({
          clockStr,
          current: { name: "🌙 Jornada Finalizada", start: "18:00", end: "", type: "idle" },
          next: null,
          minsLeft: 0,
          secsLeft: 0,
          progressPercent: 100,
          isOutside: true
        });
      }
    };

    updatePeriod();
    const interval = setInterval(updatePeriod, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!timeInfo) return null;

  const { clockStr, current, next, minsLeft, secsLeft, progressPercent, isOutside } = timeInfo;

  let badgeColor = "bg-tau-soft text-tau border-tau";
  if (current.type === "break") badgeColor = "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
  if (current.type === "lunch") badgeColor = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
  if (current.type === "meeting") badgeColor = "bg-stone-100 text-stone-800 border-stone-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700";
  if (isOutside) badgeColor = "bg-stone-100 text-stone-700 border-stone-200/90 dark:bg-slate-800/90 dark:text-slate-300 dark:border-slate-700";

  return (
    <button
      type="button"
      onClick={onOpenClassroomKit}
      title="Abrir Kit de Aula (Temporizador, Semáforo y Herramientas)"
      className={`flex items-center gap-2.5 px-3 py-1.5 rounded-2xl border text-xs font-bold shadow-2xs hover:scale-[1.01] active:scale-95 transition-all cursor-pointer ${badgeColor}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          {!isOutside && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
          <span className={`relative inline-flex rounded-full h-2 w-2 ${isOutside ? "bg-slate-400" : "bg-emerald-500"}`}></span>
        </span>
        <span className="font-mono font-extrabold text-[11px]">{clockStr}</span>
        <span className="opacity-40">·</span>
        <span>{current.name}</span>
      </div>

      {!isOutside && (
        <div className="flex items-center gap-2 border-l border-current/20 pl-2">
          <span className="font-mono text-[11px] font-extrabold">
            ⏳ {minsLeft}m {secsLeft < 10 ? `0${secsLeft}` : secsLeft}s
          </span>
          <div className="w-12 bg-black/10 dark:bg-white/20 h-1.5 rounded-full overflow-hidden hidden sm:block">
            <div className="bg-current h-full transition-all duration-1000" style={{ width: `${progressPercent}%` }}></div>
          </div>
          {next && (
            <span className="text-[10px] opacity-80 hidden lg:inline bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded-md">
               Luego: {next.nextEvent || next.name}
            </span>
          )}
        </div>
      )}
    </button>
  );
});

const MONDAY_COUNTDOWN_TARGET = new Date(2026, 10, 23, 9, 0, 0).getTime();

const MondayCountdownPill = React.memo(function MondayCountdownPill() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [revealSecret, setRevealSecret] = useState(false);

  const customCfg = (() => {
    try {
      const raw = localStorage.getItem("sb_custom_countdown");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const targetMs = customCfg?.targetMs || MONDAY_COUNTDOWN_TARGET;
  const secretLabel = customCfg?.secret || "ELV";
  // Ocultar automáticamente pasadas 6 horas del vencimiento para no dejar ruido visual fijo
  const isExpiredLongAgo = nowMs - targetMs > 6 * 60 * 60 * 1000;

  useEffect(() => {
    if (isExpiredLongAgo) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isExpiredLongAgo]);

  if (isExpiredLongAgo) return null;

  const diffMs = Math.max(0, targetMs - nowMs);
  const isFinished = diffMs === 0;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
  const seconds = Math.floor((diffMs / 1000) % 60);
  const pad = (n) => (n < 10 ? `0${n}` : `${n}`);

  return (
    <button
      type="button"
      onClick={() => setRevealSecret((prev) => !prev)}
      className="group relative flex items-center gap-2 px-3 py-1.5 rounded-2xl border border-tau bg-tau-soft text-tau text-xs font-bold shadow-2xs hover:scale-[1.01] active:scale-95 transition-all cursor-pointer"
    >
      <span className="font-mono font-extrabold text-[11px] tabular-nums">
        {isFinished
          ? "00d 00h 00m 00s"
          : `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`}
      </span>
      {(revealSecret || isFinished) && secretLabel && (
        <span className="ml-0.5 px-1.5 py-0.5 rounded-md bg-tau text-white font-mono text-[10px] font-black tracking-widest">
          {secretLabel}
        </span>
      )}
    </button>
  );
});

const TODAY_BRIEF_STYLES = [
  { key: "lunes", label: "Lunes", badge: "bg-blue-600 text-white", box: "bg-blue-50/70 dark:bg-blue-950/25 border-blue-200/80 dark:border-blue-500/30", dot: "bg-blue-500" },
  { key: "martes", label: "Martes", badge: "bg-emerald-600 text-white", box: "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-500/30", dot: "bg-emerald-500" },
  { key: "miercoles", label: "Miércoles", badge: "bg-amber-600 text-white", box: "bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-500/30", dot: "bg-amber-500" },
  { key: "jueves", label: "Jueves", badge: "bg-purple-600 text-white", box: "bg-purple-50/70 dark:bg-purple-950/25 border-purple-200/80 dark:border-purple-500/30", dot: "bg-purple-500" },
  { key: "viernes", label: "Viernes", badge: "bg-rose-600 text-white", box: "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200/80 dark:border-rose-500/30", dot: "bg-rose-500" }
];

const TodaySchoolBrief = React.memo(function TodaySchoolBrief({ currentPlan, onJumpToWeekly, onOpenCircular }) {
  if (!currentPlan || !Array.isArray(currentPlan.days)) return null;
  const now = new Date();
  const nonTeaching = getMadridNonTeachingReason(now);
  const todayJs = now.getDay(); // 0 Sun .. 6 Sat
  const isWeekend = todayJs === 0 || todayJs === 6;

  // Comprobar si la semana activa ya concluyó (ej. durante vacaciones o fin de semana posterior)
  let isPastPlanWeek = false;
  if (currentPlan.publishedAt) {
    const pubDate = new Date(`${currentPlan.publishedAt}T00:00:00`);
    if (!isNaN(pubDate.getTime())) {
      const diffDays = (now.getTime() - pubDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays >= 5.5) isPastPlanWeek = true;
    }
  }

  if (nonTeaching && nonTeaching !== "Fin de semana") {
    const msg =
      nonTeaching === "Vacaciones de Navidad"
        ? "🎄 Vacaciones de Navidad · Retomamos las clases el viernes 8 de enero"
        : nonTeaching === "Semana Santa"
        ? "🌿 Vacaciones de Semana Santa · Periodo no lectivo"
        : `🗓️ Hoy es día no lectivo (${nonTeaching})`;
    return (
      <div className="rounded-xl border border-tau bg-tau-soft px-3 py-1.5 transition-all animate-fade-in">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[11px] text-stone-800 dark:text-slate-200 font-semibold">
            <span className="shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-tau text-white">
              No lectivo
            </span>
            <span>{msg}</span>
          </div>
          <button
            type="button"
            onClick={onOpenCircular}
            className="shrink-0 text-[10px] font-bold text-tau hover:underline transition cursor-pointer"
          >
            Última circular ↗
          </button>
        </div>
      </div>
    );
  }

  if (isPastPlanWeek && isWeekend) {
    return (
      <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/90 dark:bg-slate-950/60 px-3 py-1.5 transition-all animate-fade-in">
        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-stone-600 dark:text-slate-300">
          <span>📅 Última programación publicada: <strong>{currentPlan.weekTitle}</strong></span>
          <button
            type="button"
            onClick={onOpenCircular}
            className="shrink-0 text-[10px] font-bold text-tau hover:underline transition cursor-pointer"
          >
            Ver circular ↗
          </button>
        </div>
      </div>
    );
  }

  const idx = isWeekend ? 0 : todayJs - 1;
  const style = TODAY_BRIEF_STYLES[idx] || TODAY_BRIEF_STYLES[0];
  const dayData = currentPlan.days[idx];
  const items = Array.isArray(dayData?.items) ? dayData.items.filter(Boolean) : [];

  if (items.length === 0) return null;

  return (
    <div className={`rounded-xl border px-3 py-1.5 transition-all animate-fade-in ${style.box}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap text-[11px] text-stone-800 dark:text-slate-200 font-medium">
          <span className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide ${style.badge}`}>
            {isWeekend ? `${dayData?.day || style.label}` : `Hoy`}
          </span>
          <span className="truncate sm:whitespace-normal">
            {renderFormattedText(items.join("  ·  "))}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenCircular}
          className="shrink-0 text-[10px] font-bold text-tau hover:underline transition cursor-pointer"
          title="Abrir la circular semanal completa"
        >
          Circular ↗
        </button>
      </div>
    </div>
  );
});


const INITIAL_NOTICES = [];

const INITIAL_BOOKMARKS = [
  { id: 101, title: "Mi Google Drive Docente", url: "https://drive.google.com", icon: "Folder" },
  { id: 102, title: "Google Classroom", url: "https://classroom.google.com", icon: "Laptop" }
];

const INITIAL_WEEKLY_PLANS = [
  {
    id: "plan-semana-21-22-dic-2026",
    weekTitle: "Semana del 21 al 22 de Diciembre · Cierre 1.er Trimestre",
    academicYear: "2026/2027",
    summary: "Tutores con su grupo ambos días. Retiro 4.º B/C, concurso decoración y preuvas (lun), Rey Mago, Jornada Navideña y comida del claustro (mar).",
    publishedAt: "2026-12-21",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: true,
    createdAt: 1797811200000,
    days: [
      {
        day: "Lunes",
        date: "21 Dic",
        items: [
          "9:00–12:30h Salida al Retiro · 4.º B y C (Bea, Pedro Vega y Dani)",
          "Recreo / 14:00h (Parking): Regalo de Navidad del colegio",
          "Concurso decoración: visitas (mañana Inf. · 14:15h Prim.) · 15:00h Patio (villancicos, premios y preuvas)",
          "Reparto materiales/desayunos AMPA · Entregar Operación Euro en portería"
        ]
      },
      {
        day: "Martes",
        date: "22 Dic",
        items: [
          "9:00h Rey Mago · Inf., 1.º y 2.º (salón) · 10:00h Jornada Navideña · 11:30h Despedida en aulas",
          "Jornada intensiva (sin extraescolares) · Comedor Inf. 12:45h / Prim. 13:00h",
          "14:15h Oración, bendición Niños Jesús y comida de Navidad"
        ]
      },
      {
        day: "Miércoles",
        date: "23 Dic",
        items: [
          "Vacaciones de Navidad"
        ]
      },
      {
        day: "Jueves",
        date: "24 Dic",
        items: [
          "Vacaciones de Navidad · Nochebuena"
        ]
      },
      {
        day: "Viernes",
        date: "25 Dic",
        items: [
          "Navidad"
        ]
      }
    ],
    generalNotes: "Cerrar y revisar actas 1.ª Ev. antes de vacaciones (NEAE y refuerzos 2.º trim.). 21–22 dic: Canciones con alma (5.º–6.º EP).",
    fullEmailText: `Buenos días a todos:

¡Llegamos a la última semana del trimestre! Y, aunque ya tenemos la Navidad prácticamente encima, todavía nos quedan un par de días bastante especiales para disfrutar con nuestros alumnos, compartir algunos momentos juntos y despedir este primer trimestre como se merece.

LUNES 21 Y MARTES 22 – ORGANIZACIÓN GENERAL
De cara a la organización de estos dos últimos días del trimestre, os recuerdo que tanto el lunes 21 como el martes 22 de diciembre los tutores permaneceremos con nuestros respectivos grupos durante toda la jornada escolar, salvo aquellas actividades que requieran una organización específica.

SALIDA DE 4.º B Y 4.º C AL RETIRO
El lunes, los alumnos de 4.º B y 4.º C de Educación Primaria realizarán una excursión al Parque del Retiro, acompañados por Bea, Pedro Vega y Dani.
Saldrán del colegio para coger el autobús a las 9:00 h y, si todo transcurre según lo previsto, estarán de vuelta aproximadamente a las 12:30 h.

REGALO DE NAVIDAD DEL COLEGIO
El lunes 21, durante la hora del recreo y a las 14:00 h, estamos todos emplazados a pasar por el parking del colegio para recoger el regalo de Navidad que el centro ha preparado para nosotros.

CONCURSO DE DECORACIÓN NAVIDEÑA – LUNES 21
El lunes tendremos nuestro esperado concurso de decoración navideña, en el que podremos conocer el trabajo que han realizado los diferentes cursos durante estas últimas semanas.
• Durante la mañana (Educación Infantil): los grupos de Infantil podrán pasar con total libertad por las clases de Primaria para visitar a sus compañeros, disfrutar de las decoraciones y elegir sus favoritas. En su caso, Infantil votará la decoración que más le guste entre los cursos de 1.º y 2.º de Primaria.
• Durante la tarde (visitas entre cursos):
  - A las 14:15 h: los alumnos de 1.º, 2.º y 3.º de Primaria visitarán las clases de 3.º, 4.º, 5.º y 6.º, para conocer sus decoraciones y elegir la que más les guste.
  - Cuando termine la visita de los pequeños, los alumnos de 4.º, 5.º y 6.º de Primaria pasarán por las clases de Infantil, para disfrutar de sus decoraciones y elegir sus favoritas.
• A las 15:00 h nos encontraremos todos directamente en el patio, tanto Infantil como Primaria, para compartir juntos un pequeño momento de celebración navideña. Allí pondremos villancicos, cantaremos todos juntos y terminaremos de recoger las votaciones de los diferentes cursos para conocer a los ganadores de nuestro concurso. Recordad que todos los alumnos pueden traer ese día panderetas y otros pequeños instrumentos u objetos musicales navideños.
Después anunciaremos los cursos ganadores y haremos entrega de los premios. Y, para terminar, celebraremos nuestras particulares preuvas navideñas, esta vez con gusanitos. Reuniremos a todos los niños y compartiremos este pequeño momento juntos para despedir el trimestre con alegría.

MARTES 22 DE DICIEMBRE – JORNADA NAVIDEÑA
El martes tendremos nuestro último día de colegio antes de las vacaciones, con una jornada especial que comenzará desde primera hora:
• 9:00 h – Visita del Rey Mago y sus pajes: los alumnos de Educación Infantil, 1.º y 2.º de Primaria recibirán la visita del Rey Mago y sus pajes en el Salón de Actos.
  - 1.º y 2.º de Primaria: según vayan llegando al colegio, bajarán directamente al Salón de Actos.
  - Educación Infantil: a las 9:00 h nos encontraremos también directamente en el Salón de Actos.
  - Los niños podrán llevar sus cartas para entregárselas personalmente al Rey Mago.
• 10:00 h – Jornada navideña: a partir de las 10:00 h comenzaremos con las actividades de nuestra jornada navideña. Toda la organización, distribución y explicación de las diferentes actividades la tenéis recogida en el correo que nos envió Susana, por lo que os pido que lo reviséis para tener claro el desarrollo de la mañana.
• Materiales y desayuno de la AMPA: mañana, lunes 21, se repartirán las fotocopias necesarias para los talleres de la Jornada Navideña, así como los desayunos preparados por la AMPA. Se dejarán en la clase de los hermanos pequeños y, a partir de ahí, cada uno podrá organizar cómo y cuándo tomar el desayuno con su grupo. Además, mañana enviaremos un nuevo correo recordando las agrupaciones y los horarios de las diferentes actividades para que todos tengamos clara la organización.
• 11:30 h – Despedida con nuestros grupos: volveremos cada tutor con su grupo para terminar de recoger las cosas del trimestre y disfrutar de un último ratito juntos (amigo invisible, juegos, pequeño almuerzo o compartir este último momento antes de vacaciones).

MARTES 22 – ORGANIZACIÓN DEL COMEDOR
Este último día tendremos también un horario especial de comedor:
• Educación Infantil (12:45 a 15:00 h) · Primer turno de profesores (12:45 a 13:45 h): Nuria, Gema, Alejandra, Cristina y Paula.
• Educación Primaria (13:00 a 15:00 h) · Primer turno de profesores (13:00 a 14:00 h): David, Rubén, Dani, Julia y Pedro.
Una vez finalizado este primer turno, los monitores de comedor se harán cargo de la organización y atención de los alumnos hasta que termine el servicio, previsto para las 15:00 h.

MARTES 22 – ORACIÓN Y ENCUENTRO DE NAVIDAD
Como nos comentó Javi, en principio estamos convocados el martes a las 14:15 h para compartir nuestra oración de Navidad y el posterior cóctel/comida navideña.
Antes de la comida tendremos también un momento muy especial: la bendición de los Niños Jesús de nuestros belenes. Por ello, quien quiera puede traer el Niño Jesús del belén de su casa para que sea bendecido durante ese encuentro. Será una bonita manera de compartir también este pequeño gesto que nos ayuda a recordar el verdadero sentido de la Navidad.

OPERACIÓN EURO
Os recuerdo que el dinero recaudado durante la Operación Euro deberá entregarse en portería antes del martes 22 de diciembre. Por favor, intentemos dejarlo todo recogido y entregado para poder cerrar también esta iniciativa antes de las vacaciones.

6 MESES, 6 CAUSAS – CANCIONES CON ALMA
Durante los días 21 y 22 de diciembre sonarán en nuestro colegio nuestras Canciones con alma, unos villancicos interpretados por los alumnos de 5.º y 6.º de Educación Primaria y dedicados especialmente a las personas mayores de nuestro barrio. Con este pequeño gesto nos sumamos a la propuesta «6 meses, 6 causas», compartiendo con nuestros mayores un poquito del cariño, la alegría y la ilusión de nuestros alumnos.

CIERRE DE LAS ACTAS DE EVALUACIÓN DEL PRIMER TRIMESTRE
Antes de marcharnos de vacaciones, os pido también que dejemos completamente cerradas y revisadas todas las actas de evaluación.
Es importante que dediquemos unos minutos a comprobar que toda la información está correctamente recogida, especialmente en lo referente a los alumnos con necesidades educativas y su correcta ubicación o clasificación. Si detectáis cualquier error, incoherencia o algo que consideréis que debemos modificar, por favor, hacédmelo saber para que podamos revisarlo.
Además, es fundamental que queden perfectamente identificados los alumnos que van a recibir refuerzo educativo durante el segundo trimestre. Necesitamos que esta información esté clara para poder organizar adecuadamente los apoyos a nuestra vuelta.
Por tanto, os pido que antes de terminar el trimestre todas las actas estén completamente revisadas y finalizadas. Recordad que, cuando pulsamos «Guardar y aceptar», estamos confirmando que toda la información es correcta y que hemos realizado las comprobaciones necesarias.

REFLEXIÓN DEL EVANGELIO · CUARTO DOMINGO DE ADVIENTO
Hoy, en este cuarto domingo de Adviento, el Evangelio nos recuerda cómo Dios se hace presente en nuestra historia de una manera inesperada, a través de la sencillez y la confianza de quienes están dispuestos a acogerlo.
Y creo que hay algo muy bonito en esto. Dios podría haber elegido llegar al mundo de cualquier manera, naciendo en un palacio, rodeado de comodidades y sin ninguna dificultad. Pero eligió venir al mundo en medio de la sencillez, las dificultades y hasta de cierto caos. Lo más extraordinario de nuestra historia comenzó de la manera más sencilla y, seguramente, más caótica posible.
Durante estas semanas hemos preparado festivales, decorado nuestras clases, organizado actividades y dedicado muchísimo tiempo a intentar que nuestros alumnos vivan una Navidad especial. Y todo eso está fenomenal, pero no deberíamos olvidar que lo verdaderamente importante de nuestro trabajo muchas veces sucede en cosas que apenas se ven.
Quizá sea esa una de las enseñanzas más bonitas de estos días: que no necesitamos grandes escenarios ni que todo salga perfecto para hacer cosas verdaderamente importantes. Muchas veces basta con estar, acompañar, cuidar y conseguir que alguien se sienta un poquito más querido.
Al final, la Navidad no consiste tanto en preparar cosas bonitas como en conseguir que las personas que tenemos cerca se sientan queridas. Y ojalá seamos capaces de no olvidarlo cuando volvamos en enero y las prisas, las reuniones y las obligaciones recuperen su sitio.
Que estos días podamos disfrutar de nuestras familias, descansar de verdad y dedicar tiempo a las personas que más queremos.

¡Feliz semana a todos!`
  },
  {
    id: "plan-semana-14-18-dic-2026",
    weekTitle: "Semana del 14 al 18 de Diciembre",
    academicYear: "2026/2027",
    summary: "Juntas de 1.ª evaluación, festivales de Navidad, boletines (viernes 12:30h), penitenciales y Operación Euro.",
    publishedAt: "2026-12-14",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1797206400000,
    days: [
      {
        day: "Lunes",
        date: "14 Dic",
        items: [
          "9:00–11:00h Festival Navidad · 1.º EP (ensayos desde 11:00h)",
          "Actas de junta: [SanBuenActas](https://sanbuenactas.vercel.app/) (clave: SanBuena26)"
        ]
      },
      {
        day: "Martes",
        date: "15 Dic",
        items: [
          "9:00–11:00h Festival Navidad · 3 años",
          "Penitenciales (capilla): 9:00h 5.º EP · 9:45h 6.º EP",
          "16:30h Junta 1.ª Ev. · 1.º, 2.º y 3.º EP (saloncito)"
        ]
      },
      {
        day: "Miércoles",
        date: "16 Dic",
        items: [
          "8:20h Diez minutos con Dios (iglesia · toda la comunidad)",
          "9:00–11:00h Festival Navidad · 4 años",
          "16:30h Junta 1.ª Ev. · 4.º, 5.º y 6.º EP (saloncito)"
        ]
      },
      {
        day: "Jueves",
        date: "17 Dic",
        items: [
          "9:00–11:00h Festival Navidad · 5 años",
          "16:15h Junta 1.ª Ev. · Educación Infantil (saloncito)"
        ]
      },
      {
        day: "Viernes",
        date: "18 Dic",
        items: [
          "Mañana: Festival Navidad · 3.º a 6.º EP (salón toda la mañana)",
          "12:30h Publicación boletines Educamos (+ papel en Infantil)"
        ]
      }
    ],
    generalNotes: "Operación Euro: hasta lun 21 ([Info Cáritas](https://drive.google.com/file/d/1xLf-QcV6F_dDWdDfnahzuzWRpU1Xju0i/view?usp=drive_link)). Decoración navideña: jurado lun 21 tarde. Comida Navidad: inscribirse en portería.",
    fullEmailText: `Buenos días, compañeros:

Entramos en una semana de juntas de evaluación y festivales.

JUNTAS DE EVALUACIÓN Y PUBLICACIÓN DE BOLETINES
Todas las juntas serán en el saloncito:
• Martes 15 de diciembre, a las 16:30 · 1.º, 2.º y 3.º de Primaria.
• Miércoles 16 de diciembre, a las 16:30 · 4.º, 5.º y 6.º de Primaria.
• Jueves 17 de diciembre, a las 16:15 · Toda Educación Infantil.

Las calificaciones deben estar introducidas antes de la junta de cada curso. Los boletines de Infantil y Primaria se publicarán en Educamos el viernes 18 a las 12:30. Ese mismo viernes, en Infantil se las entregaremos también a las familias en papel junto con la explicación de los ítems.

Para llevar las actas preparadas y agilizar las juntas, cada profe introducirá directamente su aportación en el acta del curso en cuestión. Así, los especialistas podrán recoger sus observaciones en el acta sin que el tutor tenga que recopilar los informes y trasladarlos al formulario. Al entrar, seleccionad vuestro perfil con vuestro nombre de usuario. La contraseña común es SanBuena26, con la S y la B mayúsculas y todo seguido. Cuando hayáis terminado, podéis descargar el acta en PDF para llevarla preparada para la lectura en la junta: [App Actas de Evaluación](https://sanbuenactas.vercel.app/) (la dejo en el portal igualmente enlazada).

Os recuerdo que todos los comentarios deben estar puestos antes de la publicación de los boletines. Siempre que sea posible, los tutores escribiremos la valoración general en el apartado del tutor y los especialistas dejarán sus observaciones en sus asignaturas. Si hay algo concreto que señalar en una materia, como un aspecto que el alumno necesita mejorar, dejadlo también en esa asignatura, aunque seáis sus tutores. En el caso de Infantil, como ya se hiciera el curso pasado, no se pondrán las observaciones por cada ítem; se pondrán directamente en las observaciones finales como tutora.

Desearles una feliz Navidad está fenomenal, y os pido que dediquemos un momento a escribir algo personal. A muchos niños les importa especialmente lo que les decimos ahí. Un avance que hayamos visto, algo que les reconozcamos o una orientación concreta para seguir mejorando pueden significar mucho. Si os ayuda, podéis dictar vuestras ideas a una herramienta de IA sin incluir nombres ni datos identificativos, y revisar después el texto para que refleje lo que queréis decir.

FESTIVALES DE NAVIDAD Y ENSAYOS
• Lunes 14 · 1.º de Primaria.
• Martes 15 · 3 años.
• Miércoles 16 · 4 años.
• Jueves 17 · 5 años.
• Viernes 18 · De 3.º a 6.º de Primaria.

De lunes a jueves, el salón de actos estará ocupado aproximadamente de 9:00 a 11:00. A partir de las 11:00 se podrá utilizar para ensayar y tendrá prioridad el ensayo general del curso que celebre su festival al día siguiente. El viernes, el salón estará ocupado toda la mañana.
Os pido que estéis especialmente atentos a las sustituciones en Calendar. Entre quienes estarán en la parte técnica y quienes tengan que acompañar a sus grupos a ensayar, habrá más cambios de lo habitual.

OPERACIÓN EURO
Entramos en la recta final de la campaña. Os animo a seguir motivando la participación y a dedicar un rato en clase a explicar el paso de la Operación Kilo a la Operación Euro. Gracias a las tarjetas monedero, las familias pueden elegir los alimentos que necesitan y hacer su compra con mayor autonomía. Os dejo de nuevo los datos que nos facilita Cáritas para trabajar la campaña con el alumnado. Recordad que el lunes 21 es el último día para recoger los donativos: [Información de Cáritas para trabajar en clase](https://drive.google.com/file/d/1xLf-QcV6F_dDWdDfnahzuzWRpU1Xju0i/view?usp=drive_link)

CELEBRACIONES PENITENCIALES DE 5.º Y 6.º DE PRIMARIA
El martes 15 de diciembre, los sacerdotes recibirán a los dos cursos en la capilla para este encuentro de Adviento, tal como os ha indicado Susana en Educamos:
• 5.º de Primaria · 9:00.
• 6.º de Primaria · 9:45.

DIEZ MINUTOS CON DIOS PARA TODOS
El miércoles 16 de diciembre, a las 8:20, tendremos un rato de oración en la iglesia del colegio con toda la comunidad educativa. Ojalá podamos coincidir muchos. Os animo también a recordar la invitación a las familias de vuestra tutoría para que puedan acompañarnos.

CANCIONES CON ALMA Y JORNADA NAVIDEÑA
A lo largo de la semana recibiremos información sobre Canciones con alma, la propuesta que están preparando 5.º y 6.º de Primaria dentro de Tejiendo Compromiso Social en Red para llenar de música y alegría estos últimos días de Adviento. También nos llegarán las actividades de la Jornada Navideña del martes 22. Estad atentos.

CONCURSO DE DECORACIÓN NAVIDEÑA
El lunes 21 por la tarde recorreremos el colegio para valorar las decoraciones. Habrá un curso ganador en cada una de las tres categorías: Infantil, de 1.º a 3.º de Primaria y de 4.º a 6.º de Primaria. La valoración y el premio son para el curso completo. Por ejemplo, si gana 5.º, el premio será para todo 5.º de Primaria y el curso podrá elegir una salida para el tercer trimestre entre las opciones que podamos organizar.

COMIDA DE NAVIDAD
Quienes vayáis a asistir, pasad por portería para inscribiros cuanto antes, tal como nos indicó Javi.

REFLEXIÓN DEL EVANGELIO · TERCER DOMINGO DE ADVIENTO
Para terminar, me quedo con la humildad de Juan en el Evangelio de este tercer domingo de Adviento. Cuando le preguntan quién es, se presenta como la voz que pide allanar el camino del Señor. Tiene muy clara su misión y pone su voz al servicio de alguien más. Me pregunto cuánto de nuestro trabajo como profes tiene que ver con eso. A veces allanamos el camino cuando hacemos una buena pregunta y sabemos esperar, cuando damos a un niño tiempo para intentar de nuevo lo que le cuesta o cuando celebramos que por fin se atreva a hacer por sí mismo algo que hasta entonces hacía con nosotros.
En una semana en la que toca poner notas, me gusta recordar que hay una parte de nuestro trabajo que difícilmente cabe en un boletín. Está en esas veces en las que alguien se sintió capaz porque le dimos tiempo, confianza y espacio. Ahí encuentro el sentido de hacer por hacer y no hacer por ser. Poner el cuidado en lo que hacemos porque le hace bien a quien tenemos delante, incluso cuando ese gesto pasa desapercibido.

¡Feliz semana a todos!`
  },
  {
    id: "plan-semana-7-11-dic-2026",
    weekTitle: "Semana del 7 al 11 de Diciembre",
    academicYear: "2026/2027",
    summary: "Educación vial 6.º EP, Fortea (2.º y 4.º), Retiro 4.º A, Plan Anual y Festival 2.º EP.",
    publishedAt: "2026-12-08",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1796688000000,
    days: [
      {
        day: "Lunes",
        date: "7 Dic",
        items: [
          "Día no lectivo"
        ]
      },
      {
        day: "Martes",
        date: "8 Dic",
        items: [
          "Festivo · Inmaculada Concepción"
        ]
      },
      {
        day: "Miércoles",
        date: "9 Dic",
        items: [
          "9:00–12:30h Educación vial · 6.º A y B (Álvaro y José)",
          "11:00–12:00h Fortea · 2.º y 4.º EP (salón; relevo 11:45h)",
          "Infantil: ítems cargados en Educamos"
        ]
      },
      {
        day: "Jueves",
        date: "10 Dic",
        items: [
          "9:00–12:30h Educación vial · 6.º C (Pili y Dani)",
          "Mañana: Salida al Retiro · 4.º A (Lorena y María V.)",
          "Ensayo general prioritario 2.º EP",
          "16:30–18:00h Reunión general · Plan Anual con Javi (saloncito)"
        ]
      },
      {
        day: "Viernes",
        date: "11 Dic",
        items: [
          "9:15–10:30h Festival Navidad · 2.º EP (atentos a sustituciones)"
        ]
      }
    ],
    generalNotes: "Salidas 6.º y 4.º A: especialistas liberados cubren al tutor acompañante. Vídeo Inmaculada: [Juan Duns Escoto](https://www.youtube.com/watch?v=12d1GhYtp70).",
    fullEmailText: `Hola a todos,

Espero que hayáis disfrutado del puente. Esta semana tenemos solo tres días lectivos, pero vienen llenos de actividades. Os dejo la organización para que tengamos a mano los horarios, los acompañamientos y las sustituciones.

EDUCACIÓN VIAL · 6.º DE PRIMARIA
• Miércoles 9 de diciembre: salen 6.º A y 6.º B, acompañados por sus tutores, Álvaro Ortega y José M. Santos.
• Jueves 10 de diciembre: sale 6.º C, acompañado por su tutora, Pili Pérez, y Daniel Asenjo.
Los dos días saldrán del colegio a las 9:00 para coger el metro y estarán de vuelta a las 12:30. Si durante la salida tenéis clase con alguno de los grupos que está fuera, os pido que cubráis la clase que su tutor o tutora tenga asignada en esa misma sesión.

FORTEA EN EL COLE · 2.º Y 4.º DE PRIMARIA
El miércoles 9, de 11:00 a 12:00, tendremos esta actividad en el salón de actos. Al terminar el recreo, los grupos bajarán directamente al salón con el profesor que tenga clase con ellos a las 11:00, sin subir antes al aula.
Como la actividad ocupa parte de dos sesiones, os pido especial atención al relevo de las 11:45. En ese momento, el profesor de cuarta hora se incorporará al salón de actos y acompañará al grupo hasta que termine la actividad.

SALIDA AL RETIRO · 4.º A DE PRIMARIA
El jueves 10 por la mañana, 4.º A irá al Retiro con Lorena, su tutora, y María Vázquez. El autocar recogerá al grupo directamente en el metro de Batán.
Quienes tengáis clase con 4.º A durante la salida cubriréis la sesión que Lorena tenga asignada en ese momento y haréis el trabajo que os haya dejado indicado.

FESTIVALES Y ENSAYOS GENERALES
El viernes 11 comienza el primer festival con familias, el de 2.º de Primaria. Empezará entre las 9:15 y las 9:20, aproximadamente, y se prolongará hasta la hora del recreo. Los tutores estarán con sus grupos en el salón de actos durante el festival. A partir de ese día, os pido que estéis especialmente atentos a los horarios de sustituciones, porque con los festivales suele haber más cambios de lo habitual.
Os recuerdo también que el ensayo general del día anterior al festival tiene prioridad sobre los ensayos ordinarios. Si el jueves coincide el ensayo general de 2.º con un ensayo de otro curso, tendrá preferencia el de 2.º y habrá que recolocar el otro turno.

ÍTEMS DE EVALUACIÓN DE INFANTIL
Mañana, miércoles 9, quedarán cargados en Educamos todos los cambios que me habéis indicado. En principio, ya os deberían aparecer todos los ítems que necesitáis para evaluar. Si al revisarlos seguís echando algo en falta o veis algún error, escribidme de nuevo y lo reviso.

REUNIÓN DEL JUEVES
El jueves 10, de 16:30 a 18:00, nos reuniremos todo el colegio en el saloncito. Javi nos presentará cómo se concreta el Plan Anual en el trabajo de este curso.
En el correo de la semana que viene os dejaré el documento para que podáis ir rellenando las actas de las juntas de evaluación.

VÍDEO · INMACULADA CONCEPCIÓN Y JUAN DUNS ESCOTO
Para terminar, os comparto un [vídeo](https://www.youtube.com/watch?v=12d1GhYtp70) que he visto hoy, en la fiesta de la Inmaculada Concepción, y que me ha parecido muy interesante. Me ha gustado especialmente descubrir el papel del franciscano Juan Duns Escoto, cuya aportación teológica ayudó a comprender mejor la Inmaculada Concepción. Si tenéis un rato, creo que os gustará.

¡Feliz semana a todos!
Un abrazo,`
  },
  {
    id: "plan-semana-30-nov-4-dic-2026",
    weekTitle: "Semana del 30 de Noviembre al 4 de Diciembre",
    academicYear: "2026/2027",
    summary: "Operación Euro, actividades Constitución, reunión 60.º aniversario / por cursos y revisión ítems Infantil.",
    publishedAt: "2026-11-30",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1795996800000,
    days: [
      {
        day: "Lunes",
        date: "30 Nov",
        items: [
          "Inicio Operación Euro (hasta 21 dic)",
          "Concurso decoración navideña (montaje 14–18 dic)"
        ]
      },
      {
        day: "Martes",
        date: "1 Dic",
        items: [
          "Calefacción: avisar incidencias a Antonio"
        ]
      },
      {
        day: "Miércoles",
        date: "2 Dic",
        items: [
          "Constitución: coordinar actividades ([Propuestas Infantil](https://docs.google.com/document/d/12r3qJ3KmXw2f3DuBKyN28V985YwQbtDkXZ0l8wxc8Co/edit?usp=sharing))"
        ]
      },
      {
        day: "Jueves",
        date: "3 Dic",
        items: [
          "16:30h Comisión 60.º aniversario (con Javi) / Reunión por cursos",
          "Infantil: revisar ítems Educamos ([Carpeta ítems](https://drive.google.com/drive/folders/1ef8LyT-vloqeOtaxkJ4gaAq5ZayPDml4?usp=sharing))"
        ]
      },
      {
        day: "Viernes",
        date: "4 Dic",
        items: [
          "Celebración Día de la Constitución"
        ]
      }
    ],
    generalNotes: "Juntas 1.ª Ev. (saloncito): Mar 15 (1.º–3.º) · Mié 16 (4.º–6.º) · Jue 17 (Inf.). Festivales Navidad: 11–18 dic. Mar 22 dic: horario septiembre (sin extraescolares).",
    fullEmailText: `Hola a todos:

Comenzamos diciembre y con esto viene que pronto terminará el trimestre. Ha llegado el frío y la vuelta a la calefacción: si alguien ve que en alguna clase hace frío o demasiado calor decídselo a Antonio; en caso de no verle, al que no debéis decírselo nunca es a Pedro.

OPERACIÓN EURO
Esta semana ponemos en marcha la Operación Euro, que toma el relevo de la tradicional Operación Kilo. Susana López ya os ha explicado la campaña en Educamos y José Manuel Pulido os ha enviado las indicaciones para trabajarla en las tutorías.
Los donativos se destinarán a Cáritas Parroquial, que los convertirá en tarjetas monedero para que las familias del barrio puedan elegir y comprar en un supermercado de la zona los alimentos que necesiten. Es una oportunidad para hablar con el alumnado de una solidaridad que respeta la dignidad y la capacidad de decisión de cada familia.
El equipo de tutoría de 2.º de ESO, en coordinación con Pastoral, ha preparado materiales para trabajar la campaña en el aula. Os animo a aprovecharlos e implicar también a las familias. El lunes 21 de diciembre es el último día para recoger los donativos. Cada tutor o tutora recogerá lo aportado por su grupo y lo llevará a portería. Gracias por vuestra ayuda en estas semanas tan llenas.

ACTIVIDADES POR EL DÍA DE LA CONSTITUCIÓN
El equipo de Educación Infantil ha preparado varias actividades para celebrar el Día de la Constitución Española. Os dejo el documento con las propuestas y animo a los equipos de Primaria a echarles un vistazo y sumarse a alguna que encaje con su grupo: [Propuestas de Infantil para el Día de la Constitución](https://docs.google.com/document/d/12r3qJ3KmXw2f3DuBKyN28V985YwQbtDkXZ0l8wxc8Co/edit?usp=sharing)
Si alguna os interesa, podéis poneros en contacto con las profesoras del curso de Infantil que vaya a realizarla y acordar qué parte podéis hacer juntos, según los horarios y las posibilidades de cada grupo. Si esta vez no os encaja, no pasa nada. Estoy seguro de que algún curso encontrará la ocasión de compartir una actividad. Estos ratos enriquecen mucho a los niños y nos ayudan a trabajar más cerca entre las dos etapas.

REUNIÓN DEL JUEVES Y CIERRE DEL TRIMESTRE
Este jueves, 3 de diciembre, quienes el curso pasado pedisteis formar parte de la comisión del 60.º aniversario os reuniréis con Javi a las 16:30. Él os indicará dónde será la reunión. Los demás nos reuniremos por cursos.
A las profesoras de Infantil os pido que, durante la reunión del jueves, cada una compruebe en Educamos que tiene todos los ítems que necesita para evaluar. Si os falta alguno o veis algún error, comprobad primero que el ítem está actualizado y aparece correctamente en el documento de referencia. Después, enviadme un correo breve indicando qué ítem falta o qué hay que corregir, para que pueda dejarlo resuelto ese mismo jueves: [Carpeta de ítems de Infantil trimestre](https://drive.google.com/drive/folders/1ef8LyT-vloqeOtaxkJ4gaAq5ZayPDml4?usp=sharing)
Es muy probable que esta sea la última reunión de equipos docentes del trimestre. Os animo a aprovecharla para revisar lo que queda pendiente y acordar cómo cerrar estas últimas semanas. En principio, el jueves 10 de diciembre se presentará el plan estratégico del año. La siguiente reunión será la de la junta de evaluación.

JUNTAS DE LA PRIMERA EVALUACIÓN (TODAS EN EL SALONCITO)
• Martes 15 de diciembre · 1.º a 3.º de Primaria, de 16:30 a 18:30.
• Miércoles 16 de diciembre · 4.º a 6.º de Primaria, de 16:30 a 18:30.
• Jueves 17 de diciembre · Educación Infantil, de 16:15 a 18:00.

FESTIVALES Y ACTIVIDADES DE NAVIDAD
• Viernes 11 de diciembre · Festival de 2.º de Primaria.
• Lunes 14 de diciembre · Festival de 1.º de Primaria.
• Martes 15 de diciembre · Festival de 3 años.
• Miércoles 16 de diciembre · Festival de 4 años.
• Jueves 17 de diciembre · Festival de 5 años.
• Viernes 18 de diciembre · Festival de 3.º a 6.º de Primaria.
• Lunes 21 de diciembre · Excursión al Retiro de 4.º B y C de Primaria.
• Martes 22 de diciembre · Jornada Navideña y visita del Cartero Real en Infantil y Primaria.

CONCURSO DE DECORACIÓN NAVIDEÑA
Este año os propongo que cada curso prepare su propia decoración. Es bonito que el colegio respire Navidad y que, al recorrerlo, cada alumno pueda reconocer algo que ha ayudado a crear.
La condición principal es que participe todo el curso y que cada alumno tenga un papel. A partir de ahí, tenéis total libertad creativa. Si os encaja con lo que estáis trabajando en clase, podéis aprovechar la actividad para valorar aprendizajes dentro de asignaturas como plástica.
Cada curso se organizará con los recursos que tenga a su alcance y podrá pedir al alumnado que aporte los materiales que considere oportunos, ya sea para hacer un belén o para cualquier otra idea. La decoración tendrá que poder retirarse fácilmente cuando acabe la Navidad.
La idea es que todo quede montado durante la semana del 14 al 18 de diciembre, para que podamos disfrutar de la decoración esos días. El lunes 21 por la tarde, el jurado recorrerá el colegio para ver las decoraciones y elegir a los ganadores. Lo formarán representantes del alumnado y concretaremos más adelante cómo seleccionarlos:
• Los representantes de 4.º a 6.º de Primaria valorarán las decoraciones de Infantil.
• Los representantes de Infantil valorarán las de 1.º a 3.º de Primaria.
• Los representantes de 1.º a 3.º de Primaria valorarán las de 4.º a 6.º de Primaria.
Habrá un curso ganador por categoría y cada ganador podrá elegir una salida para el tercer trimestre, entre las opciones que podamos organizar. También me gustaría que esa tarde aprovecháramos para visitar a los compañeros de otros cursos, enseñarles lo que hemos preparado y, si nos animamos, cantar algún villancico juntos.

HORARIO DEL ÚLTIMO DÍA
El martes 22, último día lectivo del trimestre, recuperamos la jornada de septiembre, con los horarios de 9:00 a 13:00 y de 8:45 a 12:45, según el grupo. El comedor será de 13:00 a 15:00 y ese día no habrá extraescolares ni al mediodía ni por la tarde. La semana que viene escribiré a las familias para recordarles los horarios y explicarles cómo se organizará el comedor ese día.

REFLEXIÓN DEL EVANGELIO · ADVIENTO
Para terminar, me gustaría quedarme con una palabra que Jesús repite en el Evangelio de este primer domingo de Adviento: «Velad». Al leerla, me he preguntado cuántas veces estoy delante de alguien y, sin embargo, mi atención ya está en lo siguiente. En el colegio es fácil que me pase. Mientras un niño intenta contarme algo, ya estoy pensando en ese mensaje que aún tengo que responder.
Vivir atentos exige, a veces, quitar algo de en medio. Dejar el móvil boca abajo, cerrar un momento el ordenador o resistir la tentación de llenar cada silencio con una respuesta. Como profes, sabemos cuánto puede cambiar una conversación cuando un niño se da cuenta de que tiene tiempo para encontrar las palabras y decir lo que le pasa.
El Adviento me recuerda que el Señor viene y que puedo pasar de largo si voy demasiado deprisa. Por eso, en estas semanas tan llenas, quiero hacerme una pregunta al terminar el día: ¿a quién he mirado hoy con la calma suficiente para descubrir algo que las prisas me habrían hecho pasar por alto? Quizá esa sea una manera sencilla de preparar la Navidad en el colegio: hacer sitio, de verdad, a quien tengo delante o en la clase junto a la mía...

Os deseo una feliz semana y un buen comienzo de Adviento.`
  },
  {
    id: "plan-semana-23-27-nov-2026",
    weekTitle: "Semana del 23 al 27 de Noviembre",
    academicYear: "2026/2027",
    summary: "Talleres 5.º EP, Beti Jai (6.º), Educapop, Cross Escolar, Mis familias en el cole y Musical San Francisco.",
    publishedAt: "2026-11-23",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1795392000000,
    days: [
      {
        day: "Lunes",
        date: "23 Nov",
        items: [
          "Talleres 5.º EP (mañana)",
          "Último día fotos escolares",
          "Oración difuntos (Inf. y 1.º–2.º)"
        ]
      },
      {
        day: "Martes",
        date: "24 Nov",
        items: [
          "8:20h Diez Minutos Con Dios",
          "9:15h Beti Jai · 6.º B y C",
          "Talleres 5.º EP (mañana)",
          "16:30h Reunión familias 3 años"
        ]
      },
      {
        day: "Miércoles",
        date: "25 Nov",
        items: [
          "9:15h Beti Jai · 6.º A",
          "Talleres 5.º EP (mañana)"
        ]
      },
      {
        day: "Jueves",
        date: "26 Nov",
        items: [
          "Educapop: 9:30h (3.º–4.º) · 11:00h (5.º–6.º)",
          "Reunión por cursos / GLP Inglés Inf."
        ]
      },
      {
        day: "Viernes",
        date: "27 Nov",
        items: [
          "Educapop: 9:00h (Inf.) · 11:00h (1.º–2.º)",
          "9:30h Cross Escolar (5.º–6.º)",
          "14:30h Mis familias en el cole (4–5 años)",
          "Musical San Francisco (recoger espacios)"
        ]
      }
    ],
    generalNotes: "Cambridge (desde 2.º EP): recomendar a alumnos con notable o superior. Lunes: avisar a Joli ampliación 3 años.",
    fullEmailText: `Hola a todos:

Comenzamos una nueva semana que, esta vez sí, viene un poquito más cargada de actividades que las anteriores. Entre talleres, salidas, conciertos y preparativos de Navidad, tenemos unos días bastante completos por delante.

Os dejo, como cada semana, las cuestiones más importantes para que podamos organizarnos.

5.º DE PRIMARIA – TALLERES «APRENDER A AMAR»
Esta semana los alumnos de 5.º de Primaria tendrán las tres sesiones restantes de los talleres de la Universidad Francisco de Vitoria, lunes, martes y miércoles por la mañana, según la programación organizada con Esther.
Si algún tutor quiere estar presente en una sesión en la que tiene clase un especialista, podrá intercambiarse con él para que el especialista atienda al grupo que le correspondería al tutor. Estos cambios los organizaréis directamente entre tutores y especialistas, garantizando que todos los grupos queden atendidos.

MARTES 24 Y MIÉRCOLES 25 – VISITA AL BETI JAI
Los alumnos de 6.º de Primaria realizarán esta semana su visita al frontón Beti Jai.
• Martes 24: 6.º C y 6.º B, acompañados por Pili y José.
• Miércoles 25: 6.º A, acompañado por Álvaro y Dani.
En ambos casos, el autobús recogerá a los grupos aproximadamente a las 9:15 h en el metro de Batán. Si algún especialista tiene clase en cualquiera de las clases que han salido deberá sustituir al tutor allá donde tuviera clase; tutores, recordad revisar las autorizaciones. Como llegaremos bastante justos se ha recomendado a las familias quedarse al comedor ese día.

JUEVES 26 Y VIERNES 27 – CONCIERTO PEDAGÓGICO EDUCAPOP
Este jueves tendremos el concierto pedagógico de Educapop en el salón de actos:
• 3.º y 4.º de Primaria: 9:30 h.
• 5.º y 6.º de Primaria: 11:00 h.
Los grupos bajarán acompañados por el profesor que tenga clase con ellos en esa sesión, no necesariamente por el tutor. Especial atención en 3.º y 4.º, ya que el concierto comienza a las 9:30 h y el cambio de sesión es a las 9:45 h.

El viernes tendremos una nueva jornada del concierto pedagógico de Educapop en el salón de actos, esta vez para Infantil y 1.º y 2.º de Primaria:
• Educación Infantil: 9:00 h.
• 1.º y 2.º de Primaria: 11:00 h.
En Infantil, cada tutora acompañará a su grupo, junto con los profesores de apoyo correspondientes. En Primaria, al participar únicamente algunos cursos, acompañará a los alumnos el profesor que tenga clase con ellos en esa sesión, sin necesidad de que sea el tutor.

VIERNES 27 – CROSS ESCOLAR DE LATINA
Los alumnos de 5.º y 6.º de Primaria participarán en el Cross Escolar de Latina, acompañados por sus tutores y David Sagaseta. En principio los buses nos recogerán entre las 9:30 y las 9:45, por lo que llegamos, dejamos lo que haya que dejar en clase y salimos.
La actividad ocupará toda la mañana y, en principio, esperamos estar de vuelta para comer en el colegio. Como sabemos por otros años que los horarios pueden variar bastante, iremos informando durante la mañana según avance la actividad.

VIERNES 27 – «MIS FAMILIAS EN EL COLE» (4 Y 5 AÑOS)
Este viernes por la tarde tendremos también una nueva jornada de «Mis papás en el cole», en esta ocasión para los grupos de 4 y 5 años de Infantil. Los grupos de 3 años todavía no participarán.
Las puertas se abrirán a las 14:30 h como siempre y bajarán las tutoras del grupo C a recoger a las familias. Os pido que recordemos a las familias la importancia de participar en estos talleres, que son una oportunidad estupenda para compartir la vida del colegio con sus hijos. Tenemos ya muchísimo trabajo preparado y organizado, así que ahora solo queda disfrutarlo y animar a las familias a participar.

MARTES 24 – REUNIÓN CON LAS FAMILIAS DE 3 AÑOS
Os recuerdo que el martes, a las 16:30 h en el salón de actos, tendremos la reunión de acogida de las familias de 3 años con el Equipo Directivo.
Las familias que lo necesiten podrán dejar a sus hijos en el servicio de ampliación. Por favor, mañana lunes las tutoras comunicaréis a Joli una estimación de los niños que necesitarán este servicio, según lo que os hayan trasladado las familias, para que podamos organizarlo.

MARTES 24 – DIEZ MINUTOS CON DIOS
Este martes tendremos nuevamente nuestro encuentro de Diez Minutos Con Dios abierto a toda la comunidad educativa, a las 8:20 h en la iglesia.
Os animo a que desde las tutorías recordemos la invitación a las familias y las animemos a participar en este pequeño momento de oración compartida antes de comenzar las clases.

ORACIÓN POR LOS FIELES DIFUNTOS
Esta semana corresponde realizar la oración por los fieles difuntos a Educación Infantil y 1.º y 2.º de Primaria.
Desde Pastoral ya nos enviaron ayer toda la información a través de Educamos, por lo que tenemos disponibles los materiales necesarios para organizarla.

REUNIÓN DEL JUEVES
Este jueves aprovecharemos la reunión para trabajar por cursos y avanzar en las cuestiones que cada equipo tenga pendientes.
La excepción serán las profesoras de Inglés de Infantil, que se reunirán con la asesora pedagógica de Great Little People para revisar el funcionamiento del método, compartir cómo está avanzando el curso y resolver posibles dudas.

VIERNES 27 – MUSICAL DE SAN FRANCISCO Y ORGANIZACIÓN DE ESPACIOS
Con motivo de una nueva representación del musical de San Francisco de Asís, el viernes se retirarán las colchonetas y materiales del gimnasio, que quedarán guardados en el oratorio situado junto al saloncito. El lunes volverá a estar todo colocado.
Además, como estamos utilizando el salón de actos para los ensayos de Navidad, os pido que el viernes por la mañana dejemos recogidos los micrófonos, pies, altavoces y demás materiales, para que todo esté preparado para el musical.

LUNES 23 – RECOGIDA DEL DINERO DE LAS FOTOGRAFÍAS
En principio, mañana lunes es el último día para recoger el dinero de las fotografías escolares.
Por favor, recordad a las familias que todavía tengan algo pendiente que deben entregar el importe correspondiente o devolver el paquete de fotografías si no desean adquirirlo, para que podamos cerrar esto cuanto antes y cada tutor contarlo dejándolo en el sobre que os dieron Rubén o Elena y apuntándolo en la hoja de pagos.

EXÁMENES OFICIALES DE CAMBRIDGE
Ya está publicada la circular para la inscripción a los exámenes de Cambridge: Starters, Movers y Flyers, dirigidos a alumnos a partir de 2.º de Primaria.
Aunque todavía tenemos tiempo, os recuerdo a los profesores de Inglés que, como acordamos en el departamento, debemos recomendar la participación a aquellos alumnos con una media de notable o superior que consideremos preparados para superar la prueba. La idea es que antes de terminar el trimestre hayamos trasladado esta recomendación a todas las familias correspondientes.

REFLEXIÓN DEL EVANGELIO
El Evangelio de hoy nos recuerda unas palabras de Jesús que creo que tienen muchísimo que ver con nuestra vocación: «Cada vez que lo hicisteis con uno de estos, mis hermanos más pequeños, conmigo lo hicisteis».
Y creo que hay algo especialmente importante en nuestra labor como profesores: hacer las cosas bien, incluso cuando nadie nos está mirando.
Porque cuidar a un alumno, acompañar a una familia o ayudar a un compañero no debería depender de que alguien lo vea, lo reconozca o nos lo agradezca. Debería nacer, sencillamente, de estar convencidos de que es lo que debemos hacer.
A veces los gestos más importantes de nuestro trabajo son precisamente esos que nadie ve: quedarnos un momento más con un niño que nos necesita, preocuparnos por un compañero o dedicar un tiempo extra a una familia que necesita ser escuchada.
Quizá ahí esté una de las mejores formas de vivir nuestra vocación: ser las mismas personas cuando nos están mirando que cuando no lo hacen. Trabajar con transparencia, coherencia y cariño, no porque alguien nos lo exija, sino porque creemos en lo que hacemos.`
  },
  {
    id: "plan-semana-16-20-nov-2026",
    weekTitle: "Semana del 16 al 20 de Noviembre: Jubilación de Isabel, Lifeteen, Derechos del Niño y Congreso de Franciscanismo",
    academicYear: "2026/2027",
    summary: "Semana pasada por agua (con los nuevos patios cubiertos). Celebración de jubilación de Isabel (jueves 16:30h en la iglesia), charlas Lifeteen 5.º y 6.º EP (miércoles), reunión telemática 5.º EP «Aprender a Amar» (miércoles 17:00h), proyecto «Tejiendo Compromiso Social en Red» (charla familias martes 17 y pijama el viernes 20), oración por los difuntos (3.º-6.º EP), recordatorio de pagos pendientes y sustituciones por Congreso de Franciscanismo.",
    publishedAt: "2026-11-16",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1794787200000,
    days: [
      {
        day: "Lunes",
        date: "16 Nov",
        items: [
          "📖 Motivación «Tejiendo Compromiso Social en Red» (cuento en aulas tras Diez Minutos Contigo).",
          "💶 Recordar a familias pagos pendientes de actividades (sobres a Elena, Rubén o Bea).",
          "🙏 Semana de Oración por los difuntos (3.º a 6.º EP · ver PDF en Diez Minutos con Dios)."
        ]
      },
      {
        day: "Martes",
        date: "17 Nov",
        items: [
          "🏡 16:30h (Saloncito): Charla familias sobre acogimiento familiar («¿Sabes que cerca de ti hay un niño que necesita una familia?»).",
          "📢 Convocatoria reunión acogida familias 3 años (para el martes 24 nov, 16:30h).",
          "📱 Tutores 5.º EP: recordar a familias la videollamada informativa del miércoles."
        ]
      },
      {
        day: "Miércoles",
        date: "18 Nov",
        items: [
          "🔥 Charlas Lifeteen (sala Lifeteen): 9:00h 6.º EP · 11:00h 5.º EP.",
          "💻 17:00h (Telemática): Reunión familias 5.º EP · Talleres «Aprender a Amar» (UFV).",
          "🔁 Congreso Franciscanismo (mañana): ausencias de Lourdes y Susana (pendientes de sustituciones)."
        ]
      },
      {
        day: "Jueves",
        date: "19 Nov",
        items: [
          "🎉 16:30h (Iglesia): Celebración de jubilación de Isabel.",
          "🔁 Congreso Franciscanismo (mañana): ausencias de Dani y Belén (pendientes de sustituciones)."
        ]
      },
      {
        day: "Viernes",
        date: "20 Nov",
        items: [
          "👕 Día Internacional de los Derechos del Niño: venir con camiseta del pijama (encima o debajo del jersey).",
          "🕯️ Sin sesión de Oratorio en 5 años B (se recuperará más adelante).",
          "🔁 Congreso Franciscanismo (mañana): ausencias de Pilar Fuentes y Susana."
        ]
      }
    ],
    generalNotes: "Jueves 19 (16:30h, iglesia): Celebración jubilación de Isabel. Martes 17 (16:30h, saloncito): Charla familias acogimiento familiar. Miércoles 18: Lifeteen 6.º EP (9:00h) y 5.º EP (11:00h) en sala Lifeteen; 17:00h reunión telemática familias 5.º EP UFV. Viernes 20: Camiseta de pijama (Derechos del Niño) y sin Oratorio en 5 años B. Congreso Franciscanismo (mañanas): Mié Lourdes y Susana · Jue Dani y Belén · Vie Pilar Fuentes y Susana. Martes 24 nov (16:30h, salón de actos): Reunión acogida familias 3 años (sin asistencia de tutoras).",
    fullEmailText: `Buenos días a todos:

Comenzamos una nueva semana que, por lo que parece no va a permitir que guardemos los paraguas, mira que bien nos vienen los techados nuevos de los patios cubiertos…
Os dejo, como cada semana, las cuestiones más importantes que tenemos por delante.

REUNIÓN DEL JUEVES – CELEBRACIÓN DE ISABEL
Como ya habéis podido ver a través de Educamos, Isabel nos ha vuelto a invitar a compartir con ella la celebración de su jubilación, que, por desgracia, no pudo tener lugar en la fecha que teníamos prevista inicialmente.
Por tanto, este jueves nos encontraremos todos a las 16:30 h en la iglesia para acompañarla en este momento tan especial y poder celebrar, por fin, tantos años de entrega y dedicación a nuestro colegio.

MIÉRCOLES 18 – CHARLAS DE ACOGIDA DE LIFETEEN
Este miércoles tendrán lugar las charlas de acogida de Lifeteen para los alumnos de 5.º y 6.º de Primaria.
Los horarios serán los siguientes:
• 6.º de Primaria: 9:00 h.
• 5.º de Primaria: 11:00 h.
Ambas charlas se realizarán en la sala Lifeteen.

REUNIÓN DE ACOGIDA CON LAS FAMILIAS DE 3 AÑOS
Esta semana enviaremos también la convocatoria para la reunión de acogida de las familias de 3 años con el Equipo Directivo, que tendrá lugar el martes 24 de noviembre a las 16:30 h en el salón de actos.
Como ya hicimos el curso pasado, será un encuentro para dar la bienvenida a las familias, compartir un ratito con ellas y explicar algunos aspectos generales del funcionamiento del centro: la importancia de la aportación voluntaria, los diferentes servicios, cuestiones organizativas, etc. No es necesario que las tutoras asistan, ya que la reunión estará centrada en asuntos generales de gestión y funcionamiento del colegio.
Os lo comento simplemente porque, en principio, mañana se publicará la convocatoria para que las familias tengan toda la información. Además, aquellas familias que lo necesiten podrán dejar a sus hijos en el servicio de Ampliar mientras se desarrolla la reunión.

ORACIÓN POR LOS DIFUNTOS – 3.º A 6.º DE PRIMARIA
Esta semana los cursos de 3.º a 6.º de Primaria tendrán su momento de oración por los familiares y personas queridas que han fallecido.
Toda la información se ha enviado ya a través de Educamos y tenéis también el documento correspondiente enlazado en el PDF de Diez Minutos con Dios.

PAGOS PENDIENTES DE LAS ACTIVIDADES DEL TRIMESTRE
Os pido, por favor, que esta semana volvamos a recordar a las familias que todavía no han abonado las actividades del trimestre que deben realizar el pago cuanto antes.
Sé que muchos ya habéis insistido en ello desde las tutorías, pero es importante que no quede por nuestra parte y que ningún pago se quede pendiente simplemente por un despiste o porque las familias entiendan que, al no habérselo vuelto a recordar, ya no es necesario abonarlo. Evidentemente, ningún alumno debe quedarse sin participar en una actividad por una dificultad económica familiar, y esas situaciones siempre las trataremos con la sensibilidad y discreción que merecen. Pero una cosa es eso y otra que se vayan dejando pasar los pagos sin justificación.
En cuanto entreguen el dinero, las familias deberán hacérselo llegar al tutor en su sobre correspondiente, y posteriormente el tutor se lo entregará a Elena, Rubén o a Bea.

5.º DE PRIMARIA – TALLERES «APRENDER A AMAR» DE LA UNIVERSIDAD FRANCISCO DE VITORIA
La próxima semana los alumnos de 5.º de Primaria participarán en los talleres «Aprender a Amar», impartidos por la Universidad Francisco de Vitoria.
Como parte de esta actividad, este miércoles tendrá lugar una reunión informativa con las familias, que se realizará de manera telemática, a través de videollamada a las 17:00. Os pido, por favor, a los tutores de 5.º que mañana enviéis un mensaje a las familias recordándoles la reunión y, especialmente, la importancia de participar en ella.

PROYECTO «TEJIENDO COMPROMISO SOCIAL EN RED»
Comenzamos también esta semana el proyecto Tejiendo Compromiso Social en Red, en el que ya han empezado a trabajar nuestros compañeros de 5 años, que nos han hecho llegar por correo la propuesta.
Os dejo igualmente adjunto el PDF con toda la información, pero os resumo las tres cuestiones principales:
1. Motivación en las aulas: Después de Diez Minutos Contigo, realizaremos la actividad de motivación a través de uno de los dos cuentos propuestos, según el curso correspondiente. Tenéis todo explicado en el documento adjunto.
2. Charla para las familias – martes 17: El martes 17 de noviembre, a las 16:30 h en el saloncito, tendrá lugar la charla: «¿Sabes que cerca de ti hay un niño que necesita una familia?» En ella se hablará sobre el acogimiento familiar y la importancia de ofrecer un hogar a aquellos niños que lo necesitan. Os pido que desde las tutorías animemos a las familias a participar. Creo que es una oportunidad muy bonita para conocer una realidad que muchas veces tenemos más cerca de lo que pensamos.
3. Viernes 20 – Día Internacional de los Derechos del Niño: Con motivo del Día Internacional de los Derechos del Niño, nos uniremos a la propuesta de la Asamblea de Acogida con un gesto muy sencillo: venir todos al colegio con la camiseta del pijama. La idea es que el pijama sea un símbolo del calor del hogar, de la acogida y de ese entorno familiar que todos los niños merecen tener. Como tampoco queremos que nadie termine pasando frío, podemos llevar la camiseta del pijama por encima o por debajo del jersey, como cada uno prefiera. Lo importante es participar en el gesto y en lo que representa.

CONGRESO INTERNACIONAL DE FRANCISCANISMO
Esta semana varios compañeros de Pastoral participarán en el Congreso Internacional de Franciscanismo.
Os indico los días para que los tengamos presentes de cara a las sustituciones, todo será en horario de mañana:
• Miércoles 18: Lourdes y Susana.
• Jueves 19: Dani y Belén.
• Viernes 20: Pilar Fuentes y Susana.
Os pido que durante estos días estemos especialmente pendientes del calendario de sustituciones, ya que tendremos que organizar las ausencias correspondientes.

VIERNES 20 – ORATORIO
Por último, os recuerdo que este viernes no habrá sesión de oratorio en 5 años B.
La sesión se recuperará más adelante ya lo habláis Tere y Susana.

REFLEXIÓN DEL EVANGELIO
Un señor confía a sus servidores diferentes talentos y, mientras unos los ponen a trabajar y consiguen multiplicarlos, otro decide esconder el suyo por miedo a perderlo.
Cada día tenemos delante a niños llenos de talentos. Algunos son muy evidentes y otros están mucho más escondidos. Y quizá una de nuestras responsabilidades más bonitas sea precisamente esa: ayudar a descubrir los talentos de aquellos alumnos que todavía no saben que los tienen.
Pero también creo que el Evangelio nos invita a mirarnos a nosotros mismos. Porque todos tenemos nuestros propios talentos, nuestras capacidades y nuestras fortalezas. Y merece la pena preguntarnos de vez en cuando si realmente los estamos poniendo al servicio de los demás o si, por comodidad, por miedo o simplemente por la rutina, estamos dejando alguno guardado.
Al final, lo importante no es cuántos talentos hemos recibido, sino qué hacemos con ellos.

Que paséis todos una estupenda semana.`
  },
  {
    id: "plan-semana-9-13-nov-2026",
    weekTitle: "Semana del 9 al 13 de Noviembre: Formación Franciscana, Lluvias y Patios Cubiertos, Ofrenda Almudena y Huelga General",
    academicYear: "2026/2027",
    summary: "Semana de 4 días (lunes festivo de la Almudena). Primera formación franciscana del curso (jueves 16:30h en el saloncito), protocolo de patios de recreo y recogidas cubiertas por lluvia, últimas ofrendas florales a la Virgen de la Almudena (martes 10), jornada de huelga general (miércoles 11 con actividades de consolidación y coordinación con Óscar en extraescolares) y cortes de tráfico por obras de la A-5 desde el martes 10.",
    publishedAt: "2026-11-09",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1794182400000,
    days: [
      {
        day: "Lunes",
        date: "9 Nov",
        items: [
          "🍂 Festivo escolar en Madrid: Santa María la Real de la Almudena (Patrona de la ciudad).",
          "🕊️ Sin actividad lectiva en el colegio."
        ]
      },
      {
        day: "Martes",
        date: "10 Nov",
        items: [
          "💐 Últimas ofrendas a la Virgen de la Almudena: 8:45h a 12:00h en el colegio (acompaña el profesor titular de cada grupo).",
          "🚗 Obras A-5: cortes de circulación y cierre de conexión directa con túneles de M-30 en ambos sentidos (desvíos por Pº Extremadura y Avda. Portugal).",
          "🌧️ Previsión de lluvias: activación de protocolo de patios y recogidas en zonas cubiertas si es necesario."
        ]
      },
      {
        day: "Miércoles",
        date: "11 Nov",
        items: [
          "⚠️ Jornada de Huelga General: responder a la mayor brevedad el sondeo enviado por Javi para organizar el centro.",
          "🏫 Apertura ordinaria del centro escolar: en caso de ausencias de alumnado, evitar avanzar temario nuevo y realizar actividades de repaso/refuerzo.",
          "🏀 Extraescolares (Alventus): Óscar informará de qué actividades se realizan según monitores. No improvisar cambios de espacio sin consultar a Óscar."
        ]
      },
      {
        day: "Jueves",
        date: "12 Nov",
        items: [
          "✝️ 16:30h a 18:00h: Primera reunión de Formación Franciscana del curso para todo el claustro en el Saloncito.",
          "🌧️ Recreos y salidas en zonas cubiertas en caso de lluvia."
        ]
      },
      {
        day: "Viernes",
        date: "13 Nov",
        items: [
          "📚 Jornada lectiva ordinaria y consolidación de objetivos semanales.",
          "🌧️ Recogidas de familias en pabellones cubiertos según protocolo."
        ]
      }
    ],
    generalNotes: "Jueves 12: 16:30h a 18:00h Formación franciscana en el saloncito. Martes 10: Últimas ofrendas a la Almudena (8:45-12:00) y cortes de tráfico por obras de la A-5 (conexión M-30 cerrada). Miércoles 11: Huelga general (sondeo de Javi, actividades de repaso/refuerzo y coordinar extraescolares exclusivamente con Óscar). Protocolo de Lluvia: Recreos cubiertos (Comedor: 1.º y 2.º EP · 2.º patio: 3.º y 4.º EP · 3.º patio: 5.º EP · Portería: 6.º EP) y recogidas de familias (Portería: 5.º y 6.º EP · 3.º-4.º ESO: 3.º y 4.º EP · 1.º-2.º ESO: 2.º EP · Comedor: 1.º EP).",
    fullEmailText: `Buenos días a todos:

Comenzamos una nueva semana, otra vez cortita y, por lo que parece, bastante pasada por agua.

REUNIÓN DEL JUEVES – FORMACIÓN FRANCISCANA
Este jueves tendremos nuestra primera formación franciscana del curso.
En principio, nos encontraremos todos a las 16:30 h en el saloncito y la sesión finalizará, a las 18:00 h.

PATIOS Y RECOGIDAS EN DÍAS DE LLUVIA
Como esta semana parece que vamos a tener bastante lluvia, os recuerdo brevemente cómo nos organizamos tanto para los patios como para las recogidas.

Patios de recreo
Cuando llueva, los recreos se realizarán en los patios cubiertos, con la siguiente distribución:
• Primer patio cubierto (comedor): 1.º y 2.º de Primaria.
• Segundo patio cubierto: 3.º y 4.º de Primaria.
• Tercer patio cubierto: 5.º de Primaria.
• Último patio cubierto (portería): 6.º de Primaria.

Recogidas de las familias
También se realizarán en las zonas cubiertas. Os recuerdo la distribución, comenzando desde el pabellón más bajo:
• Pabellón de portería: 5.º y 6.º de Primaria.
• Pabellón de 3.º y 4.º de ESO: 3.º y 4.º de Primaria.
• Pabellón de 1.º y 2.º de ESO: 2.º de Primaria.
• Pabellón del comedor: 1.º de Primaria.
Así evitaremos movimientos innecesarios y podremos organizar las salidas de manera más cómoda para todos.

MARTES 10 – ÚLTIMAS OFRENDAS A LA VIRGEN DE LA ALMUDENA
Este martes terminaremos las ofrendas florales a la Virgen de la Almudena de este curso.
La organización será exactamente igual que el viernes pasado: el profesor que esté con el grupo en ese momento será quien lo acompañe durante la ofrenda.
Os recuerdo los horarios:
• 8:45 h: 3 años A
• 9:00 h: 4 años
• 9:15 h: 1.º C de Primaria
• 9:30 h: 1.º B de Primaria
• 9:45 h: 1.º A de Primaria
• 10:00 h: 3.º de Primaria (3.º A)
• 10:15 h: 3.º B de Primaria
• 11:00 h: 3.º C de Primaria
• 11:15 h: 5.º de Primaria (5.º A)
• 11:30 h: 5.º B de Primaria
• 11:45 h: 6.º C de Primaria

MIÉRCOLES 11 – HUELGA GENERAL
Como ya sabéis, este miércoles está convocada una huelga general, sobre la que hemos recibido diferentes comunicaciones.
En primer lugar, Javi nos ha enviado un sondeo para conocer, de manera orientativa, la intención del profesorado de cara a esta jornada. Os agradeceríamos que, en la medida de lo posible, pudierais responderlo para facilitar la organización del centro cuanto antes.
Por otro lado, os dejo adjunta la comunicación que se ha enviado a las familias, para que todos conozcamos la información que han recibido y podamos resolver cualquier duda que nos planteen.
El colegio abrirá sus puertas y trataremos de desarrollar la jornada con la mayor normalidad posible, adaptándonos, evidentemente, a las circunstancias que nos encontremos.
Si finalmente tenemos una ausencia significativa de alumnado, lo más prudente será evitar avanzar contenidos curriculares nuevos, de manera que podamos organizar actividades de repaso, refuerzo o consolidación sin perjudicar a quienes no hayan podido asistir.
En cuanto a las actividades extraescolares, también os adjunto el comunicado que Alventus ha enviado a las familias. Es importante que lo leamos para saber qué información se ha trasladado y poder responder si mañana algún padre nos pregunta.
El miércoles, Óscar nos irá informando de qué actividades pueden desarrollarse y cuáles pueden verse afectadas, en función de la asistencia de los monitores.
Por favor, ante cualquier duda sobre dónde debe quedarse un alumno o si su actividad se realiza, consultad siempre con Óscar. No debemos enviar a los niños a otros espacios ni improvisar cambios sin tener confirmación. Es preferible consultar y asegurarnos de que cada uno está donde corresponde.

DESDE EL MARTES 10 – CAMBIOS DE CIRCULACIÓN POR LAS OBRAS DE LA A-5
Os recuerdo también que desde mañana martes 10 comienzan los nuevos cortes de circulación relacionados con las obras de soterramiento de la A-5. La conexión directa entre la A-5 y los túneles de la M-30 quedará cerrada en ambos sentidos, por lo que quienes utilizamos habitualmente estos accesos tendremos que buscar itinerarios alternativos.
En muchos casos, esto supondrá tener que circular en superficie por el paseo de Extremadura y el entorno de la avenida de Portugal, con las complicaciones de tráfico que seguramente tendremos durante los primeros días.
Os recomiendo que encima con lluvias esta semana y huelgas en el transporte, lo tengáis en cuenta para organizar vuestros desplazamientos al colegio, especialmente mientras todos nos acostumbramos a los nuevos recorridos.

REFLEXIÓN DEL EVANGELIO
El Evangelio de ayer os hablaba de las diez jóvenes que esperan la llegada del esposo. Algunas estaban preparadas y otras, cuando llegó el momento, descubrieron que les faltaba lo necesario.
Creo que es una imagen muy bonita de algo que también forma parte de nuestra vocación como profesores: estar siempre preparados. Y no me refiero solamente a tener preparada la clase del día siguiente, que también. Me refiero a comprender que un buen profesor nunca termina de aprender.
Cambian las metodologías, aparecen nuevas tecnologías, evolucionan las necesidades de nuestros alumnos y surgen situaciones que hace unos años ni siquiera imaginábamos. Y nuestra responsabilidad es seguir creciendo para poder darles la mejor respuesta posible.
A veces podemos pensar que, después de tantos años de experiencia, ya tenemos bastante aprendido. Pero precisamente la experiencia debería enseñarnos que siempre nos queda algo por descubrir, algo que mejorar y algo que aprender de quienes tenemos al lado.
Quizá esa sea también una forma muy franciscana de entender nuestra profesión: seguir caminando con humildad, sin creernos nunca del todo preparados, pero con las ganas de estarlo cada día un poquito más.

Que tengamos una estupenda semana y que la lluvia nos dé alguna tregua, aunque solo sea en las entradas y salidas.`
  },
  {
    id: "plan-semana-2-6-nov-2026",
    weekTitle: "Semana del 2 al 6 de Noviembre: Talleres Cruz Roja, Ofrenda Almudena, Musical e Incorporación de Feli",
    academicYear: "2026/2027",
    summary: "Semana de 4 días (festivo el lunes). Talleres de AyS con Cruz Roja (miércoles 3.º-4.º en aulas y jueves 5.º en aula / 6.º en salón de actos), ofrendas florales en el colegio (viernes 6), reunión de Pastoral (jueves 16:30h) y equipos docentes, preparativos y estreno del musical de San Francisco (sábado 7), inicio de ensayos de Navidad e incorporación de Feli.",
    publishedAt: "2026-11-02",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1793577600000,
    days: [
      {
        day: "Lunes",
        date: "2 Nov",
        items: [
          "🍂 Festivo escolar (Puente de Todos los Santos).",
          "🕯️ Comienza Noviembre: mes dedicado a recordar y rezar por los fieles difuntos."
        ]
      },
      {
        day: "Martes",
        date: "3 Nov",
        items: [
          "👩‍🏫 Incorporación de Feli: asume el horario y las sesiones lectivas y de apoyo de Isabel.",
          "🤝 Normalidad y acompañamiento: escucha activa y seguimiento en tutorías tras el incidente del jueves (coordinado con Belén y Orientación)."
        ]
      },
      {
        day: "Miércoles",
        date: "4 Nov",
        items: [
          "🚑 Talleres AyS Cruz Roja (3.º y 4.º Primaria): por la mañana en sus propias aulas (el profesor titular permanece con su grupo).",
          "🎭 Salón de Actos: consultar reservas en el calendario para ensayos de Navidad (Infantil, 1.º y 2.º)."
        ]
      },
      {
        day: "Jueves",
        date: "5 Nov",
        items: [
          "🚑 Talleres AyS Cruz Roja (5.º y 6.º Primaria): 5.º en aula y 6.º en Salón de Actos.",
          "⛪ 16:30h Reunión de Pastoral (resto de profesores: trabajo por equipos docentes).",
          "📦 Tarde: despeje de caja escénica y montaje de bar/decorados del musical en gimnasio."
        ]
      },
      {
        day: "Viernes",
        date: "6 Nov",
        items: [
          "💐 Ofrenda Floral a la Virgen de la Almudena: celebración directa en el colegio.",
          "📦 11:00h Retirada de colchonetas y sillas del gimnasio hacia el oratorio.",
          "✨ Sábado 7: Estreno oficial del musical de San Francisco (respetar numeración de sillas)."
        ]
      }
    ],
    generalNotes: "Miércoles 4: Talleres Cruz Roja en 3.º y 4.º EP (aulas). Jueves 5: Talleres Cruz Roja en 5.º (aula) y 6.º (salón de actos); Reunión de Pastoral a las 16:30h y trabajo de equipos docentes. Viernes 6: Ofrendas florales a la Virgen de la Almudena en el colegio; retirada de sillas y colchonetas a las 11:00h al oratorio. Sábado 7: Estreno del musical (no mover pegatinas de numeración del salón de actos). Feli: Se incorpora asumiendo las sesiones y apoyos de Isabel. Acompañamiento: Mantener clima de serenidad, escucha natural con los alumnos y apoyo del Dpto. de Orientación.",
    fullEmailText: `Hola a todos, comenzamos una semana un poquito más corta de lo habitual, que seguro que también nos viene bien después de estos primeros meses de curso.

TALLERES DE APRENDIZAJE Y SERVICIO – CRUZ ROJA
Esta semana los alumnos de 3.º a 6.º de Primaria participarán en los talleres de Aprendizaje y Servicio impartidos por Cruz Roja.
Se organizarán de la siguiente manera:
• Miércoles 4: 3.º y 4.º de Primaria.
• Jueves 5: 5.º y 6.º de Primaria.
Los talleres se desarrollarán durante la mañana, en las aulas de cada grupo, salvo en el caso de 6.º de Primaria, que los realizará en el salón de actos.
Como hacemos habitualmente en actividades como Educación Vial, el profesor que tenga clase con el grupo en ese momento permanecerá con sus alumnos.

OFRENDA FLORAL A LA VIRGEN DE LA ALMUDENA
Esta semana comenzamos también las ofrendas florales a la Virgen de la Almudena, que se realizarán mayoritariamente el viernes 6.
Como ya sabemos, este año no tendremos ninguna salida para esta celebración, por lo que todos los cursos realizarán su ofrenda directamente en el colegio, siguiendo la organización prevista.

REUNIÓN DEL JUEVES
Este jueves, los miembros de Pastoral se reunirán con el equipo de Pastoral a las 16:30h. El resto de profesores aprovecharemos el tiempo de reunión para trabajar por equipos docentes y avanzar en las cuestiones pendientes de cada curso.

SALÓN DE ACTOS, ENSAYOS DE NAVIDAD Y ESTRENO DEL MUSICAL
Os he dejado ya incorporadas en el calendario las reservas del salón de actos para los ensayos de los festivales de Navidad, especialmente para Infantil y 1.º y 2.º de Primaria, que son los cursos que reciben a las familias: https://calendar.google.com/calendar/u/0?cid=dGFsbGVyYXVkaW92aXN1YWxAc2FuYnVlbmF2ZW50dXJhLm9yZw
Por otro lado, como sabéis, este sábado se estrena el musical de San Francisco, por lo que durante estos días se realizarán algunos preparativos que debemos tener en cuenta:
• Las sillas del salón de actos ya están numeradas con sus correspondientes pegatinas. Si bajamos con algún grupo, es importante que las dejemos exactamente como están.
• El jueves 5 por la tarde se despejarán los laterales de la caja escénica, retirando algunos muebles que se guardarán en el piso situado encima del escenario.
• En el gimnasio previo al salón de actos se instalarán el bar y parte de la decoración del musical. Podremos seguir utilizando únicamente el espacio que quede libre.
• El viernes 6, a partir de las 11:00 h, se retirarán del gimnasio las colchonetas y las sillas para evitar que se utilicen durante las entradas y salidas del público. Se guardarán en el oratorio.
Todo volverá a quedar colocado para que el martes 10, cuando regresemos al colegio, podamos utilizar los espacios con normalidad.

NOVIEMBRE, MES DE ORACIÓN POR LOS DIFUNTOS
Como nos recordó ayer Susana en su correo, comenzamos noviembre, un mes especialmente dedicado a recordar y rezar por nuestros familiares, amigos y todas aquellas personas que ya no están con nosotros.

COMIENZO DE FELI
Desde mañana se incorpora Feli haciendo las mismas sesiones y horas que hasta ahora ha estado haciendo Isabel, por lo que desde mañana volvemos a tener a Feli en nuestras filas.

SEGUIMIENTO DE LO OCURRIDO EL PASADO JUEVES
Por último, quería recordaros brevemente algunas cuestiones relacionadas con el grave incidente que vivimos el jueves pasado.
Como ya comentamos, el viernes transcurrió, en general, con bastante normalidad, algo que agradecemos especialmente después de lo sucedido.
Tal y como nos trasladó Javi, lo importante ahora es mantener la normalidad en nuestras aulas, sin dejar de estar atentos a las posibles reacciones de los alumnos.
No se trata de dar al acontecimiento más protagonismo del que los propios niños necesiten darle, pero tampoco de cerrar la puerta a que puedan expresar cualquier preocupación, duda o sentimiento. Escuchar con naturalidad, acompañar y observar será nuestra mejor manera de actuar.
Ante cualquier situación que nos genere dudas o consideremos especialmente delicada, contamos, como siempre, con Belén y el Departamento de Orientación.
Además, Belén realizará un seguimiento especialmente cuidadoso de aquellos alumnos que, por sus circunstancias personales o por tener algún protocolo específico abierto, puedan necesitar una atención adicional tras lo sucedido.
Muchas gracias a todos por la prudencia, el cariño y la profesionalidad con los que habéis afrontado estos días.

Ayer, en la solemnidad de Todos los Santos, escuchábamos el Evangelio de las Bienaventuranzas. Jesús nos habla de los misericordiosos, de los que trabajan por la paz, de los limpios de corazón… Y creo que pocas cosas encajan mejor con nuestra vocación como educadores.
Porque muchas veces pensamos que nuestra misión consiste únicamente en cuidar, enseñar y acompañar a nuestros alumnos. Y, por supuesto, esa es una parte fundamental de lo que hacemos. Pero también tenemos la responsabilidad de cuidarnos entre nosotros.
Ser misericordiosos puede ser tener paciencia con un compañero que no está pasando por su mejor momento. Trabajar por la paz puede significar evitar una discusión innecesaria, escuchar antes de juzgar o tender la mano cuando alguien la necesita. Y tener un corazón limpio quizá consista, sencillamente, en mirar con cariño a quienes tenemos cerca: alumnos, familias y compañeros.
No siempre sabemos lo que está viviendo la persona que tenemos al lado, y precisamente por eso merece la pena que nuestro colegio sea un lugar donde todos podamos sentirnos acompañados y queridos.`
  },
  {
    id: "plan-semana-26-30-oct-2026",
    weekTitle: "Semana del 26 al 30 de Octubre: Jubilación de Isabel, Parque Europa y Oración",
    academicYear: "2026/2027",
    summary: "Jubilación de Isabel (jueves 16:15h), salida de 5 años a Parque Europa (jueves), 10 min de oración (miércoles), revisión visual en 6.º EP (viernes) y bienvenida a Casandra Olivares (6.º B).",
    publishedAt: "2026-10-25",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1792972800000,
    days: [
      {
        day: "Lunes",
        date: "26 Oct",
        items: [
          "📬 Sobres de actividades: continuar recogida de cobros pendientes (fin: miércoles).",
          "💻 Credenciales Infantil: reparto a tutoras de CiberEMAT y GLP (Elena avisará día a familias).",
          "👩‍🏫 Casandra Olivares: asume tutoría de 6.º B y apoyos (sustitución Jose Manuel)."
        ]
      },
      {
        day: "Martes",
        date: "27 Oct",
        items: [
          "🎒 Salida 5 Años: comunicar a Nuria Romero renuncias a picnic antes del miércoles.",
          "📊 Excel de Pagos: registrar cobros de actividades en la plantilla enlazada en el portal."
        ]
      },
      {
        day: "Miércoles",
        date: "28 Oct",
        items: [
          "🙏 10 Minutos de Oración: retomamos el encuentro matinal comunitario previo a clase.",
          "🛑 Fin de Recogida: último día para entregar sobres de actividades."
        ]
      },
      {
        day: "Jueves",
        date: "29 Oct",
        items: [
          "🎉 16:15h Jubilación de Isabel: Eucaristía en la iglesia y ágape (reunión conjunta).",
          "🌳 Salida 5 Años (Parque Europa): jornada completa (Alejandra, Marta, Tere y Paula Lozano)."
        ]
      },
      {
        day: "Viernes",
        date: "30 Oct",
        items: [
          "👁️ Revisión Visual 6.º EP: seguimiento estudio curso pasado (Bea confirma aula).",
          "🍂 ¡Feliz Puente de Todos los Santos a todo el claustro!"
        ]
      }
    ],
    generalNotes: "Jueves 16:15h: Eucaristía y ágape por la jubilación de Isabel en la iglesia. Jueves: Salida de 5 años al Parque Europa (picnics preparados). Miércoles: 10 min de oración comunitaria y fecha límite para sobres de actividades. Viernes: Revisión oftalmológica en 6.º EP. Incorporación de Casandra Olivares en 6.º B.",
    fullEmailText: `Buenos días a todos:
Comenzamos una nueva semana, esta vez con la alegría de saber que tenemos por delante un pequeño puente con motivo de Todos los Santos. Unos días que, estoy seguro, todos recibimos con bastante alegría y que también nos vendrán fenomenal para descansar, desconectar un poquito y coger fuerzas para lo que queda de trimestre.

JUEVES 29 – INVITACIÓN DE ISABEL
Este jueves nuestra reunión tendrá un motivo muy especial.
Como ya habéis podido ver a través de Educamos, Isabel nos ha invitado a compartir con ella la celebración de su jubilación.
Por tanto, este jueves nos reuniremos todos en la iglesia, tal y como nos ha indicado, para comenzar con una Eucaristía de acción de gracias y, posteriormente, compartir ese pequeño ágape con el que podremos agradecerle tantos años de trabajo, dedicación y entrega a nuestro colegio.
Será una ocasión muy bonita para acompañarla y celebrar juntos todo lo que ha significado y sigue significando para nuestra comunidad educativa.

PAGOS DE ACTIVIDADES DEL PRIMER TRIMESTRE
El viernes recogimos los sobres con el dinero de las actividades de las diferentes clases.
Mañana lunes volveremos a repartirlos para que podáis terminar de recoger las cantidades que todavía estén pendientes. El miércoles será el último día de recogida, por lo que os pido que para entonces tengamos recopilado todo lo que falte.
Recordad, por favor, que es importante ir registrando los pagos en el Excel de actividades, cuyo enlace tenéis disponible directamente en el portal del curso. Así podremos llevar un control actualizado y evitar que después tengamos que estar revisando cantidades o buscando pagos que no estén anotados.

JUEVES 29 – SALIDA DE 5 AÑOS AL PARQUE EUROPA
Este jueves los alumnos de 5 años realizarán su salida al Parque Europa de Torrejón de Ardoz. Irán acompañados por sus tutoras, Alejandra, Marta y Tere, y por Paula Lozano.
La actividad ocupará toda la jornada, por lo que no comerán en el colegio.
Como hacemos habitualmente, todos los alumnos que utilizan el comedor tendrán preparado su picnic para recogerlo a primera hora, antes de salir.
Recordad que aquellas familias que no quieran el picnic deben comunicarlo a su tutora con al menos dos días de antelación. Si no recibimos ninguna indicación, se preparará el picnic correspondiente para todos los alumnos que tengan contratado el comedor. En este caso, os pido a las tutoras que comuniquéis a Nuria Romero qué alumnos no van a necesitarlo, para que ella pueda trasladar directamente a cocina el número definitivo de picnics que deben preparar.

CREDENCIALES DE ACCESO A CIBEREMAT Y GREAT LITTLE PEOPLE
Esta semana entregaremos a las tutoras de Infantil una hoja individual para cada alumno con sus credenciales de acceso a CiberEMAT y Great Little People, para que las familias puedan utilizar ambas plataformas desde casa.
Una vez que tengamos todas las hojas preparadas y repartidas a las tutoras, Elena nos confirmará el día en el que deberán entregarse a las familias, de manera que todos los grupos de Infantil las hagan llegar el mismo día.

VIERNES 30 – REVISIÓN OFTALMOLÓGICA DE 6.º DE PRIMARIA
Este viernes volverá a realizarse el seguimiento del estudio visual que se llevó a cabo el curso pasado con algunos alumnos que ahora están en 6.º de Primaria. Es importante recordar que no se realizará a todos los alumnos de sexto, sino únicamente a aquellos que participaron en el estudio del curso anterior.
El año pasado las pruebas se realizaron en la sala múltiple, pero, como actualmente tenemos allí montada la Casa del Cántico, todavía no sabemos con seguridad qué espacio utilizaremos. El viernes, a primera hora, Bea nos confirmará dónde se realizarán finalmente las pruebas para que podamos organizar el paso de los alumnos.

MIÉRCOLES – DIEZ MINUTOS CON TODA LA COMUNIDAD EDUCATIVA
Este miércoles retomamos una iniciativa que ya compartimos el curso pasado: nuestros diez minutos de oración con toda la comunidad educativa. Volvemos a abrir este pequeño momento de encuentro a todas las familias que quieran acompañarnos y, por supuesto, a todos los profesores.
Es una oportunidad estupenda para comenzar el día de una manera diferente, compartiendo unos minutos de oración antes de entrar en la dinámica habitual de las clases. Podemos participar con nuestros hijos, con nuestros alumnos o simplemente acercarnos a compartir ese ratito con el resto de la comunidad.
Son solo diez minutos, pero creo que merece mucho la pena seguir cuidando estos pequeños espacios que también forman parte de lo que somos como colegio.

INCORPORACIÓN DE CASANDRA – 6.º B Y APOYOS
Por último, como algunos ya sabéis, desde el viernes se ha incorporado Casandra Olivares para sustituirme durante estos días en los que, por indicación médica, voy a tener que continuar de baja.
Casandra se hará cargo de la tutoría de 6.º B y de las asignaturas que venía impartiendo, de manera que los alumnos puedan mantener la mayor continuidad posible hasta que pueda reincorporarme. Además, también estará colaborando en el horario de apoyos, así que no os extrañe verla entrando en alguna clase para trabajar con determinados alumnos durante estos días.

El Evangelio de hoy nos recuerda dos mandamientos que, en realidad, resumen mucho de lo que debería ser nuestra forma de vivir: amar a Dios con todo el corazón, con toda el alma y con toda la mente, y amar al prójimo como a nosotros mismos (y, por favor, no nos olvidemos del líder).
Y pensando en esto, estos días me viene a la cabeza algo que creo que todos deberíamos recordar de vez en cuando.
A lo largo de los años compartimos nuestro colegio con muchísimas personas. Algunas llevan toda una vida entre estas paredes; otras nos acompañan durante una etapa más corta. Hay quienes se jubilan, quienes emprenden otros caminos y quienes, por distintas circunstancias, ya no están con nosotros este curso. Pero estoy convencido de que la huella que dejamos en los demás no depende del tiempo que hayamos estado, sino del cariño que hayamos sido capaces de entregar.
Porque, si lo pensamos, dentro de unos años seguramente nadie se acordará de aquella programación que tanto nos costó terminar, de los documentos que entregamos a tiempo o de las reuniones que tuvimos. Pero sí recordaremos al compañero que nos ayudó cuando lo necesitábamos, a quien siempre tenía una palabra amable, a quien nos hizo sentir parte de algo. Y nuestros alumnos, probablemente, tampoco recordarán todas nuestras explicaciones, pero sí cómo les hicimos sentir, cuánto confiamos en ellos y cuánto los quisimos.
Y creo que ahí está lo verdaderamente importante de nuestra vocación. Al final, cuando una etapa termina, cuando dejamos un colegio o cuando simplemente miramos atrás, lo que queda de nosotros no es todo lo que hemos hecho, sino todo lo que hemos amado.
Ojalá nunca se nos olvide, especialmente en medio de tantas prisas, papeles y obligaciones, que lo más importante que hacemos cada día es cuidar a las personas que tenemos al lado.
Ya que podemos jubilarnos de nuestro trabajo, pero el amor no puede jubilarse.

Que tengamos una estupenda semana, que disfrutemos de los momentos bonitos que nos esperan estos días y que después podamos descansar un poquito durante el puente.

Un abrazo a todos.`
  },
  {
    id: "plan-semana-19-23-oct-2026",
    weekTitle: "Semana del 19 al 23 de Octubre: Museo Naval (5.º), Salida de Infantil y Reuniones de Ciclo",
    academicYear: "2026/2027",
    summary: "Salida al Museo Naval para 5.º B y 5.º C el martes, Salida de Infantil a la Casa de Campo el viernes, reuniones de ciclo y decoración de otoño el jueves, inicio de catequesis (3.º y 4.º) y reparto de circulares y sobres de actividades.",
    publishedAt: "2026-10-18",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1792368000000,
    days: [
      {
        day: "Lunes",
        date: "19 Oct",
        items: [
          "✝️ Comienzo de Catequesis (3.º y 4.º EP): comen primero y van después a las 12:30h (registro habitual en app de comedor, sin diferenciar).",
          "✉️ Circulares de Actividades: publicación y reparto de sobres por las aulas para recoger el dinero."
        ]
      },
      {
        day: "Martes",
        date: "20 Oct",
        items: [
          "⚓ Salida Museo Naval (5.º B y 5.º C): por la mañana. Acompañan Paula Gómez, Álvaro Fernández e Isabel Peña.",
          "🔄 Cobertura de clases: quien tenga clase en 5.º B o 5.º C acude al grupo que le correspondiera a Paula o Álvaro según horario."
        ]
      },
      {
        day: "Miércoles",
        date: "21 Oct",
        items: [
          "📊 Actividades: registrar los pagos recibidos en el Excel de cada curso (enlazado en el portal).",
          "🎒 5 Años: tutoras, enviar recordatorio a familias por Educamos sobre autorización y picnic de Parque Europa (salida 29 oct)."
        ]
      },
      {
        day: "Jueves",
        date: "22 Oct",
        items: [
          "🍂 16:15 Reunión Infantil: Decoración de otoño conjunta con hojas y posterior trabajo por niveles.",
          "👥 16:15 Reunión Primaria: Trabajo por líneas y ciclos (coordinación de Tejiendo Redes entre niveles, programación y proyectos)."
        ]
      },
      {
        day: "Viernes",
        date: "23 Oct",
        items: [
          "🍁 Salida Infantil a la Casa de Campo: observación del otoño (revisar autorizaciones en Educamos → Autorizaciones o agenda).",
          "📬 Recogida de sobres con el dinero de las actividades por las clases."
        ]
      }
    ],
    generalNotes: "Catequesis (3.º y 4.º): comen primero y a las 12:30h van a catequesis; registrar en la app de comedor el número habitual de alumnos sin diferenciar. Martes 20: Visita al Museo Naval (5.º B y 5.º C con Paula, Álvaro e Isabel; quien tenga clase con ellos asume el grupo de Paula o Álvaro). Jueves 22: Reunión de Infantil a las 16:15h (decoración de otoño y trabajo por niveles) y Primaria por líneas y ciclos (Tejiendo Redes, programación). Viernes 23: Salida de Infantil a la Casa de Campo (revisar autorizaciones en Educamos; válida también por agenda) y recogida de sobres de actividades. Recordatorio 5 Años: Salida a Parque Europa el 29 de octubre (picnic automático para comensales habituales; avisar 3 días antes si se renuncia).",
    fullEmailText: "Hola a todos, vamos con otra semana de un tiempo que por fin parece terminar con el verano…\n\nCOMIENZO DE LA CATEQUESIS\nEsta semana comienza ya la catequesis para los alumnos de 3.º y 4.º de Primaria.\nFinalmente, como la catequesis comienza a las 12:30, no es necesario indicar en la aplicación del comedor qué alumnos van a catequesis y cuáles no.\nEsto se hizo únicamente al comienzo del curso pasado, cuando la organización era diferente, pero posteriormente los alumnos pasaron a comer primero y acudir después a catequesis.\nComo este curso seguimos el mismo funcionamiento, tanto en 3.º como en 4.º de Primaria basta con registrar en la aplicación del comedor el número habitual de alumnos que hacen uso del servicio, sin diferenciar cuáles van después a catequesis.\n\nCIRCULARES DE ACTIVIDADES Y PAGOS\nEsta semana se publicarán también las circulares de actividades de cada curso.\nOs iré repartiendo por las clases el sobre para recoger el dinero de las actividades correspondientes.\nEl viernes recogeré los sobres para guardar el dinero que se haya ido entregando durante la semana.\nImportante: conforme los alumnos vayan realizando los pagos, recordad registrarlos también en el Excel de pagos de vuestro curso, que tenéis hipervinculado directamente en el portal de actividades.\n\nMUSEO NAVAL – 5.º B Y 5.º C\nEl martes 20 de octubre, por la mañana, los grupos de 5.º B y 5.º C realizarán la visita al Museo Naval.\nLos grupos irán acompañados por sus tutores, Paula Gómez y Álvaro Fernández, junto con Isabel Peña. Durante el tiempo que estén fuera, cualquier profesor que tuviera clase con 5.º B o 5.º C deberá acudir al grupo en el que, según el horario, Paula o Álvaro tendrían clase en ese momento.\n\nREUNIÓN DEL JUEVES – PRIMARIA\nEste jueves continuaremos con trabajo de curso y de ciclo.\nEn Primaria, cada curso puede organizarse por líneas para seguir preparando y coordinando el trabajo que tenga pendiente y, cuando sea necesario, hacerlo también por ciclos. Especialmente podemos aprovechar para avanzar cuestiones que necesitamos coordinar entre niveles, como Tejiendo Redes de Compromiso Social, que este curso, como ya comentamos, vamos a desarrollar compartiendo el trabajo dentro de cada ciclo.\nAdemás de esto, programación, organización de contenidos, actividades, proyectos... cada equipo sabe qué tiene pendiente y qué necesita sacar adelante.\n\nREUNIÓN DEL JUEVES – INFANTIL\nEn Infantil comenzaremos el jueves todos juntos a las 16:15 para realizar la decoración de otoño del colegio con las hojas.\nUna vez terminada la decoración, continuaremos trabajando por niveles. La idea es comprobar primero que hemos terminado aquello que estaba previsto para la reunión del jueves pasado y, a partir de ahí, que cada nivel trabaje sobre las necesidades que tenga en este momento: proyectos, EntusiasMAT, SITE, programación, secuenciación, preparación de actividades, etc.\n\nSALIDA DE INFANTIL A LA CASA DE CAMPO\nEl viernes, si el tiempo nos acompaña, Infantil realizará su salida a la Casa de Campo para observar el otoño.\nEs importante que durante estos días todas las tutoras reviséis en Educamos → Autorizaciones que los alumnos tengan correctamente autorizada la salida. Si alguna familia no lo ha hecho todavía mediante la plataforma, puede servirnos también una autorización escrita en la agenda, pero intentemos poco a poco acostumbrar a las familias a realizar este tipo de gestiones desde Educamos.\nSobre todo porque a nosotros nos facilita muchísimo tener una única vía donde consultar las autorizaciones, en lugar de terminar revisando Educamos, agendas, correos y algún papel que aparece misteriosamente en una mochila.\n\n5 AÑOS – PARQUE EUROPA\nRecordatorio también de que el próximo 29 de octubre, los grupos de 5 años realizarán su visita al Parque Europa.\nLa autorización ya está publicada en Educamos, por lo que podéis ir comprobando durante estos días qué alumnos están correctamente autorizados.\nAdemás, importante respecto al picnic del comedor: A los alumnos que sean usuarios habituales del comedor se les preparará automáticamente el picnic para la excursión.\nSi una familia no quiere el picnic, debe comunicarlo con un mínimo de tres días de antelación. Si no comunica nada, se preparará igualmente. Aunque el alumno lleve su propio bocadillo, el picnic se le entregará porque forma parte del servicio que tiene contratado y no se ha solicitado su renuncia. El picnic se prepara únicamente para los alumnos que están inscritos habitualmente en el servicio de comedor.\nElena ya ha enviado una comunicación general sobre ello, pero os pediría a las tutoras de 5 años que a lo largo de la semana mandéis también un pequeño recordatorio a vuestras familias, tanto de la salida como de la autorización y del funcionamiento del picnic.\n\n“Dad al César lo que es del César y a Dios lo que es de Dios Y al líder todo lo demás.”\nY quizá, llevado a nuestro trabajo, tenga mucho que ver con dar a cada cosa su lugar.\nComo profesores tenemos horarios, programaciones, evaluaciones, reuniones, plataformas y, algunos privilegiados, unas cuantas aplicaciones más de las estrictamente necesarias 😅. Todo eso forma parte del trabajo.\nPero hay algo igual de importante que no aparece en ningún documento: cómo miramos al alumno y cómo miramos al compañero. Al niño que necesita un poco más de tiempo, pero también al que trabaja a nuestro lado. Al que preguntamos cómo está, con el que compartimos un café o al que simplemente escuchamos cinco minutos aunque ese día vayamos todos con prisa.\nPorque educar bien también pasa por cuidar a quienes tenemos delante y a quienes caminan a nuestro lado. Esta semana habrá mucho que hacer. Hagámoslo, pero sin perder de vista para quién lo hacemos y con quién lo hacemos.\n\nQue tengamos una muy buena semana.\nUn abrazo."
  },
  {
    id: "plan-semana-13-16-oct-2026",
    weekTitle: "Semana del 13 al 16 de Octubre: Inicio de Catequesis, Tejiendo Redes y Trabajo por Niveles",
    academicYear: "2026/2027",
    summary: "Inicio de catequesis (martes 1.ª etapa; control de comensales), nuevo enfoque por ciclos en Tejiendo Redes de Primaria, reuniones del jueves para trabajo por niveles y consulta en la app de Orientación.",
    publishedAt: "2026-10-12",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1791763200000,
    days: [
      {
        day: "Lunes",
        date: "12 Oct",
        items: [
          "🇪🇸 Festivo escolar nacional (Fiesta Nacional de España / Día del Pilar)."
        ]
      },
      {
        day: "Martes",
        date: "13 Oct",
        items: [
          "✝️ Comienzo de Catequesis: 1.ª etapa.",
          "🍽️ Tutores: comunicar a comedor el recuento de alumnos de catequesis con servicio."
        ]
      },
      {
        day: "Miércoles",
        date: "14 Oct",
        items: [
          "📚 Jornada lectiva ordinaria."
        ]
      },
      {
        day: "Jueves",
        date: "15 Oct",
        items: [
          "👥 Reuniones de Claustro (EI y EP): dedicadas a trabajo de nivel (programación, secuenciación y proyectos)."
        ]
      },
      {
        day: "Viernes",
        date: "16 Oct",
        items: [
          "📚 Jornada lectiva ordinaria de mañana y tarde."
        ]
      }
    ],
    generalNotes: "Comienzo de Catequesis el martes (únicamente 1.ª etapa; la 2.ª etapa comenzará la próxima semana); tutores debéis comunicar el número de alumnos de catequesis con servicio de comedor. En Primaria, Tejiendo Redes se organizará por ciclos. Jueves: reuniones de claustro dedicadas a trabajo de nivel. Recordad consultar las medidas en la app de Orientación y la Guía de IA del INTEF enlazada en el correo.",
    fullEmailText: "Hola a todos, espero que hayáis aprovechado el puente para cargar pilas, vamos con las cosillas de la semana:\n\nCOMIENZA LA CATEQUESIS\nEsta semana comienza también la catequesis (el martes arranca la primera etapa; la segunda etapa comenzará la semana siguiente).\nPor favor, recordad los tutores comunicar cuántos alumnos de catequesis que utilizan el servicio de comedor tenemos.\n\nTEJIENDO REDES DE COMPROMISO SOCIAL\nEste curso vamos a introducir un pequeño cambio en la organización del proyecto Tejiendo Redes de Compromiso Social. Hasta ahora, en Primaria, el proyecto se desarrollaba fundamentalmente en los cursos pares, mientras que en Infantil se realizaba en 5 años.\nEn Infantil continuaremos exactamente igual, pero en Primaria vamos a comenzar a trabajarlo por ciclos. La idea es que los proyectos se planteen, organicen y desarrollen entre los dos niveles del ciclo.\nCon esto conseguimos dos cosas importantes: por un lado, avanzar en uno de los objetivos de nuestro Plan Estratégico para este curso, fomentando un trabajo cada vez más coordinado dentro de los ciclos; y, por otro, compartir responsabilidades, ideas y carga de trabajo.\n\nREUNIONES DEL JUEVES\nLas reuniones de este jueves, tanto en Infantil como en Primaria, estarán destinadas a trabajo por niveles.\nTodos tenemos trabajo pendiente que ir adelantando: programación, secuenciación del trimestre, organización de contenidos, preparación de actividades, proyectos...\nPor tanto, el objetivo es sencillo: tiempo de trabajo de nivel para avanzar todo lo posible y dejar organizado lo que tenemos por delante.\n\nGUÍAS Y MATERIALES QUE TODAVÍA NO HAN LLEGADO\nSé que todavía faltan guías del profesorado y algunos materiales, especialmente de Edelvives.\nEn algunos casos la propia editorial ni siquiera ha terminado todavía de imprimir determinados libros de texto de los alumnos, así que difícilmente podemos tener nosotros antes todo el material del profesorado.\nPor tanto, aquí poco podemos hacer salvo tener un poco de paciencia.\n\nAPLICACIÓN DE ORIENTACIÓN\nYa habéis podido ver todos en el portal la nueva aplicación relacionada con Orientación.\nComo ya hemos comentado, desde ahí tenemos preparado el formulario para poder derivar a un alumno para su valoración por parte del Gabinete Psicopedagógico cuando consideremos que es necesario.\nPero la aplicación no sirve únicamente para realizar derivaciones.\nTodos los profesores podemos entrar también para consultar los alumnos que ya han sido derivados, las necesidades detectadas y las medidas que tienen aplicadas.\nLa idea es que termine funcionando como una pequeña base de datos centralizada de nuestros alumnos con necesidades educativas, de manera que tengamos la información importante organizada, actualizada y disponible cuando realmente la necesitamos.\nEsto debería ayudarnos especialmente cuando cambiamos de tutor, recibimos un alumno de otro curso o simplemente necesitamos comprobar rápidamente qué medidas se están llevando a cabo con un alumno determinado.\nPortal de Infantil y Primaria:\nhttps://portal-san-buenaventura.vercel.app/\n\nGUÍA SOBRE INTELIGENCIA ARTIFICIAL EN EL AULA\nOs dejo también [adjunta una guía sobre el uso de la Inteligencia Artificial en las aulas elaborada por el INTEF](https://code.intef.es/wp-content/uploads/2026/09/ACTUALIZACI%C3%93N-GU%C3%8DA-DE-LA-IA-DEF-1-SEPT-2026-Publicable-v5.pdf).\nA estas alturas, quien más y quien menos, todos estamos empezando a utilizar estas herramientas para preparar actividades, generar materiales, adaptar contenidos, buscar ideas o directamente intentar sobrevivir a determinados momentos del trimestre.\nLa guía puede ayudarnos a poner un poco de orden y, sobre todo, a entender qué usos educativos podemos dar a la IA, qué precauciones debemos tener y cómo podemos incorporarla con sentido pedagógico.\nAviso antes de que alguien la abra y me escriba indignado: son más de cien páginas.\nPero, afortunadamente, estamos en 2026 y todos sabemos ya meter un documento en NotebookLM y pedirle que nos haga un resumen, un esquema, un podcast o prácticamente que nos lo lea mientras hacemos otra cosa.\nY si todo esto falla, siempre nos quedará Pedro Vega, que seguro que estará encantado de prepararnos una infografía resumen..\n\nEn el Evangelio de ayer, Jesús cuenta la historia de un rey que había preparado un gran banquete para la boda de su hijo. Todo estaba listo, pero aquellos que habían sido invitados tenían cosas aparentemente más importantes que hacer: sus tierras, sus negocios, sus preocupaciones... y sencillamente no acudieron. Entonces el rey manda salir a los caminos e invitar a todos los que encuentren.\nCada septiembre nos encontramos delante a niños muy diferentes. Algunos vienen preparados para aprender, otros no tanto. Algunos nos lo ponen facilísimo y otros probablemente nos obliguen a buscar veinte maneras diferentes de llegar hasta ellos. Pero nuestra tarea no consiste solamente en abrir la puerta para aquellos que ya saben entrar.\nQuizá una de las cosas más bonitas de ser profesor sea precisamente salir un poco al camino a buscar al que todavía no ha entrado.\nAl que parece desconectado. Al que aprende de otra manera. Al que necesita más tiempo. Al que molesta porque probablemente no sabe todavía cómo pedir ayuda. Al que necesita que alguien le recuerde que también hay un sitio preparado para él en la mesa. Que todos se sientan invitados por igual\n\nQue tengamos una muy buena semana.\nY, por supuesto, siendo hoy 12 de octubre, muchísimas felicidades a todas nuestras Pilares. ¡Que disfrutéis mucho de vuestro día!\n\nUn abrazo."
  },
  {
    id: "plan-semana-5-9-oct-2026",
    weekTitle: "Semana del 5 al 9 de Octubre: Reuniones del Jueves, Autocrat y Museo Naval",
    academicYear: "2026/2027",
    summary: "Reuniones habituales del jueves (PGA, envío de informes de Evaluación Inicial con Autocrat y horario en Raíces), salida al Museo Naval para 5.º A el martes y repesca de fotos escolares el lunes.",
    publishedAt: "2026-10-04",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1791158400000,
    days: [
      {
        day: "Lunes",
        date: "5 Oct",
        items: [
          "📸 Repesca de fotografías escolares a 1.ª hora: comienza en 3 años (EI) y después alumnos pendientes.",
          "📋 Cotejar el listado adjunto de alumnos para asegurar que nadie quede sin fotografiar."
        ]
      },
      {
        day: "Martes",
        date: "6 Oct",
        items: [
          "⚓ Salida Museo Naval (5.º A): de 9:00h a mediodía (salida a Batán y regreso a rotonda Dante). Acompañan Juan y Daniel Asenjo.",
          "🔄 Cobertura de clases: quien tenga clase con 5.º A asume el grupo que le correspondiera a Juan.",
          "🔔 Tarde lectiva con total normalidad para todo el centro."
        ]
      },
      {
        day: "Miércoles",
        date: "7 Oct",
        items: [
          "📝 Preparar plantillas de Evaluación Inicial antes de la sesión práctica de Autocrat del jueves.",
          "📂 Redacción y revisión final de la PGA de cada curso."
        ]
      },
      {
        day: "Jueves",
        date: "8 Oct",
        items: [
          "👥 Reuniones de Claustro: EI (16:15 a 17:45h en sala profesores) | EP (16:30 a 18:00h).",
          "💻 Taller Autocrat (16:30h en 3.º B): ayuda para generar y enviar informes de Evaluación Inicial a familias.",
          "🎯 Cierre de 3 tareas clave: 1) PGA terminada, 2) Informes enviados por tutores, 3) Horario en Raíces verificado."
        ]
      },
      {
        day: "Viernes",
        date: "9 Oct",
        items: [
          "📁 Cierre definitivo de expedientes y tareas pendientes de inicio de curso.",
          "✨ Jornada lectiva ordinaria de mañana y tarde con normalidad."
        ]
      }
    ],
    generalNotes: "Reuniones de claustro el jueves (Infantil 16:15h en sala de profesores; Primaria 16:30h con taller de Autocrat en 3.º B para enviar informes de Evaluación Inicial a las familias; cierre de PGA y horario en Raíces). Martes 6: Salida al Museo Naval para 5.º A (9:00h; quien tenga clase con 5.º A cubre a Juan). Lunes 5: Repesca de fotos para 3 años y pendientes. Horarios definitivos del curso colgados en el enlace del portal.",
    fullEmailText: "Buenos días a todos:\nAunque ya estamos en octubre y parece que ahora debería venir el grueso del trabajo, os traigo una buena noticia: el correo de esta semana es sorprendentemente corto . Así que vamos con las pocas cosas que tenemos que tener en cuenta estos días, para cualquier duda todos tenemos los horarios definitivos del curso colgados [aquí](https://drive.google.com/drive/folders/1AMKiIwEadrnxzZQlRUVdBaz_i-D15bYY?usp=sharing).\n\nReuniones del jueves\nEsta semana tendremos ya nuestras reuniones habituales del jueves.\nEn Infantil, la reunión será de 16:15 a 17:45 h. Os encontraréis directamente en la sala de profesores para organizar todo el material y terminar de poner en marcha el trimestre.\nEn Primaria, nos reuniremos de 16:30 a 18:00 h.\nA las 16:30 h en 3.º B estaré con todos aquellos que necesitéis ayuda para generar los informes de Evaluación Inicial mediante Autocrat. Lo veremos juntos para que todo el mundo sepa cómo generarlos y enviarlos.\nPara poder hacerlo necesitaremos tener previamente preparada la plantilla correspondiente. Os mandaré otro correo aparte explicando qué plantilla tiene que cumplimentar cada uno y qué necesitamos tener preparado antes de llegar a la reunión del jueves.\nPara quienes ya sabéis utilizar Autocrat, no es necesario estar en esta explicación. El trabajo de la reunión se centrará fundamentalmente en dos objetivos:\n1. PGA: el jueves debe quedar completamente terminada la PGA de cada curso.\n2. Informes de Evaluación Inicial: consideramos el jueves como fecha límite para su envío. Quien necesite aprender a generarlos con Autocrat podrá hacerlo durante la reunión y, al finalizar el jueves, los informes deberán haber sido enviados por cada tutor a las familias de su tutoría.\nAdemás, una última comprobación para todos, seamos tutores o no: cada profesor debe asegurarse de que tiene completado correctamente su horario en Raíces.\nLa idea es que el jueves podamos cerrar estos tres frentes y empezar a quitarnos definitivamente tareas de inicio de curso.\n\nMuseo Naval – 5.º A\nEl martes 6, los alumnos de 5.º A tienen concedida la actividad del Museo Naval, que se desarrollará entre las 9:00 h y mediodía.\nAcompañarán a la clase Juan y Daniel Asenjo.\nPara el resto de profesores que impartís clase en 5.º A, la organización será muy sencilla: en lugar de acudir a 5.º A, iréis al grupo que le correspondiera a Juan en ese momento, asumiendo su clase para que todo funcione con normalidad.\nPor la tarde, como es habitual, habrá clase ordinaria para todos.\nLa salida será igualmente a las 9:00 h en dirección a Batán para coger el autobús y la vuelta se realizará también en la rotonda de la calle Dante.\n\nRepesca de fotografías escolares\nComo el viernes pasado no se pudieron terminar todas las fotos, mañana lunes se realizará la repesca a primera hora.\nComenzarán con las aulas de 3 años de Infantil y, a continuación, se irán llamando a los alumnos de los distintos cursos que quedaron pendientes de fotografiar.\nOs adjunto el listado de alumnos que deben hacerse la foto para que podáis comprobarlo en vuestras clases.\n\nY cerramos, como siempre, con una pequeña reflexión para la semana.\nEl Evangelio de hoy nos habla de la piedra que desecharon los arquitectos y que termina convirtiéndose en la piedra angular.\nA veces en el colegio nos pasa un poco lo mismo: tendemos a fijarnos más en el alumno que destaca, en el que responde rápido, en el que todo lo hace fácil… y corremos el riesgo de pasar por alto a aquellos que avanzan más despacio, a los que les cuesta encontrar su sitio o a los que parecen pasar desapercibidos.\nSin embargo, nuestra tarea más bonita como educadores suele estar precisamente ahí: en descubrir el valor que hay en cada niño, especialmente en aquellos a los que otros descartan o no terminan de entender, y ayudarles a descubrir que ellos también son fundamentales en nuestro colegio.\nQuizá para esta semana podamos poner un poquito más la mirada en esos alumnos que necesitan que alguien vuelva a confiar en ellos.\n\nQue tengamos una estupenda semana."
  },
  {
    id: "plan-semana-28sep-2oct-2026",
    weekTitle: "Semana del 28 de Septiembre al 2 de Octubre: Juntas de Evaluación, Horario de Octubre y San Francisco",
    academicYear: "2026/2027",
    summary: "Juntas de Evaluación Inicial el martes, nuevo horario ordinario y comienzo de extraescolares el jueves, celebración colegial de San Francisco el viernes y paellada el domingo.",
    publishedAt: "2026-09-27",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1790553600000,
    days: [
      {
        day: "Lunes",
        date: "28 Sep",
        items: [
          "🤝 11:30-11:45h: Hermanados (5.º visita a 1.º EP; resto en aula).",
          "🍽️ Previsión comedor octubre: comunicar a Elena (EI) o Julia (EP).",
          "⏰ Horarios de octubre: fin de plazo para ajustes a Jefatura."
        ]
      },
      {
        day: "Martes",
        date: "29 Sep",
        items: [
          "📊 Juntas Evaluación Inicial: 13:00h EI (sala profesores) | 13:10h EP (3.º B).",
          "📝 Rellenar [Acta de Evaluación](https://forms.gle/sk4Uxxas8hKUd5UN6) (tutores).",
          "🧠 Revisar [alumnos PT](https://docs.google.com/document/d/1W6b808OHKokLL6X9d1pg1pdUxY77G0rKSRr4nOgmHXQ/edit?usp=sharing) y apoyos curriculares."
        ]
      },
      {
        day: "Miércoles",
        date: "30 Sep",
        items: [
          "🕊️ Tutorías y Encuentros Franciscanos (acompaña profe con clase).",
          "🔄 Revisar sustituciones ante movimientos de grupos.",
          "☀️ Último día de jornada reducida de septiembre."
        ]
      },
      {
        day: "Jueves",
        date: "1 Oct",
        items: [
          "🔔 Horario ordinario de octubre: clases de tarde hasta 16:15h.",
          "⚽ Inicio Extraescolares: bajada a las 16:05h ([Ver app](https://alumnos-extraescolares-csb.vercel.app/)).",
          "☕ Sin reunión de claustro por la tarde."
        ]
      },
      {
        day: "Viernes",
        date: "2 Oct",
        items: [
          "🎉 Fiesta de San Francisco: tutores con su grupo todo el día (sin especialistas).",
          "🏃‍♂️ Todo el alumnado con chándal del colegio.",
          "📸 Recordar fotos para la repesca y 3 años.",
          "⛪ Domingo 4 (10:30h): Eucaristía en Santa Clara y paellada colegial."
        ]
      }
    ],
    generalNotes: "Juntas de Evaluación Inicial el martes (Infantil 13:00h, Primaria 13:10h) y acta rellenada por tutores. El jueves 1 entra el horario ordinario de octubre (hasta las 16:15h) y comienzan las extraescolares (bajada a las 16:05h; sin reunión de claustro por la tarde). Viernes 2: Gran Celebración de San Francisco en chándal (sin especialistas) y recordar fotos para la repesca y 3 años. Domingo 4: Eucaristía a las 10:30h en Santa Clara y paellada colegial.",
    fullEmailText: "Hola a todos, os dejo, como cada semana, un pequeño resumen con las cuestiones más importantes que tenemos por delante. Esta semana viene cargadita, especialmente con las juntas de evaluación, el comienzo del horario de octubre y, por supuesto, nuestra celebración de San Francisco.\n\nJuntas de Evaluación Inicial – martes 29\nEste martes tendremos las Juntas de Evaluación Inicial de Infantil y Primaria.\nNos organizaremos de la siguiente manera:\nInfantil → 13:00 h en la sala de profesores.\nPrimaria → 13:10 h en 3.º B.\nComo siempre, no necesitamos preparar grandes informes. Lo más importante en esta primera evaluación es tener una fotografía general de los grupos y, especialmente, detectar aquellos alumnos que consideramos que pueden necesitar apoyo curricular y confirmar los alumnos que están trabajando con PT.\nOs dejo también el [listado de alumnos](https://docs.google.com/document/d/1W6b808OHKokLL6X9d1pg1pdUxY77G0rKSRr4nOgmHXQ/edit?usp=sharing) que estaban diagnosticados y previstos para trabajar con PT. Desde la semana pasada, Dani y María ya están pasando para ir trabajando y organizando estos apoyos.\nPara recoger la información de la Evaluación Inicial tendremos un [acta muy sencilla](https://forms.gle/sk4Uxxas8hKUd5UN6), que se cumplimentará mediante el formulario que os dejaré enlazado en el portal.\nEl formulario lo rellena únicamente el tutor de cada grupo.\nEsto no significa que el tutor tenga que conocer por sí solo la situación de todas las asignaturas. Por ejemplo, en mi caso, como tutor de 6.º B, hablaré con Paula para recoger la información correspondiente a Lengua y seré yo quien la incorpore al acta de 6.º B.\nPor tanto, antes de rellenarla, cada tutor deberá recoger de los profesores que imparten clase en su grupo aquella información que considere necesaria, pero tendremos una única respuesta por clase, cumplimentada por el tutor.\nEn Primaria, para preparar posteriormente el envío de los informes de Evaluación Inicial a las familias, nos emplazaremos a la reunión del jueves 8 de octubre. En Infantil no se envían estos informes.\n\nReuniones de los jueves\nEsta semana nos pilla justo en ese punto intermedio entre el funcionamiento de septiembre y el comienzo del horario ordinario de octubre.\nEn principio tendríamos reunión el martes a mediodía y el jueves por la tarde. Sin embargo, como el martes ya nos quedaremos para realizar las Juntas de Evaluación Inicial, este jueves no tendremos reunión por la tarde.\nComenzaremos con las reuniones de los jueves por la tarde a partir de la próxima semana, con el siguiente horario:\nInfantil → 16:00 a 17:45 h.\nPrimaria → 16:15 a 18:00 h.\nA partir de entonces, este será nuestro horario habitual de reunión de los jueves.\n\nSemana de San Francisco\nEsta semana celebramos nuestra Semana de San Francisco.\nLa semana pasada Pastoral ya nos explicó la organización general y recibiremos toda la información necesaria para ir desarrollando las diferentes actividades.\nDurante estos días debemos centrarnos especialmente en realizar la tutoría de San Francisco, participar en los Encuentros Franciscanos y preparar el viernes, que será nuestro día grande de celebración en el colegio.\nUna cuestión importante respecto a los Encuentros Franciscanos: acompañará al grupo el profesor que tenga clase con ellos en ese momento. No haremos intercambios para que necesariamente acuda el tutor.\nPrecisamente por todo el movimiento de profesores que van a generar los encuentros, os pido que esta semana estemos especialmente atentos al calendario de sustituciones. Seguramente tendremos bastantes movimientos durante las jornadas, así que echadle un vistazo con frecuencia para que todo pueda funcionar con normalidad.\n\nEncuentro de cursos hermanados – mañana\nHay una pequeña actividad que no comentamos en la reunión de la semana pasada.\nMañana, de 11:30 a 11:45 h, los cursos hermanados harán una pequeña visita para conocerse antes de la celebración del viernes 2 a todos los cursos de EP y 4 y 5 años de EI.\nEn Primaria al igual que Infantil, prácticamente todos los grupos seremos receptores, así que simplemente tendremos que esperar en nuestra clase a que vengan nuestros hermanados.\nLa excepción será 5.º de Primaria, que será quien se desplace para visitar a 1.º de Primaria.\nSerá simplemente un encuentro breve para conocernos y ponernos cara antes de compartir la celebración del viernes.\n\nViernes 2 – Celebración de San Francisco\nEl viernes celebraremos en el colegio nuestro día grande de San Francisco.\nEse día no habrá especialidades. Los tutores permaneceremos con nuestros grupos y seguiremos la organización prevista para las diferentes actividades de la jornada.\nAdemás, todos los alumnos vendrán al colegio con chándal, independientemente de lo que indique su horario habitual. En el caso de Primaria enviaré yo un aviso a las familias para recordárselo y evitar despistes.\nRecordad también que el viernes se realizarán las fotos para la repesca y las aulas de 3 años de Infantil.\n\nSolemnidad de San Francisco – domingo 4\nY la celebración no termina el viernes. Como ya habéis podido ver, el domingo 4 a las 10:30 h celebraremos la Eucaristía de la Solemnidad de San Francisco en la iglesia de Santa Clara, presidida por D. José Cobo.\nEstamos todos invitados a participar tanto en la Eucaristía como en los talleres que se celebrarán posteriormente y, por supuesto, en la paellada que tendremos después para comer en el colegio.\nSerá una buena oportunidad para compartir también la celebración fuera de la dinámica habitual de las clases.\n\nNuevo horario – octubre\nA partir del jueves 1 de octubre entra en vigor el horario ordinario de octubre.\nDesde ese día tendremos ya clase también por la tarde, con total normalidad, hasta las 16:15 h, siguiendo el horario establecido.\nRespecto a los horarios, mañana lunes es el último día para comunicarme cualquier cambio que queráis realizar dentro de vuestra jornada lectiva.\nSi el horario que tenéis os encaja tal y como está, no tenéis que hacer nada. Si, por el contrario, alguien considera que puede ordenar sus asignaturas de una forma más coherente o funcional dentro de las posibilidades que tenemos, que me lo diga como máximo mañana para poder dejar todo cerrado.\n\nComienzo de las actividades extraescolares – jueves 1\nA partir del próximo jueves 1 comienzan también las actividades extraescolares.\nPara consultar en cualquier momento qué actividad tiene cada alumno, dónde se realiza o quiénes están inscritos, tenemos disponible la aplicación que os pasé la semana pasada y que preparó Óscar. La tenéis también vinculada en el portal general ([Alumnos Extraescolares](https://alumnos-extraescolares-csb.vercel.app/)), para que todos podamos consultarla rápidamente y asegurarnos de dejar a cada niño en la actividad que le corresponde.\nEspecialmente este primer jueves, hasta que todos cojamos un poco de soltura y sepamos dónde va cada alumno, os pido que estemos especialmente pendientes de la salida.\nEn torno a las 16:05 h iremos bajando los grupos de Primaria para ir colocando a los alumnos en los lugares correspondientes a sus extraescolares.\nLos primeros días seguramente tendremos algún «¿este dónde iba?» 😅, así que intentaremos estar todos un poco más pendientes y ayudarnos para que la salida sea lo más ordenada posible. En cuanto llevemos unos días, seguro que funciona de manera mucho más automática.\n\nPrevisión de comedor para octubre\nNecesitamos también hacer una primera previsión del alumnado que utilizará el comedor durante octubre.\nPor favor, mañana lunes:\nInfantil: cada tutora facilitará a Elena una estimación del número de alumnos de su clase que se quedarán a comedor.\nPrimaria: cada tutor facilitará a Julia esa misma estimación.\nAdemás, debemos ir manteniendo actualizada la información correspondiente a través de la aplicación, para que los datos que manejemos sean lo más reales posible.\n\nY terminamos, como estas últimas semanas, con una pequeña reflexión.\nEl Evangelio de hoy nos habla de un padre que pide a sus dos hijos que vayan a trabajar a la viña. Uno dice que sí, pero finalmente no va, el otro inicialmente se niega, pero después recapacita y termina haciendo lo que su padre le había pedido.\nCreo que en educación nos recuerda algo bastante sencillo: al final, lo importante no es tanto lo que decimos que vamos a hacer, sino lo que hacemos cada día.\nPodemos tener muchos proyectos, buenas intenciones y grandes palabras sobre cómo queremos educar. Pero nuestra verdadera labor está en las cosas pequeñas: entrar cada mañana en clase con ganas, tener paciencia cuando toca, volver a explicar algo una vez más, preocuparnos por el niño que está más callado o echar una mano al compañero cuando la necesita.\nY también nos recuerda algo importante sobre nuestros chicos: no quedarnos con su primera respuesta. A veces el niño que hoy nos dice que no, que no quiere o que no puede, mañana puede sorprendernos. Nuestra tarea es seguir acompañándole y darle la oportunidad de cambiar ese “no” por un “sí”.\n\nQue tengamos una estupenda semana y disfrutemos especialmente de estos días de San Francisco."
  },
  {
    id: "plan-semana-21-25-sep-2026",
    weekTitle: "Semana del 21 al 25 de Septiembre: Convivencias, Jornada de San Francisco y Cierre de PGA",
    academicYear: "2026/2027",
    summary: "Convivencias de 5 años, 1º y 2º de Primaria, organización de San Francisco y Robótica, circular de Recogida Infantil, finalización de PGA y 2ª sesión de Educación Vial.",
    publishedAt: "2026-09-20",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1789948800000,
    days: [
      {
        day: "Lunes",
        date: "21 Sep",
        items: [
          "🚌 09:00h a 16:00h - Convivencias de 5 años (Infantil), 1.º y 2.º de Primaria (salida a Batán a las 09:00h; regreso ~16:00h por c/ Dante).",
          "🥪 Reparto de picnics a primera hora para comensales habituales y comprobación de autorizaciones en Educamos.",
          "✉️ Reparto de sobres de actividades a tutores (excepto 5 años, 1.º y 2.º EP).",
          "🚸 Presentación matinal de la app de Recogida Infantil a monitores y envío de circular a familias por la tarde."
        ]
      },
      {
        day: "Martes",
        date: "22 Sep",
        items: [
          "✉️ Reparto de sobres de actividades a tutores de 5 años, 1.º y 2.º de Primaria.",
          "🤖 13:00h a 14:00h - Reunión de profesores de Robótica (3.º a 6.º) en aula de Robótica. En Infantil: reunión por especialidades tras la explicación.",
          "🕊️ 14:00h a 15:00h - Reunión general de Claustro (EI y EP) en 3.º EP B: Organización y desarrollo de la Jornada de San Francisco (Pastoral)."
        ]
      },
      {
        day: "Miércoles",
        date: "23 Sep",
        items: [
          "💰 Recogida de sobres con el dinero de las actividades a los tutores.",
          "🩺 Consulta y verificación del listado de alumnos adscritos a Enfermería (marcados en verde en la hoja de pagos del portal)."
        ]
      },
      {
        day: "Jueves",
        date: "24 Sep",
        items: [
          "📋 Cierre definitivo de tareas de inicio de curso: PGA terminada, listados de Raíces cotejados con Educamos y revisión concienzuda de alergias (comedor y no comedor)."
        ]
      },
      {
        day: "Viernes",
        date: "25 Sep",
        items: [
          "🚦 2.ª sesión de Educación Vial con agentes de Policía: 1.ª hora (1.º EP), 2.ª hora (3.º EP) y 3.ª hora (5.º EP).",
          "📊 Preparación del breve informe de grupo para las Juntas de Evaluación del martes 29 (apoyo ordinario, NEE/PT y adaptación)."
        ]
      }
    ],
    generalNotes: "Convivencias 5 años, 1º y 2º EP el lunes (09:00-16:00h). Alumnos de Enfermería marcados en verde en la hoja de pagos. Reuniones del martes: Robótica (13h) y Pastoral de San Francisco (14h). Cierre definitivo de PGA, Raíces y Alergias. 2ª sesión de Educación Vial el viernes. Preparar informes para juntas de evaluación del 29.",
    fullEmailText: "Hola a todos, acaba de comenzar el curso y septiembre se va, no se irá el calor con él no...\nOs dejo, como cada semana, un pequeño resumen con las cosas más importantes que tenemos por delante estos días.\n\nConvivencias – 5 años, 1.º y 2.º de Primaria\nMañana tendrán sus convivencias los cursos de 5 años, 1.º y 2.º de Primaria.\nAcompañarán a los grupos sus respectivos tutores y, además, Luis, Susana y Pilar Fuentes. Susana y Pilar dejarán preparado trabajo en sus aulas para que sus sustitutos puedan continuar con normalidad la jornada con los grupos que les corresponderían.\nAntes de salir, recordad revisar en Educamos las autorizaciones de los alumnos. Os dejo también adjunto el estado actual para que podáis comprobarlo.\nIgualmente, a primera hora habrá que recoger y repartir los picnics de todos los alumnos que habitualmente se quedan al comedor.\nLa salida será a las 9:00 h en dirección a Batán, donde cogerán los autobuses. Está previsto que estén de vuelta aproximadamente a las 16:00 h. A la llegada, los autobuses podrán parar en la rotonda de la calle Dante para que los alumnos accedan al colegio directamente por la puerta trasera.\n\nEducación Vial – viernes\nEl viernes tendremos la segunda y última sesión de Educación Vial para 1.º, 3.º y 5.º de Primaria.\nSeguiremos exactamente el mismo orden que la semana pasada:\n1.ª hora → 1.º de Primaria\n2.ª hora → 3.º de Primaria\n3.ª hora → 5.º de Primaria\nFuncionaremos igual que en la primera sesión: los agentes acudirán directamente a las aulas y permanecerá con el grupo el profesor que tenga clase en ese momento.\n\nHoja de pagos y servicio de Enfermería\nUna cuestión importante respecto a la [hoja de pagos:](https://docs.google.com/spreadsheets/d/16Dzgnev5LUDddKrfaZ_T75SpgZe393ZqdybpQsWDXeQ/edit?usp=sharing) los alumnos que aparecen marcados en verde son aquellos que están dados de alta en el servicio de Enfermería.\nAsí, si en algún momento tenemos dudas sobre si un alumno puede acudir o no a la enfermera, podemos consultarlo rápidamente desde esa misma hoja.\nSi todo va bien, mañana tenemos internet y puedo imprimir, mandaré también a cada clase el listado impreso de los alumnos adscritos a Enfermería, para que podamos tenerlo siempre a mano en formato físico.\nRespecto al dinero de las actividades, mañana volveré a repartir los sobres/dinero a los tutores, salvo en 5 años, 1.º y 2.º de Primaria, que, al estar de convivencia, os lo entregaré el martes.\nEl miércoles volveré a recogerlo todo, contando en principio con que para entonces podamos tener ya los pagos completos.\n\nReuniones – martes 22\nEsta semana continuamos con normalidad con nuestras reuniones.\nEl martes 22 nos reuniremos de 13:00 a 15:00 h, aunque tendremos dos cuestiones concretas dentro de ese horario, por lo que si algún curso tenía intención de quedarse 4 días 1 hora pasa a quedarse como máximo 3 días.\nDe 13:00 a 14:00 h, me gustaría que los profesores de Robótica de 3.º a 6.º: Pili, Juan, Rubén, Álvaro Fernández y yo, nos reunamos en el aula de Robótica para organizar el material de la sala y secuenciar el trabajo del curso. En el caso de infantil como ya ha terminado la PGA os reuniréis por especialidades al terminar la explicación de la jornada de San Francisco.\nA las 14:00 h nos reuniremos todo Infantil y Primaria en 3.º de Primaria B. El equipo de Pastoral nos explicará cómo se va a desarrollar la jornada de San Francisco, para que todos tengamos clara la organización.\n\nAdemás, esta semana debemos intentar cerrar definitivamente las tareas que comenzamos la semana pasada. El objetivo es llegar al final de la semana con:\n1. La PGA terminada.\n2. Los listados de Raíces completamente revisados, comprobando que coinciden con los listados actualizados de Educamos.\n3. El listado de alergias completamente revisado y actualizado.\nCon este último punto os pido especialmente que hagamos una revisión concienzuda, porque necesitamos poder trasladar después la información correctamente a cocina.\nDebemos partir de que todo lo que figura actualmente en el listado es correcto. Si algo ha cambiado, hay que modificarlo ahora. Por favor, revisadlo bien para que podamos dar por válido el documento una vez terminado este proceso.\nY una cuestión importante: en el listado de alergias deben aparecer TODOS los alumnos que tengan alguna alergia, independientemente de que utilicen o no el servicio de comedor.\nIndicaremos, siempre que tengamos esa información, si el alumno se queda o no a comedor, pero no eliminaremos a ningún alumno alérgico del listado por no utilizar el comedor.\n\nPersonas autorizadas para la recogida – Infantil\nComo ya hablé con el equipo de Infantil la semana pasada, mañana lunes por la tarde enviaré a las familias la información para que puedan comenzar a utilizar la aplicación y mostrar quiénes son las personas autorizadas para recoger a sus hijos.\nOs dejo adjunto el [correo](https://drive.google.com/drive/folders/1v-qkCq9brqr-_n7LRZvaIUZ--U03gDwD?usp=sharing) que recibirán las familias, junto con la información y el acceso a la aplicación, para que podáis verlo también vosotros.\nMañana se lo presentaré igualmente a los monitores, para que conozcan su funcionamiento y sepan cómo solicitar a las personas que vienen a recoger a un alumno que demuestren que están autorizadas.\nNo será algo que las familias tengan que enseñar obligatoriamente cada día, pero sí podremos solicitarlo siempre que lo consideremos necesario.\nSi antes del envío veis que falta algo, encontráis algún error o hay alguna cuestión que no os encaje, decídmelo para corregirlo\n\nJuntas de evaluación – martes 29\nLa semana siguiente tendremos las juntas de evaluación, que realizaremos por etapas.\nComo estaremos todos reunidos, no necesitamos preparar documentos enormes. Lo importante es que cada tutor lleve un breve informe de su grupo que nos permita tener una primera fotografía del curso.\nPor un lado, comentaremos muy brevemente cómo está funcionando la clase en general, especialmente en aquellos grupos en los que ha habido mezcla de alumnos: adaptación, posibles conflictos que hayan aparecido, situaciones claras de absentismo, alumnos que todavía no hayan asistido al colegio o cualquier circunstancia relevante de este comienzo de curso.\nDespués nos centraremos especialmente en los alumnos que puedan necesitar algún tipo de apoyo.\nEn cuanto a necesidades educativas especiales, revisaremos los alumnos que ya trabajan con PT y aquellos casos en los que consideremos conveniente solicitar que el PT valore la posibilidad de intervenir sabiendo que va estrechamente relacionado con el diagnóstico de nee.\nRespecto al apoyo ordinario, en Infantil haremos una valoración general de las necesidades que observamos y, en Primaria, nos centraremos especialmente en Lengua y Matemáticas, indicando qué alumnos consideramos que deberían acudir a apoyo.\nRecordad también que los alumnos que no han promocionado de curso deben ser propuestos desde el primer momento para recibir apoyo.\nLa idea no es hacer un informe exhaustivo de cada niño, sino llegar con la información importante preparada para que la junta sea ágil y podamos centrarnos especialmente en aquellos alumnos que realmente necesitan que tomemos alguna decisión.\n\nEl Evangelio de hoy nos habla de los trabajadores de la viña. Unos llegan a primera hora, otros más tarde y algunos prácticamente al final… y, sin embargo, el dueño sale una y otra vez a buscar a quien todavía está esperando.\nEn nuestras clases pasa algo parecido. No todos los niños llegan al mismo tiempo, ni aprenden al mismo ritmo, ni necesitan lo mismo de nosotros. Hay algunos que arrancan solos desde septiembre y otros a los que tendremos que salir a buscar varias veces durante el curso.\nQuizá nuestra mirada franciscana esté precisamente ahí: en no comparar tanto, en mirar a cada uno con sencillez, amabilidad y ternura, y en entender que cada niño tiene su momento al igual que lo tuvimos nosotros en su día...\nNuestra tarea no es conseguir que todos recorran el camino de la misma manera, sino intentar que ninguno se quede sin encontrar su lugar en nuestra viña.\n\nMucho ánimo con la semana."
  },
  {
    id: "plan-semana-14-18-sep-2026",
    weekTitle: "Semana del 14 al 18 de Septiembre: Consolidación y Convivencias",
    academicYear: "2026/2027",
    summary: "Horario ordinario, convivencias de 3º a 6º de Primaria, inicio de Educación Vial, auxiliares de conversación y protocolo de enfermería.",
    publishedAt: "2026-09-13",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1789344000000,
    days: [
      {
            "day": "Lunes",
            "date": "14 Sep",
            "items": [
                  "\ud83d\udcda Comienzo del horario ordinario con total normalidad en Primaria e Infantil.",
                  "\ud83c\udf92 Entrada en vigor de la nueva organizaci\u00f3n de ropa interior de cambio en Infantil.",
                  "\ud83d\udcbb Activaci\u00f3n de libros de texto en Edelvives Digital (inicio con cuenta Google)."
            ]
      },
      {
            "day": "Martes",
            "date": "15 Sep",
            "items": [
                  "\ud83d\ude8c 09:00h a 16:00h - Convivencias de 3.\u00ba, 4.\u00ba, 5.\u00ba y 6.\u00ba de Primaria (salida en autocares a las 09:00h; picnic para fijos de comedor).",
                  "\ud83d\udd52 Reuniones / Convivencia en Infantil: 3 a\u00f1os (13:00-15:00h) y 5 a\u00f1os (2h convivencia)."
            ]
      },
      {
            "day": "Mi\u00e9rcoles",
            "date": "16 Sep",
            "items": [
                  "\ud83d\udea6 Educaci\u00f3n Vial con agentes de polic\u00eda: 1.\u00ba EP (1.\u00aa hora), 3.\u00ba EP (2.\u00aa hora) y 5.\u00ba EP (3.\u00aa hora).",
                  "\ud83d\udde3\ufe0f Comienzo de los auxiliares de conversaci\u00f3n en Infantil y Primaria (presentaci\u00f3n matinal con Pedro).",
                  "\ud83d\udd52 Reuni\u00f3n de nivel en Infantil: 4 a\u00f1os (07:30-08:30h)."
            ]
      },
      {
            "day": "Jueves",
            "date": "17 Sep",
            "items": [
                  "\ud83d\udccb 14:00h a 16:00h - Reuni\u00f3n de PGA en Educaci\u00f3n Infantil (3 a\u00f1os, 4 a\u00f1os y 5 a\u00f1os)."
            ]
      },
      {
            "day": "Viernes",
            "date": "18 Sep",
            "items": [
                  "\ud83d\udcca Cierre semanal: comprobaci\u00f3n de listados Educamos-Ra\u00edces, listado de alergias/comedor y propuestas iniciales de la PGA."
            ]
      }
],
    generalNotes: "Comprobar autorizaciones, dinero (12\u20ac AMPA / 20\u20ac no AMPA) y foto carnet para convivencias. Nuevo protocolo de Enfermer\u00eda para alumnos no adscritos. Revisar hoja de pagos de actividades en el portal.",
    fullEmailText: "Hola a todos, ya tenemos el colegio a pleno funcionamiento as\u00ed que vamos a ir consolidando con la segunda semana del curso\n[Horarios de la semana.](https://drive.google.com/drive/folders/1AMKiIwEadrnxzZQlRUVdBaz_i-D15bYY?usp=sharing)En el caso de Primaria, comenzamos ya con total normalidad, impartiendo las asignaturas que correspondan seg\u00fan el horario establecido.\nEn Infantil, continuamos con el horario que nos envi\u00f3 Elena el s\u00e1bado, comenzando tambi\u00e9n a entrar poco a poco en una din\u00e1mica m\u00e1s normalizada.\nOs dejo los horarios disponibles tanto en el portal como aqu\u00ed mismo para que los teng\u00e1is localizados.\n\nConvivencias de 3.\u00ba a 6.\u00ba de Primaria.\nEsta semana tendremos las convivencias de 3.\u00ba, 4.\u00ba, 5.\u00ba y 6.\u00ba de Primaria. Saldr\u00e1n del colegio a las 9:00 h para coger los autocares y est\u00e1 prevista la vuelta aproximadamente a las 16:00 h.\nAcompa\u00f1ar\u00e1n a cada grupo sus respectivos tutores, adem\u00e1s de Daniel Asenjo.\nRecordad varias cuestiones importantes de cara a la salida:\nCada tutor debe comprobar que dispone de las autorizaciones [(c\u00f3mo se ven los autorizados)](https://drive.google.com/file/d/1aK3YMwQKog-73f3QdED9GTeoRmOfQpyQ/view?usp=sharing) de todo el alumnado que va a participar y que se ha entregado el dinero correspondiente a la actividad:\n12 \u20ac para alumnos pertenecientes al AMPA.\n20 \u20ac para alumnos que no pertenecen al AMPA.\nAdem\u00e1s, debemos pedir a cada alumno una fotograf\u00eda tama\u00f1o carnet para la documentaci\u00f3n necesaria de la convivencia.\nRespecto al picnic, todos aquellos alumnos que son fijos de comedor tendr\u00e1n preparado picnic salvo que la familia haya indicado expresamente que no lo necesita.\n\nEducaci\u00f3n vial \u2013 mi\u00e9rcoles 16.\nEl mi\u00e9rcoles comenzamos tambi\u00e9n las sesiones de Educaci\u00f3n Vial:\n1.\u00ba de Primaria: primera hora.\n3.\u00ba de Primaria: segunda hora.\n5.\u00ba de Primaria: tercera hora.\nLos agentes acudir\u00e1n directamente a las aulas. No es necesario que est\u00e9 presente el tutor, sino simplemente el profesor que tenga clase con ese grupo en ese momento, que permanecer\u00e1 con los alumnos y ayudar\u00e1 a los agentes en aquello que puedan necesitar.\nEvidentemente, esa sesi\u00f3n sustituye a la clase que estuviera prevista en esa franja horaria.\n\nComienzo de los auxiliares de conversaci\u00f3n.\nEl mi\u00e9rcoles 16 comenzamos tambi\u00e9n con los auxiliares de conversaci\u00f3n.\nPedro nos los presentar\u00e1 el mi\u00e9rcoles por la ma\u00f1ana y, en principio, desde ese mismo d\u00eda comenzar\u00e1n a funcionar con total normalidad siguiendo su horario.\nOs dejo tambi\u00e9n vinculado el horario de auxiliares para que todos sepamos cu\u00e1ndo corresponde su entrada en cada aula.\nAuxiliares EI: [Horarios sept_auxiliares_Infantil_CSB.docx](https://docs.google.com/document/d/12XDz8gEhbrKUWV-hNJqlWBeQhUqHfAVJ/edit)\nAuxiliares EP: [Horarios_auxiliares_robotica_CSB.docx](https://docs.google.com/document/d/1sarWIvmCeMemoSm-cBL9ojLSaKQxhOky/edit?usp=sharing&ouid=100508427407811903322&rtpof=true&sd=true)\n\nUso de Enfermer\u00eda.\nDesde este curso vamos a diferenciar entre los alumnos que est\u00e1n adscritos al servicio de Enfermer\u00eda y aquellos que no lo est\u00e1n.\nCada profesor dispondr\u00e1 de un listado con los alumnos que tienen contratado el servicio. Con aquellos ni\u00f1os que aparezcan en el listado, seguiremos funcionando como hasta ahora: cuando tengan cualquier necesidad sanitaria o alg\u00fan problema que requiera atenci\u00f3n, los enviaremos a Enfermer\u00eda.\nLa diferencia estar\u00e1 con aquellos alumnos que no est\u00e9n adscritos al servicio. En esos casos, cuando el alumno est\u00e9 enfermo o haya sufrido alg\u00fan golpe o incidencia que requiera atenci\u00f3n, ser\u00e1 el profesor quien contacte telef\u00f3nicamente con la familia, explique la situaci\u00f3n e indique que deben venir a recogerle. El profesorado no debe administrar medicamentos ni realizar actuaciones sanitarias que no le corresponden.\nDicho esto, y como es evidente, ante una urgencia muy grave actuaremos siempre con sentido com\u00fan. Si un alumno se desmaya, sufre una reacci\u00f3n importante o tenemos cualquier situaci\u00f3n preocupante, en ese momento nuestra prioridad no es consultar ning\u00fan listado, sino acudir inmediatamente a la persona m\u00e1s cualificada, que en nuestro caso es la enfermera, y actuar conforme a la gravedad de la situaci\u00f3n.\nLa diferenciaci\u00f3n anterior se refiere fundamentalmente a las situaciones habituales que nos encontramos en el d\u00eda a d\u00eda.\n\nHoja de pagos de actividades.\nYa est\u00e1 disponible la [hoja](https://docs.google.com/spreadsheets/d/16Dzgnev5LUDddKrfaZ_T75SpgZe393ZqdybpQsWDXeQ/edit?usp=sharing) para registrar los pagos de las actividades en el portal web.\nDe momento aparecen cargados los datos de 5 a\u00f1os y de los cursos de Primaria relacionados con las convivencias. Ya he marcado qu\u00e9 alumnos pertenecen al AMPA, por lo que vosotros \u00fanicamente tendr\u00e9is que indicar si el alumno ha entregado o no el sobre con el dinero. Ma\u00f1ana os devolver\u00e9 los sobres que recog\u00ed el viernes para que pod\u00e1is continuar complet\u00e1ndolos y los volver\u00e9 a recoger a mitad de semana.\n\nRopa de cambio en Infantil. IMPORTANTE.\nDesde ma\u00f1ana comenzamos con el nuevo funcionamiento que ya se ha comunicado a las familias.\nEn 3 a\u00f1os, cada alumno traer\u00e1 en su mochila una peque\u00f1a bolsa con ropa interior de cambio. No es necesario que traigan pantal\u00f3n, ya que, en caso de necesitarlo, seguiremos utilizando los pantalones de cambio que tenemos en el colegio. Cuando haya alg\u00fan escape, utilizaremos la ropa interior que cada ni\u00f1o trae en su propia bolsa.\nEn 4 y 5 a\u00f1os, como estas situaciones son ya mucho m\u00e1s puntuales, no ser\u00e1 necesario que cada alumno traiga una muda.\nDejar\u00e9 en cada aula un peque\u00f1o paquete con ropa interior de cambio para utilizar cuando sea necesario. Una vez utilizada, esa ropa se ir\u00e1 con el alumno y no deber\u00e1 volver posteriormente al colegio.\n\nLicencias y plataformas editoriales.\nEn Edelvives ya est\u00e1 solicitado todo.\nEntre el lunes y el martes, entrando en www.edelvivesdigital.com e iniciando sesi\u00f3n con Google, todos deber\u00edais poder acceder a los libros correspondientes a vuestra etapa.\nEn el caso de Milton, como ya os coment\u00e9 la semana pasada, todos los profesores de Ingl\u00e9s pod\u00e9is realizar el registro.\nOs vuelvo a dejar los enlaces:\nRegistro en Milton:\n[https://panel.miltoneducation.com/signup/sbuenav](https://panel.miltoneducation.com/signup/sbuenav)\nGu\u00eda para activar el acceso de profesor:\n[https://www.miltoneducation.com/como-activo-mi-acceso-de-profesor-a/](https://www.miltoneducation.com/como-activo-mi-acceso-de-profesor-a/)\nEn Infantil tenemos adem\u00e1s otras dos plataformas.\nEn Tekman, en principio, todos est\u00e1is ya dados de alta y vinculados a vuestro curso, por lo que deber\u00edais poder acceder sin problema a los materiales.\nEn Great Little People, de Macmillan, sigo pendiente de que la editorial confirme definitivamente las altas. Marta, al haber utilizado ya la plataforma anteriormente, deber\u00eda poder seguir accediendo. En el caso de Gema y especialmente de Cristina, que se incorpora el martes, es posible que todav\u00eda no aparezca el acceso correctamente. En cuanto tenga confirmaci\u00f3n de la editorial os aviso.\n\nTrabajo de las reuniones de esta semana.\nEsta semana, debido a las convivencias de algunos cursos de Primaria, adaptaremos un poco el tiempo de trabajo.\nLos cursos afectados por las convivencias tendr\u00e1n esta semana dos horas de reuni\u00f3n en lugar de cuatro. En cualquier caso, tanto estos cursos como el resto deber\u00e1n ir trabajando prioritariamente en los siguientes aspectos:\n1. Actualizaci\u00f3n del [listado de alergias](https://docs.google.com/spreadsheets/d/1Dpx0XS1kdHoLOGBJH7405b-4VUL23WeMLpy01t7Or1c/edit?usp=sharing) y comedor\nEs lo m\u00e1s urgente. Cada tutor debe comprobar que el listado de alergias est\u00e1 completamente actualizado con toda la informaci\u00f3n que las familias nos han ido entregando durante estos primeros d\u00edas. Adem\u00e1s, debemos indicar correctamente el curso y si el alumno se queda o no al comedor durante septiembre.\nCuando llegue octubre volveremos a actualizar este apartado con la organizaci\u00f3n habitual del comedor, pero ahora mismo necesitamos que refleje correctamente la situaci\u00f3n de septiembre.\n2. Comprobaci\u00f3n de listados Educamos \u2013 Ra\u00edces\nEn el apartado Listados del portal ten\u00e9is disponibles los listados de alumnos de Educamos actualizados a d\u00eda de hoy.\nTambi\u00e9n pod\u00e9is acceder directamente aqu\u00ed:\n[https://drive.google.com/drive/folders/1jQJhC8_f1uXEDu9DGSOQDHjLELO12cTa](https://drive.google.com/drive/folders/1jQJhC8_f1uXEDu9DGSOQDHjLELO12cTa)\nCada tutor deber\u00e1 acceder despu\u00e9s a Ra\u00edces y comprobar que el listado de alumnos coincide exactamente con el de Educamos. Para facilitarlo, os dejo aqu\u00ed el tutorial para realizar la comprobaci\u00f3n:\n[https://drive.google.com/drive/folders/1KeRXgYAEpXC7tu6JXssmqdYNyy4moB6k?usp=sharing](https://drive.google.com/drive/folders/1KeRXgYAEpXC7tu6JXssmqdYNyy4moB6k?usp=sharing)\nTodos los grupos deber\u00e1n completar el formulario de revisi\u00f3n, tambi\u00e9n cuando est\u00e9 todo correcto.\nSi ambos listados coinciden, simplemente indicaremos que est\u00e1 todo OK. Si falta alg\u00fan alumno, aparece alguno que no deber\u00eda aparecer o existe cualquier discrepancia, la indicaremos tambi\u00e9n en ese mismo formulario.\n3. Comienzo de la PGA\nEsta semana comenzamos tambi\u00e9n a trabajar en la PGA.\nToda la documentaci\u00f3n estar\u00e1 disponible en el apartado de documentos del portal y tambi\u00e9n pod\u00e9is acceder directamente desde aqu\u00ed:\n[https://drive.google.com/drive/folders/1AN9eZvT-snuxCk9yJ0BOON3Rmd-XEz_3](https://drive.google.com/drive/folders/1AN9eZvT-snuxCk9yJ0BOON3Rmd-XEz_3)\nPara trabajar la PGA tendremos dos documentos fundamentales:\nLa Memoria del curso pasado, en PDF.\nLa PGA de este curso, en formato editable.\nEl trabajo se realizar\u00e1 por cursos en EP y etapa en EI.\nLo primero ser\u00e1 revisar todas las propuestas de mejora que aparecen en la memoria del curso anterior, \u00e1rea por \u00e1rea. Por ejemplo, si estamos trabajando en 3.\u00ba de Primaria, tendremos que revisar las propuestas de Matem\u00e1ticas, Lengua, Ingl\u00e9s y el resto de \u00e1reas.\nA partir de esas propuestas debemos formular objetivos concretos para este curso que permitan dar respuesta a esas necesidades. Una vez establecidos los objetivos, tendremos que indicar tambi\u00e9n qu\u00e9 medios, actuaciones o medidas concretas vamos a llevar a cabo para conseguirlos.\nAdem\u00e1s de este primer bloque, cada curso deber\u00e1 revisar otros dos aspectos:\nPlan Lector:\nOs dejar\u00e9 disponibles las hojas de libros del curso pasado. Cada curso deber\u00e1 comprobar que aparecen correctamente todos los libros que se van a trabajar durante este curso y realizar las modificaciones necesarias.\nPlan de Acci\u00f3n Tutorial:\nCada curso deber\u00e1 revisar las tutor\u00edas que aparecen actualmente en su plan. Si consider\u00e1is conveniente eliminar alguna, modificarla o introducir nuevas sesiones, deber\u00e9is indicarlo en la tabla correspondiente junto con la breve descripci\u00f3n que se solicita.\n\nY con esto, arrancamos otra semana que ya empieza a parecerse bastante m\u00e1s a un curso normal\u2026 o todo lo normal que puede llegar a ser septiembre en un colegio.\nEl Evangelio de hoy nos habla de perdonar y volver a empezar. Pedro le pregunta a Jes\u00fas cu\u00e1ntas veces hay que perdonar y Jes\u00fas, en el fondo, le dice: no lleves la cuenta, cuenta el dinero de las convivencias pero nada m\u00e1s.\nY creo que en el colegio esto lo entendemos muy bien. Hay d\u00edas en los que tenemos que repetir lo mismo diez veces, volver a confiar, tener un poco m\u00e1s de paciencia\u2026 con nuestros alumnos, con los compa\u00f1eros y tambi\u00e9n con nosotros mismos.\nSan Francisco nos ense\u00f1\u00f3 mucho de eso: mirar al otro con sencillez, con cari\u00f1o y sin juzgar demasiado r\u00e1pido.\nQuiz\u00e1 para esta semana podamos quedarnos simplemente con eso: corregir cuando haya que corregir, exigir cuando haya que exigir, pero dar siempre la oportunidad de volver a empezar, todos necesitamos volver a empezar de vez en cuando.\nY, si podemos hacernos el camino un poquito m\u00e1s f\u00e1cil los unos a los otros, mejor todav\u00eda.\nMucho \u00e1nimo con la semana.\nUn abrazo"
  },
  {
    id: "plan-semana-7-11-sep-2026",
    weekTitle: "Semana del 7 al 11 de Septiembre: Comienzo de Curso y Acogida",
    academicYear: "2026/2027",
    summary: "Comienzo de clases (EI, EP, ESO, BTO), acogida de alumnos, reuniones de familias de Primaria, fotografías escolares y organización de patios y comedor.",
    publishedAt: "2026-09-06",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1788739200000,
    days: [
      {
            "day": "Lunes",
            "date": "7 Sep",
            "items": [
                  "\ud83c\udf92 Comienzo de clases en Educaci\u00f3n Infantil (EI) y Educaci\u00f3n Primaria (EP).",
                  "Profesorado de Secundaria disponible baja a apoyar en aulas de 3 a\u00f1os.",
                  "Entrega en Primaria de documentaci\u00f3n para familias (Ficha del alumno, modalidad de salida y alergias).",
                  "Inicio de turnos de vigilancia de patios."
            ]
      },
      {
            "day": "Martes",
            "date": "8 Sep",
            "items": [
                  "\ud83c\udfeb Comienzo de clases en ESO y Bachillerato (BTO).",
                  "16:00h - Reuni\u00f3n de familias de 2\u00ba, 3\u00ba y 4\u00ba de Primaria (directamente en las aulas).",
                  "Reuniones de nivel en Infantil: 4 a\u00f1os (07:30-08:00h) y 3 a\u00f1os (13:00-15:00h)."
            ]
      },
      {
            "day": "Mi\u00e9rcoles",
            "date": "9 Sep",
            "items": [
                  "\ud83d\udcf8 Fotograf\u00edas escolares: 1\u00ba a 5\u00ba de Primaria (EP).",
                  "Reuni\u00f3n de nivel en Infantil: 4 a\u00f1os (07:30-08:30h)."
            ]
      },
      {
            "day": "Jueves",
            "date": "10 Sep",
            "items": [
                  "\ud83d\udcf8 Fotograf\u00edas escolares: 4 y 5 a\u00f1os de Infantil (EI).",
                  "16:00h - Reuni\u00f3n de familias de 5\u00ba y 6\u00ba de Primaria (directamente en las aulas).",
                  "Reuniones de nivel en Infantil: 4 a\u00f1os (07:30-08:30h) y 3 y 5 a\u00f1os (13:00-15:00h)."
            ]
      },
      {
            "day": "Viernes",
            "date": "11 Sep",
            "items": [
                  "\ud83d\udcf8 Fotograf\u00edas escolares: 6\u00ba de Primaria (EP)."
            ]
      }
],
    generalNotes: "Recordad registrar comensales y alergias a primera hora. Las reuniones de familias computan como 2h de reuni\u00f3n. Consultad los turnos de patio y las reuniones de nivel fijadas de Infantil. El aparcamiento trasero ya est\u00e1 disponible.",
    fullEmailText: "Hola a todos, s\u00e9 que llev\u00e1is aproximadamente dos meses esperando con verdadera impaciencia que volviera a aparecer en vuestro correo, un domingo a las 20:00, uno de estos mensajes\u2026 Pues bien: ya est\u00e1 aqu\u00ed \ud83d\ude02.\nEmpezamos ma\u00f1ana, as\u00ed que os dejo, como siempre, la organizaci\u00f3n y las cuestiones m\u00e1s importantes de la semana.Buenas tardes, equipo:\n\nORGANIZACI\u00d3N DEL PROFESORADO\nDesde ma\u00f1ana y hasta el viernes, tanto en Infantil como en Primaria, todos los tutores permaneceremos con nuestros grupos.\nLos especialistas estar\u00e1n durante estos d\u00edas apoyando principalmente en Educaci\u00f3n Infantil y ma\u00f1ana, adem\u00e1s, bajar\u00e1 tambi\u00e9n el profesorado de Secundaria que tenga disponibilidad para echar una mano en las aulas de 3 a\u00f1os, especialmente importante en estos primeros momentos de adaptaci\u00f3n.\nPor lo dem\u00e1s, durante toda esta semana los tutores estaremos con nuestros alumnos.\nEl horario ordinario comenzar\u00e1 a funcionar como tal a partir del pr\u00f3ximo lunes.\n\nHORARIOS DE PATIO\nEl \u00fanico horario que comienza a estar vigente desde ma\u00f1ana es el correspondiente al cuidado y vigilancia de los patios.\nEn Primaria, el horario ser\u00e1 el mismo durante todo el curso.: [Patios EP 26.27](https://docs.google.com/document/d/1leQ9NaJ4srKt08yu8xknIoWmowfAlff4Fd86vswEhGc/edit?usp=sharing)\nEn Infantil, durante el mes de septiembre tendremos una organizaci\u00f3n espec\u00edfica.\nEn 3 a\u00f1os, los patios ser\u00e1n de 10:00 a 10:30 y de 11:30 a 12:00. Para este grupo utilizaremos la zona de la pared del 50 aniversario.\n\ud83d\udc49 Turno de cuidado de patios de 3 a\u00f1os:\nhttps://docs.google.com/spreadsheets/d/1RGnhS9Be5EewvTWQjNLVJ1KKsjFyVdSoIjJijFUmKpI/edit?gid=484556113#gid=484556113\nEn 4 a\u00f1os, el patio ser\u00e1 de 10:00 a 10:30. Es importante que no utilicemos la porter\u00eda situada junto a la pared del 50 aniversario, para evitar que los balones puedan golpear a los ni\u00f1os de 3 a\u00f1os que estar\u00e1n utilizando esa zona.\n\ud83d\udc49 Turnos de cuidado de patios de 4 y 5 a\u00f1os:\nhttps://docs.google.com/spreadsheets/d/1RGnhS9Be5EewvTWQjNLVJ1KKsjFyVdSoIjJijFUmKpI/edit?gid=1826236673#gid=1826236673\nAdem\u00e1s, toda la documentaci\u00f3n de horarios la ten\u00e9is disponible aqu\u00ed:\n\ud83d\udc49 Carpeta con todos los horarios:\nhttps://drive.google.com/drive/folders/1AMKiIwEadrnxzZQlRUVdBaz_i-D15bYY?usp=sharing\n\nENTREGA DE LIBROS Y MATERIALES\nDurante esta semana continuaremos con la entrega de materiales a las familias.\nLas familias que tengan pendiente recoger libros podr\u00e1n hacerlo durante el horario de ma\u00f1ana.\nEn el resto de materiales, especialmente en los cursos superiores de Primaria, conforme \u00d3scar me vaya confirmando que han llegado los materiales que todav\u00eda est\u00e1n pendientes, os ir\u00e9 avisando por cursos para que podamos bajar a recogerlos y repartirlos.\n\nREUNIONES, CONVIVENCIAS Y HORAS DE REUNI\u00d3N\nImportante para que todos tengamos claro c\u00f3mo vamos a organizarnos.\nTanto las reuniones de familias como las convivencias computan como tiempo de reuni\u00f3n.\n\u00bfQu\u00e9 significa esto?\nEn 3 a\u00f1os y 1.\u00ba de Primaria, al celebrarse la reuni\u00f3n de familias por la ma\u00f1ana, no supone tiempo adicional fuera del horario, por lo que sus reuniones semanales se mantienen con normalidad.\nPara el resto de cursos, cuyas reuniones de familias se realizan por la tarde, estas computan como dos horas de reuni\u00f3n.\nPor tanto:\nSi un equipo se re\u00fane dos d\u00edas durante dos horas, esta semana tendr\u00e1 libre una de esas reuniones.\nSi se re\u00fane cuatro d\u00edas durante una hora, tendr\u00e1 libres dos de esas reuniones.\nLo mismo ocurrir\u00e1 posteriormente con las convivencias, tanto en 5 a\u00f1os como en los distintos cursos de Primaria.\nEn resumen, esta semana:\n4 y 5 a\u00f1os: de las cuatro horas de reuni\u00f3n, \u00fanicamente deben realizar dos horas.\nPrimaria: salvo 1.\u00ba, todos los cursos tienen reuni\u00f3n de familias esta semana, por lo que de las cuatro horas de reuni\u00f3n \u00fanicamente deben realizar dos horas, a elecci\u00f3n del equipo de curso.\n\nEn Infantil, para que no tengamos que ir calculando cada semana qu\u00e9 horas corresponden y cu\u00e1les quedan compensadas por reuniones de familias, convivencias o PGA, dejamos ya fijada la organizaci\u00f3n completa del mes.\nEl objetivo general de estas reuniones ser\u00e1 avanzar en proyecto, secuenciaci\u00f3n del trimestre, trabajo individual en el aula y, cuando corresponda, PGA y evaluaciones iniciales.\n\nSemana del 7 al 10 de septiembre\n3 a\u00f1os:\n- Martes 8: 13:00-15:00\n- Jueves 10: 13:00-15:00\nTotal: 4 horas\n4 a\u00f1os:\n- Lunes 7: hora convalidada por la reuni\u00f3n de familias del 3 de septiembre\n- Martes 8: 7:30-8:00\n- Mi\u00e9rcoles 9: 7:30-8:30\n- Jueves 10: 7:30-8:30\nTotal del c\u00f3mputo semanal: 3 horas\n5 a\u00f1os:\n- Martes 8: convalidado por las dos horas de reuni\u00f3n de familias del 3 de septiembre\n- Jueves 10: 13:00-15:00\nTotal del c\u00f3mputo semanal: 2 horas\n\nSemana del 14 al 17 de septiembre\n3 a\u00f1os:\n- Martes 15: 13:00-15:00\n- Jueves 17: 14:00-16:00 \u2013 PGA\nTotal: 4 horas\n4 a\u00f1os:\n- Lunes 14: hora convalidada por la reuni\u00f3n de familias del 3 de septiembre\n- Martes 15: convalidado por una de las dos horas del jueves 17\n- Mi\u00e9rcoles 16: 7:30-8:30\n- Jueves 17: 14:00-16:00 \u2013 PGA\nTotal del c\u00f3mputo semanal: 3 horas\n5 a\u00f1os:\n- Martes 15: 2 horas de convivencia\n- Jueves 17: 14:00-16:00 \u2013 PGA\nTotal: 2 horas\n\nSemana del 21 al 24 de septiembre\n3 a\u00f1os:\n- Martes 22: 14:00-16:00 \u2013 PGA\n- Jueves 24: 13:00-15:00\nTotal: 4 horas\n4 a\u00f1os:\n- Lunes 21: hora convalidada por una hora de la reuni\u00f3n del martes 22\n- Martes 22: 14:00-16:00 \u2013 PGA\n- Mi\u00e9rcoles 23: 7:30-8:30\n- Jueves 24: 7:30-8:30\nTotal del c\u00f3mputo semanal: 4 horas\n5 a\u00f1os:\n- Martes 22: 14:00-16:00 \u2013 PGA\n- Jueves 24: 13:00-15:00\nTotal: 4 horas\n\nSemana del 28 al 30 de septiembre\nEsta semana, al ser m\u00e1s corta, se dedicar\u00e1n \u00fanicamente dos horas a la evaluaci\u00f3n inicial:\n3, 4 y 5 a\u00f1os:\n- Martes 29: 13:00-15:00 \u2013 Evaluaci\u00f3n inicial\n\nOBJETIVO DE LAS REUNIONES DE ESTA SEMANA\nEl comienzo de curso ha sido muy precipitado y con muy pocos d\u00edas de preparaci\u00f3n, as\u00ed que vamos a utilizar estas primeras reuniones fundamentalmente para aterrizar el curso, organizarnos y solucionar aquello que vayamos viendo que necesitamos.\nAprovechar\u00eda tambi\u00e9n que durante esta semana los tutores permanecemos con nuestros grupos para avanzar todo lo posible las evaluaciones iniciales.\nEn principio, antes de comenzar con contenido nuevo deber\u00edamos tenerlas realizadas, as\u00ed que cuanto antes podamos quit\u00e1rnoslas de encima, antes podremos empezar a trabajar con normalidad.\n\nREUNIONES DE FAMILIAS\nRecordatorio de las reuniones de esta semana:\nMartes a las 16:00: 2.\u00ba, 3.\u00ba y 4.\u00ba de Primaria.\nJueves a las 16:00: 5.\u00ba y 6.\u00ba de Primaria.\nTodas las reuniones comenzar\u00e1n directamente en las aulas. Este a\u00f1o no habr\u00e1 presentaci\u00f3n previa en el Sal\u00f3n de Actos.\nAl terminar cada reuni\u00f3n, recordad que debemos enviar a las familias de nuestra tutor\u00eda, a trav\u00e9s de Educamos, el resumen de la reuni\u00f3n. Ya tenemos acceso a nuestras tutor\u00edas y las familias tambi\u00e9n pueden acceder a ellas.\n\nDOCUMENTACI\u00d3N PARA LAS FAMILIAS\nEn las reuniones aprovecharemos tambi\u00e9n para entregar y recoger la documentaci\u00f3n correspondiente.\nMa\u00f1ana se entregar\u00e1 en Primaria la documentaci\u00f3n que debe llegar a las familias. En Infantil ya se ha entregado.\nDesde 2.\u00ba hasta 6.\u00ba de Primaria recibir\u00e9is:\nFicha del alumno.\nDocumento sobre la modalidad de recogida/salida: salida aut\u00f3noma, acompa\u00f1ado por hermano o recogida por los padres/personas autorizadas.\nY, \u00fanicamente para los alumnos que constan como al\u00e9rgicos, el documento de alergias.\nEste \u00faltimo debemos volver a entregarlo aunque ya conozcamos la alergia, para que la familia nos confirme que la informaci\u00f3n contin\u00faa siendo correcta o pueda comunicarnos cualquier modificaci\u00f3n.\nEvidentemente, no es necesario entregar el documento de alergias a los alumnos que no tengan ninguna alergia registrada.\n\ud83d\udc49 Carpeta de listados y documentaci\u00f3n:\nhttps://drive.google.com/drive/folders/1jQJhC8_f1uXEDu9DGSOQDHjLELO12cTa?usp=sharing\n\nFECHAS IMPORTANTES DEL CURSO\nRecordad tambi\u00e9n comunicar a las familias las fechas de las convivencias y de las fotograf\u00edas escolares.\nTodas estas fechas est\u00e1n ya incluidas en Calendar, junto con pr\u00e1cticamente toda la planificaci\u00f3n general del curso.\nAdem\u00e1s, pod\u00e9is consultar durante todo el curso la informaci\u00f3n que vayamos centralizando desde el portal:\n\ud83d\udc49 Portal web de Infantil y Primaria:\nhttps://portal-san-buenaventura.vercel.app/\n\nCOMEDOR, ALERGIAS E INCIDENCIAS\nUna de las cuestiones m\u00e1s importantes de estos primeros d\u00edas es que, a primera hora de la ma\u00f1ana, recordemos siempre dos cosas:\nRegistrar el n\u00famero de alumnos que se quedan al comedor.\nRevisar especialmente las alergias existentes en nuestra clase.\nOs dejo aqu\u00ed la hoja de alergias editable para que todos revisemos nuestros alumnos y, si detect\u00e1is cualquier error, cambio o informaci\u00f3n que falte, pod\u00e1is indicarlo:\n\ud83d\udc49 Hoja de alergias a revisar:\nhttps://docs.google.com/spreadsheets/d/1Dpx0XS1kdHoLOGBJH7405b-4VUL23WeMLpy01t7Or1c/edit\n\nCuando sepamos definitivamente qu\u00e9 alumnos van a ser fijos de comedor, podr\u00e9 dejarlos prefijados en la aplicaci\u00f3n. De esta manera, al registrar diariamente los datos, el proceso ser\u00e1 bastante m\u00e1s r\u00e1pido y solamente tendremos que modificar las excepciones.\nDurante el mes de septiembre, los profesores de Primaria que realizar\u00e1n servicio de comedor ser\u00e1n Rub\u00e9n Redencio, Daniela Senju, Julia Rodr\u00edguez y Pedro Zapata.\nEn Infantil, la organizaci\u00f3n durante septiembre ser\u00e1 la siguiente:\n3 a\u00f1os:\n- Acompa\u00f1an a los alumnos al comedor: Alejandra Calvo, Dani y Paula.\n- Profesorado que realiza comedor: Alejandra Calvo.\n- Entrega de los ni\u00f1os que se van a casa: Elena y Nieves.\n- Entrega de los alumnos que tienen hermanos en Primaria: Dani y Paula.\n- Siesta: Yoli y 1 monitor\n4 a\u00f1os:\n- Acompa\u00f1an a los alumnos al comedor: Nuria Romero y Gema.\n- Profesorado que realiza comedor: Nuria Romero y Gema del Pozo.\n- Entrega de los ni\u00f1os que se van a casa: Susana.\n5 a\u00f1os:\n- Acompa\u00f1an a los alumnos al comedor: Tere y Alejandra P.\n- Entrega de los ni\u00f1os que se van a casa: Marta.\nEn el patio cubierto de 4 y 5 a\u00f1os, estar\u00e1n Paqui y dos monitores.\n\nRespecto a los alumnos que tienen hermanos en Primaria, cada tutora permanecer\u00e1 inicialmente con ellos en su fila o en el aula. Una vez hayamos terminado de entregar a los ni\u00f1os que se marchan a casa, llevaremos a estos alumnos al aula de 5 a\u00f1os A, donde quedar\u00e1n agrupados hasta que corresponda su salida.\nComo es una organizaci\u00f3n especial de septiembre, estaremos especialmente pendientes estos primeros d\u00edas. Si vemos cualquier punto que pueda funcionar mejor, lo iremos ajustando.\n\nAdem\u00e1s, para que no se nos queden en el aire incidencias que puedan producirse durante el tiempo de comedor ya sea dentro del comedor o durante el patio posterior vamos a utilizar una aplicaci\u00f3n espec\u00edfica de incidencias.\nLa idea es que tanto los profesores como los monitores podamos dejar all\u00ed reflejada cualquier situaci\u00f3n que consideremos importante: conflictos, golpes, comportamientos, cuestiones relacionadas con la comida o cualquier otra incidencia que despu\u00e9s pueda ser relevante para el tutor.\nAs\u00ed evitamos depender \u00fanicamente de comentarios de pasillo, mensajes sueltos o de ese cl\u00e1sico \u201cluego te cuento una cosa del comedor\u201d que tres horas despu\u00e9s ha desaparecido de la memoria de todos.\nNo est\u00e1 de m\u00e1s que cada d\u00eda echemos un vistazo r\u00e1pido, igual que hacemos con el chat de enfermer\u00eda, especialmente si vemos que aparecen nuevos registros relacionados con nuestros alumnos.\n\ud83d\udc49 App de incidencias de comedor:\nhttps://comedorcsb-incidencias.vercel.app/\nTambi\u00e9n podr\u00e9is acceder a ella directamente desde la aplicaci\u00f3n del comedor y desde nuestro portal web.\n\nREGISTRO DE CASOS PARA ORIENTACI\u00d3N\nRecordad tambi\u00e9n que tenemos disponible la aplicaci\u00f3n para registrar aquellos casos o situaciones que consideremos que pueden necesitar posteriormente una valoraci\u00f3n o seguimiento por parte de Orientaci\u00f3n.\nEs importante que utilicemos este registro para que la informaci\u00f3n quede recogida y podamos hacer posteriormente un seguimiento ordenado, en lugar de que determinadas cuestiones se queden simplemente en una conversaci\u00f3n o comentario puntual.\nPara acceder como profesores debemos hacerlo con contrase\u00f1a. La contrase\u00f1a com\u00fan es:\nProfescano26\nPod\u00e9is acceder tambi\u00e9n a esta herramienta desde el portal web:\n\ud83d\udc49 https://orientacion.vercel.app/\n\nSALIDA Y REPARTO DE ALUMNOS\nEn Primaria mantenemos el mismo sistema de reparto del curso pasado.\nLos planos y listados los ten\u00e9is disponibles aqu\u00ed, especialmente para los profesores que os incorpor\u00e1is este curso:\n\ud83d\udc49 Listados y organizaci\u00f3n:\nhttps://drive.google.com/drive/folders/1jQJhC8_f1uXEDu9DGSOQDHjLELO12cTa?usp=sharing\nEn Infantil, durante septiembre, seguiremos la organizaci\u00f3n espec\u00edfica indicada anteriormente para 3, 4 y 5 a\u00f1os, tanto para los alumnos que van al comedor como para los que se marchan a casa o esperan a sus hermanos de Primaria.\nEstos primeros d\u00edas estaremos especialmente pendientes y ajustaremos cualquier cosa que veamos que pueda funcionar mejor.\n\nAPARCAMIENTO\nY una peque\u00f1a buena noticia para terminar la parte log\u00edstica: la obra del archivo est\u00e1 ya pr\u00e1cticamente terminada, por lo que podemos volver a utilizar el aparcamiento trasero con normalidad y aprovechar de nuevo todos los espacios disponibles.\n\nY termino, como solemos hacer, con una peque\u00f1a reflexi\u00f3n para comenzar la semana.\nEn el Evangelio de este domingo, Jes\u00fas habla de algo tan sencillo de explicar como dif\u00edcil de vivir: cuando tenemos algo con alguien, hablar primero con esa persona, cara a cara y desde el cari\u00f1o. Y san Pablo lo resume todav\u00eda m\u00e1s: al final, nuestra \u00fanica deuda con los dem\u00e1s deber\u00eda ser la del amor.\nCreo que no hay mejor mensaje para empezar un curso.\nVamos a pasar much\u00edsimas horas juntos. Habr\u00e1 prisas, cansancio, decisiones con las que estaremos de acuerdo y otras con las que no, d\u00edas estupendos y seguramente alguno en el que nos costar\u00e1 bastante m\u00e1s llegar al final. Pero tenemos una enorme responsabilidad: cuidarnos entre nosotros para poder cuidar bien a los que tenemos delante.\nEducar tambi\u00e9n consiste muchas veces en eso: decir algo cuando hay que decirlo, escuchar cuando toca escuchar, corregir sin hacer da\u00f1o, pedir ayuda cuando la necesitamos y saber que detr\u00e1s de la puerta de al lado hay un compa\u00f1ero.\nY hay una frase del Evangelio de hoy especialmente bonita para comenzar un curso: Jes\u00fas recuerda que cuando dos o tres se re\u00fanen en su nombre, \u00c9l est\u00e1 en medio de ellos.\nMa\u00f1ana volveremos a llenar las aulas de ni\u00f1os, mochilas, nervios, abrazos, alg\u00fan llanto y seguramente bastante ruido. Y entre todo eso, aunque algunas veces nos cueste verlo, tambi\u00e9n estar\u00e1 \u00c9l.\nQue tengamos un muy buen comienzo de curso.\nGracias por el esfuerzo enorme que hab\u00e9is hecho estos d\u00edas para que ma\u00f1ana todo est\u00e9 preparado.\n\nUn abrazo a todos."
  },
  {
    id: "plan-semana-31ago-4sep-2026",
    weekTitle: "Semana del 31 de Agosto al 4 de Septiembre: Inicio de Curso 2026/2027",
    academicYear: "2026/2027",
    summary: "Reincorporación del claustro, adecuación de aulas, formación TEA, reuniones de familias y Claustro General de Inicio de Curso.",
    publishedAt: "2026-09-01",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    createdAt: 1788220800000,
    days: [
      {
        day: "Lunes",
        date: "31 Ago",
        items: []
      },
      {
        day: "Martes",
        date: "1 Sep",
        items: [
          "09:30h - Recibimiento del profesorado y reunión de bienvenida.",
          "Recolocación y ubicación de las clases y aulas.",
          "Reunión de los tutores de 6º de Primaria para hacer los nuevos grupos de 1º de ESO."
        ]
      },
      {
        day: "Miércoles",
        date: "2 Sep",
        items: [
          "09:00h - Formación TEA en el saloncito (profesorado de 3º a 6º de Primaria).",
          "Reconocimiento médico de Educación Infantil, 1º y 2º de Primaria."
        ]
      },
      {
        day: "Jueves",
        date: "3 Sep",
        items: [
          "Reconocimiento médico de 3º a 6º de Primaria.",
          "16:00h - Reunión de padres de 4 y 5 años (Infantil)."
        ]
      },
      {
        day: "Viernes",
        date: "4 Sep",
        items: [
          "09:00h - Reunión de padres de 3 años en el Salón de Actos.",
          "09:30h - Reunión de padres de 1º de Primaria en el Salón de Actos.",
          "11:30h - Claustro de Inicio de Curso."
        ]
      }
    ],
    generalNotes: "¡Bienvenidos al nuevo curso escolar 2026/2027! Os recordamos acudir puntuales a las reuniones programadas, reconocimientos médicos y comprobar la ubicación de vuestras aulas asignadas.",
    fullEmailText: "Estimados compañeros y compañeras:\n\n¡Bienvenidos al nuevo curso 2026/2027! Os compartimos la planificación para esta primera semana de septiembre:\n\n• Lunes 31 Ago: Sin eventos especiales.\n• Martes 1 Sep:\n  - 09:30h: Recibimiento y reunión de bienvenida del profesorado.\n  - Recolocación y ubicación de las clases.\n  - Reunión de tutores de 6º de Primaria para nuevos grupos de 1º ESO.\n• Miércoles 2 Sep:\n  - 09:00h: Formación TEA en el saloncito (3º a 6º de Primaria).\n  - Reconocimiento médico de Educación Infantil, 1º y 2º de Primaria.\n• Jueves 3 Sep:\n  - Reconocimiento médico de 3º a 6º de Primaria.\n  - 16:00h: Reunión de padres de 4 y 5 años (Infantil).\n• Viernes 4 Sep:\n  - 09:00h: Reunión de padres de 3 años (Salón de Actos).\n  - 09:30h: Reunión de padres de 1º de Primaria (Salón de Actos).\n  - 11:30h: Claustro de Inicio de Curso.\n\n¡Mucho ánimo y buen inicio de curso a todos!"
  },
  {
    id: "plan-semana-22-26-sep",
    weekTitle: "Semana del 22 al 26 de Septiembre",
    academicYear: "2026/2027",
    summary: "Puesta en marcha de reuniones de ciclo, evaluación inicial y coordinación de pastoral.",
    publishedAt: "2026-09-20",
    author: "Dirección & Jefatura de Estudios",
    isCurrent: false,
    days: [
      {
        day: "Lunes",
        date: "22 Sep",
        items: [
          "08:30h - Oración colegial en el patio",
          "14:15h - Reunión de tutores de Primaria",
          "16:00h - Claustro ordinario de inicio de curso"
        ]
      },
      {
        day: "Martes",
        date: "23 Sep",
        items: [
          "Revisión de informes psicopedagógicos con Orientación",
          "Entrega de listados de comensales al comedor"
        ]
      },
      {
        day: "Miércoles",
        date: "24 Sep",
        items: [
          "14:15h - Comisión de Pastoral: Preparación San Francisco",
          "Revisión de asignación de dispositivos (Chromebooks/iPads)"
        ]
      },
      {
        day: "Jueves",
        date: "25 Sep",
        items: [
          "Pruebas de evaluación inicial de Lengua y Matemáticas",
          "Inicio de actividades extraescolares"
        ]
      },
      {
        day: "Viernes",
        date: "26 Sep",
        items: [
          "13:30h - Cierre de partes de asistencia semanal en Educamos",
          "Envío de circulares a familias de Infantil y Primaria"
        ]
      }
    ],
    generalNotes: "Recordad revisar el estado de los partes TIC en la app de Incidencias y confirmar las dietas especiales de comedor.",
    fullEmailText: "Estimados compañeros:\n\nOs compartimos la programación prevista para esta semana del 22 al 26 de Septiembre. Por favor, revisad los horarios de reuniones de ciclo y la preparación de las pruebas iniciales.\n\n¡Buen inicio de semana a todos!"
  },
  {
    id: "plan-semana-15-19-sep",
    weekTitle: "Semana del 15 al 19 de Septiembre",
    academicYear: "2026/2027",
    summary: "Acogida de alumnos, adaptación en Infantil y entrega de agendas escolares.",
    publishedAt: "2026-09-13",
    author: "Jefatura de Estudios",
    isCurrent: false,
    days: [
      {
        day: "Lunes",
        date: "15 Sep",
        items: [
          "Jornada de acogida y presentación de tutores",
          "Reparto de material escolar en las aulas"
        ]
      },
      {
        day: "Martes",
        date: "16 Sep",
        items: [
          "Periodo de adaptación en 3 años",
          "Reunión de departamento de idiomas"
        ]
      },
      {
        day: "Miércoles",
        date: "17 Sep",
        items: [
          "Pruebas de conectividad WiFi en aulas de Primaria",
          "Reunión con equipo de orientación"
        ]
      },
      {
        day: "Jueves",
        date: "18 Sep",
        items: [
          "Coordinación de comedor y patios",
          "Configuración de perfiles en Google Classroom"
        ]
      },
      {
        day: "Viernes",
        date: "19 Sep",
        items: [
          "Evaluación de la primera semana lectiva",
          "Envío de programación de la siguiente semana"
        ]
      }
    ],
    generalNotes: "Agradecemos la dedicación de todo el claustro en los primeros días de acogida.",
    fullEmailText: "Claustro:\n\nComenzamos el nuevo curso escolar con entusiasmo. Aquí tenéis la planificación de las jornadas de acogida y adaptación.\n\nUn abrazo a todos."
  }
];

const CALENDAR_ACTIVIDADES_ID = "sanbuenaventura.org_ov4v5dqkv5cn5gvh8sqkv8ljbk@group.calendar.google.com";
const CALENDAR_SUSTITUCIONES_ID = "sanbuenaventura.org_a3l1eg1rpu9a4si7ihp48gqjns@group.calendar.google.com";
const CALENDAR_SALON_ACTOS_ID = "talleraudiovisual@sanbuenaventura.org";

const SIDEBAR_SECTIONS = [
  {
    title: "Accesos Diarios & Gestión",
    items: [
      {
        id: "actas-evaluacion",
        title: "Actas de Evaluación",
        subtitle: "Juntas y descarga en PDF",
        url: "https://sanbuenactas.vercel.app/",
        icon: "ClipboardList",
        color: "text-amber-800 bg-amber-50 border-amber-300 dark:text-amber-300 dark:bg-amber-500/20 dark:border-amber-500/30",
        isNew: true
      },
      {
        id: "comedor",
        title: "Comedor Escolar",
        subtitle: "Pase de lista diario",
        url: "https://comedor-san-buenaventura.vercel.app/",
        icon: "Utensils",
        color: "text-emerald-500 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/20 dark:border-emerald-500/30",
        shortcut: "Alt+C",
        isHero: true
      },
      {
        id: "incidencias-comedor",
        title: "Incidencias de Comedor",
        subtitle: "Registro y partes del servicio",
        url: "https://incidencias-comedor-infantil.vercel.app/",
        icon: "ClipboardCheck",
        color: "text-amber-500 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/20 dark:border-amber-500/30"
      },
      {
        id: "enfermeria",
        title: "Enfermería Escolar",
        subtitle: "SnappCare registro médico",
        url: "https://www.snapp.care/login",
        icon: "HeartPulse",
        shortcut: "Alt+N",
        color: "text-rose-500 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/20 dark:border-rose-500/30"
      },
      {
        id: "educamos",
        title: "Plataforma Educamos",
        subtitle: "Gestión escolar HMC",
        url: "https://sanbuenaventura-hmc-madrid.educamos.com/",
        icon: "GraduationCap",
        shortcut: "Alt+E",
        color: "text-blue-500 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-500/20 dark:border-blue-500/30"
      },
      {
        id: "web-escolar",
        title: "Web Escolar Oficial",
        subtitle: "sanbuenaventura.org",
        url: "https://www.sanbuenaventura.org/",
        icon: "Globe",
        color: "text-indigo-500 bg-indigo-50 border-indigo-200 dark:text-indigo-400 dark:bg-indigo-500/20 dark:border-indigo-500/30"
      },
      {
        id: "diez-minutos-ei-1-2",
        title: "10´ EI, 1º y 2º",
        subtitle: "10 minutos con Dios",
        url: "https://drive.google.com/drive/folders/15qGrFAKvoaryKB-G4IAt-Cszpz4A_ZBm?usp=drive_link",
        icon: "Sparkles",
        color: "text-rose-500 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/20 dark:border-rose-500/30"
      },
      {
        id: "diez-minutos-3-6",
        title: "10´ 3º-6º",
        subtitle: "10 minutos con Dios",
        url: "https://drive.google.com/drive/folders/1_CfO0u-CuZOS6ruUUL0HHl9omeWhvYhF?usp=drive_link",
        icon: "Sun",
        color: "text-amber-500 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/20 dark:border-amber-500/30"
      }
    ]
  },
  {
    title: "Documentación & Claustro",
    items: [
      {
        id: "horarios-docentes",
        title: "Horarios Docentes",
        subtitle: "Grupos y profesorado",
        url: "https://drive.google.com/drive/folders/1AMKiIwEadrnxzZQlRUVdBaz_i-D15bYY?usp=sharing",
        icon: "Clock",
        color: "text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/20 dark:border-amber-500/30"
      },
      {
        id: "listados-alumnos",
        title: "Listados de Alumnos",
        subtitle: "Listas de clase y cursos",
        url: "https://drive.google.com/drive/folders/1jQJhC8_f1uXEDu9DGSOQDHjLELO12cTa?usp=sharing",
        icon: "Users",
        color: "text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-500/20 dark:border-blue-500/30"
      },
      {
        id: "documentacion-programaciones",
        title: "Documentación & Programaciones",
        subtitle: "PGA, RRI y programaciones",
        url: "https://drive.google.com/drive/folders/1AN9eZvT-snuxCk9yJ0BOON3Rmd-XEz_3?usp=drive_link",
        icon: "Folder",
        color: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/20 dark:border-emerald-500/30"
      },
      {
        id: "actas-juntas-evaluacion",
        title: "Actas & Juntas de Evaluación",
        subtitle: "Carpetas de evaluación",
        url: "https://drive.google.com/drive/folders/107QTfGMtMSNoE7ZDyAwNm6EktQXhGVaV?usp=sharing",
        icon: "ClipboardCheck",
        color: "text-indigo-600 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-500/20 dark:border-indigo-500/30"
      },
      {
        id: "registro-actividades",
        title: "Registro de Actividades",
        subtitle: "Hoja de registro y seguimiento",
        url: "https://docs.google.com/spreadsheets/d/16Dzgnev5LUDddKrfaZ_T75SpgZe393ZqdybpQsWDXeQ/edit?usp=drive_link",
        icon: "FileSpreadsheet",
        color: "text-purple-600 bg-purple-50 border-purple-200 dark:text-purple-300 dark:bg-purple-500/20 dark:border-purple-500/30"
      }
    ]
  },
  {
    title: "Aplicaciones Escolares & TIC",
    items: [
      {
        id: "reserva-dispositivos",
        title: "Gestión de Dispositivos",
        subtitle: "Reserva Chromebooks/iPads",
        url: "https://gestion-dispositivos-three.vercel.app/#view-calendar",
        icon: "Laptop2",
        shortcut: "Alt+D",
        color: "text-pink-500 bg-pink-50 border-pink-200 dark:text-pink-400 dark:bg-pink-500/20 dark:border-pink-500/30"
      },
      {
        id: "incidencias",
        title: "Incidencias & TIC",
        subtitle: "Partes y averías",
        url: "https://incidencias-colegio-1wx3.vercel.app/",
        icon: "Wrench",
        shortcut: "Alt+I",
        color: "text-cyan-500 bg-cyan-50 border-cyan-200 dark:text-cyan-400 dark:bg-cyan-500/20 dark:border-cyan-500/30"
      },
      {
        id: "orientacion-sb",
        title: "Orientación Escolar",
        subtitle: "Gabinete & Atención DUA",
        url: "https://orientacion.vercel.app/",
        icon: "Brain",
        shortcut: "Alt+O",
        color: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/20 dark:border-emerald-500/30"
      },
      {
        id: "recogida-infantil",
        title: "Recogida Infantil",
        subtitle: "Control y entrega de alumnos",
        url: "https://recogida-infantil.vercel.app/",
        icon: "UserCheck",
        color: "text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/20 dark:border-amber-500/30"
      },
      {
        id: "alumnos-extraescolares",
        title: "Alumnos Extraescolares",
        subtitle: "Control y alumnos inscritos",
        url: "https://alumnos-extraescolares-csb.vercel.app/",
        icon: "Users",
        color: "text-indigo-500 bg-indigo-50 border-indigo-200 dark:text-indigo-400 dark:bg-indigo-500/20 dark:border-indigo-500/30"
      },
      {
        id: "extraescolares",
        title: "Extraescolares SB",
        subtitle: "Deportes y talleres",
        url: "https://extraescolares-sanbuenaventura.vercel.app/",
        icon: "Activity",
        color: "text-purple-500 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-500/20 dark:border-purple-500/30"
      },
      {
        id: "aiudateca",
        title: "La AIudateca",
        subtitle: "Asistente IA DUA & Prompts",
        url: "/la-aiudateca.html",
        icon: "Bot",
        color: "text-violet-500 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-500/20 dark:border-violet-500/30"
      }
    ]
  },
  {
    title: "Google Sites & Tutoriales",
    items: [
      {
        id: "site-primaria",
        title: "Site Ed. Primaria",
        subtitle: "Portal de Primaria",
        url: "https://sites.google.com/sanbuenaventura.org/edprimaria/inicio",
        icon: "BookMarked",
        color: "text-sky-500 bg-sky-50 border-sky-200 dark:text-sky-400 dark:bg-sky-500/20 dark:border-sky-500/30"
      },
      {
        id: "site-infantil",
        title: "Site Ed. Infantil",
        subtitle: "Portal de Infantil",
        url: "https://sites.google.com/sanbuenaventura.org/edinfantil/inicio?read_current=1",
        icon: "Smile",
        color: "text-teal-500 bg-teal-50 border-teal-200 dark:text-teal-400 dark:bg-teal-500/20 dark:border-teal-500/30"
      },
      {
        id: "tutoriales-tic",
        title: "Tutoriales & Guías",
        subtitle: "Vídeos formativos y ayuda",
        url: "https://sites.google.com/sanbuenaventura.org/edprimaria/tutoriales?authuser=0",
        icon: "Video",
        color: "text-rose-500 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/20 dark:border-rose-500/30"
      }
    ]
  }
];

export function App() {
  const [themeMode, setThemeMode] = useState(() => {
    return localStorage.getItem("sb_theme_mode") || "light";
  });

  const [activeCalTab, setActiveCalTab] = useState("unificados");
  const [calViewMode, setCalViewMode] = useState(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      return "AGENDA";
    }
    return "MONTH";
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isNoticesCollapsed, setIsNoticesCollapsed] = useState(false);

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Clave de versión de avisos para forzar purga de avisos antiguos (como el de picnics) en todos los navegadores
  const NOTICES_SCHEMA_VERSION = "2026-09-30-v3";
  const NOTICES_PURGE_BEFORE = 1790800000000; // 30 de Septiembre de 2026

  const isNoticeObsolete = (n) => {
    if (!n) return true;
    const text = `${n.title || ''} ${n.content || ''} ${n.id || ''}`.toLowerCase();
    // Purgar explícitamente cualquier aviso de picnic antiguo o avisos anteriores a la fecha de purga
    if (text.includes("picnic")) return true;
    if (n.createdAt && n.createdAt < NOTICES_PURGE_BEFORE) return true;
    if (!n.createdAt) return true; // Avisos antiguos sin timestamp de creación
    return false;
  };

  const getInitialNotices = () => {
    try {
      // Si la versión local es anterior a la actual, limpiar automáticamente el almacenamiento local
      const savedVersion = localStorage.getItem("sb_notices_version");
      if (savedVersion !== NOTICES_SCHEMA_VERSION) {
        localStorage.removeItem("sb_school_notices");
        localStorage.removeItem("sb_deleted_notice_ids");
        localStorage.setItem("sb_notices_version", NOTICES_SCHEMA_VERSION);
        return INITIAL_NOTICES.filter(n => !isNoticeObsolete(n));
      }

      const deletedIds = JSON.parse(localStorage.getItem("sb_deleted_notice_ids") || "[]");
      const saved = localStorage.getItem("sb_school_notices");
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(n => !deletedIds.includes(n.id) && !isNoticeObsolete(n));
          if (valid.length !== parsed.length) {
            localStorage.setItem("sb_school_notices", JSON.stringify(valid));
          }
          return valid;
        }
      }
      return INITIAL_NOTICES.filter(n => !deletedIds.includes(n.id) && !isNoticeObsolete(n));
    } catch (e) {
      return [];
    }
  };

  const [notices, setNotices] = useState(() => getInitialNotices());

  const [customBookmarks, setCustomBookmarks] = useState(() => {
    const saved = localStorage.getItem("sb_teacher_bookmarks");
    return saved ? JSON.parse(saved) : INITIAL_BOOKMARKS;
  });
  const [isAddBookmarkOpen, setIsAddBookmarkOpen] = useState(false);
  const [bmTitle, setBmTitle] = useState("");
  const [bmUrl, setBmUrl] = useState("");

  const [pendingAppModal, setPendingAppModal] = useState(null);
  const [dismissedUrgentId, setDismissedUrgentId] = useState(null);
  const [isPwaModalOpen, setIsPwaModalOpen] = useState(false);

  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isPinAuthenticated, setIsPinAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [showPinPassword, setShowPinPassword] = useState(false);
  const [pinError, setPinError] = useState("");
  const [formError, setFormError] = useState("");
  const [toastMessage, setToastMessage] = useState(null);
  const [logoClicks, setLogoClicks] = useState(0);
  const [smartAlertsEnabled, setSmartAlertsEnabled] = useState(() => {
    try { return localStorage.getItem("sb_smart_alerts_enabled") === "true"; } catch { return false; }
  });
  const notifiedSlotsRef = React.useRef(new Set());
  const [radarStageFilter, setRadarStageFilter] = useState("all");
  const [onlyMyStageFilter, setOnlyMyStageFilter] = useState(false);

  // Hash criptográfico SHA-256: la clave en texto plano NUNCA reside en el código
  const ADMIN_PIN_HASH = "409dbe6c27ffcbbdf28f41b920b91d22ded884bf0122b3b2bdbd78bdaee2b2c4";

  const verifyAdminPin = async (input) => {
    if (!input || typeof input !== "string") return false;
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(input.trim());
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      return hashHex === ADMIN_PIN_HASH;
    } catch (err) {
      return false;
    }
  };

  const [textSize, setTextSize] = useState(() => {
    return localStorage.getItem("sb_text_size") || "normal";
  });

  const [isHighContrast, setIsHighContrast] = useState(() => {
    return localStorage.getItem("sb_high_contrast") === "true";
  });

  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newPriority, setNewPriority] = useState("urgent");
  const [newAuthor, setNewAuthor] = useState("Dirección / Equipo Directivo");
  const [newExpiryDays, setNewExpiryDays] = useState("never");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [newLinkText, setNewLinkText] = useState("");

  // ESTADOS PROGRAMACIÓN SEMANAL DEL CLAUSTRO
  const getInitialWeeklyPlans = () => {
    try {
      const savedStr = localStorage.getItem("sb_weekly_plans");
      if (!savedStr) {
        localStorage.setItem("sb_weekly_plans", JSON.stringify(INITIAL_WEEKLY_PLANS));
        return INITIAL_WEEKLY_PLANS;
      }
      const saved = JSON.parse(savedStr);
      if (!Array.isArray(saved) || saved.length === 0) {
        localStorage.setItem("sb_weekly_plans", JSON.stringify(INITIAL_WEEKLY_PLANS));
        return INITIAL_WEEKLY_PLANS;
      }
      // Priorizar siempre las semanas oficiales definidas en el código y mantener planes personalizados
      const initialIds = new Set(INITIAL_WEEKLY_PLANS.map(p => p.id));
      const customPlans = saved.filter(p => !initialIds.has(p.id));
      const merged = [...INITIAL_WEEKLY_PLANS, ...customPlans];
      merged.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      localStorage.setItem("sb_weekly_plans", JSON.stringify(merged));
      return merged;
    } catch (e) {
      return INITIAL_WEEKLY_PLANS;
    }
  };

  const [weeklyPlans, setWeeklyPlans] = useState(() => getInitialWeeklyPlans());
  const [selectedWeekId, setSelectedWeekId] = useState(() => {
    const list = getInitialWeeklyPlans();
    const current = list.find(w => w.isCurrent);
    return current ? current.id : (list[0] ? list[0].id : "");
  });
  const [isWeeklyPlanModalOpen, setIsWeeklyPlanModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [isEmailViewExpanded, setIsEmailViewExpanded] = useState(false);
  const [isEmailEditorialMode, setIsEmailEditorialMode] = useState(true);
  const [isPreferencesDropdownOpen, setIsPreferencesDropdownOpen] = useState(false);
  const [mobileDayTab, setMobileDayTab] = useState(() => {
    const d = new Date().getDay(); // 0 Sun, 1 Mon ... 5 Fri
    return (d >= 1 && d <= 5) ? d - 1 : 0;
  });

  // ACCESOS RÁPIDOS BENTO & FAVORITOS DE PORTADA (TOP 6 APPS ESCOLARES)
  const FAVORITES_SCHEMA_VERSION = "2026-12-27-top6-apps";
  const DEFAULT_FAVORITES = [
    "actas-evaluacion",
    "comedor",
    "orientacion-sb",
    "incidencias",
    "recogida-infantil",
    "alumnos-extraescolares"
  ];
  const [favoriteAppIds, setFavoriteAppIds] = useState(() => {
    try {
      const savedVersion = localStorage.getItem("sb_favorites_version");
      if (savedVersion !== FAVORITES_SCHEMA_VERSION) {
        localStorage.setItem("sb_favorite_apps", JSON.stringify(DEFAULT_FAVORITES));
        localStorage.setItem("sb_favorites_version", FAVORITES_SCHEMA_VERSION);
        return DEFAULT_FAVORITES;
      }
      const saved = localStorage.getItem("sb_favorite_apps");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_FAVORITES;
  });
  const [isQuickLaunchOpen, setIsQuickLaunchOpen] = useState(() => {
    return localStorage.getItem("sb_quick_launch_closed") !== "true";
  });

  const toggleFavoriteApp = (appId, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setFavoriteAppIds(prev => {
      const exists = prev.includes(appId);
      const next = exists ? prev.filter(id => id !== appId) : [...prev, appId];
      localStorage.setItem("sb_favorite_apps", JSON.stringify(next));
      setToastMessage(exists ? "⭐ Eliminado de Accesos Rápidos" : "⭐ Añadido a Accesos Rápidos");
      setTimeout(() => setToastMessage(null), 2000);
      return next;
    });
  };

  // KIT DE AULA INTERACTIVO (TEMPORIZADOR, SEMÁFORO, SORTEO, EQUIPOS, NOTAS DOCENTES)
  const [isClassroomKitOpen, setIsClassroomKitOpen] = useState(false);
  const [isKitFullscreen, setIsKitFullscreen] = useState(false);
  const [activeKitTab, setActiveKitTab] = useState("timer"); // "timer" | "traffic" | "random" | "notes" | "dua"
  const [teamSize, setTeamSize] = useState(4);
  const [generatedTeams, setGeneratedTeams] = useState([]);
  const [duaSelectedCat, setDuaSelectedCat] = useState("all");
  const [duaActivePrompt, setDuaActivePrompt] = useState(DUA_PROMPTS[0]);
  const [duaVariables, setDuaVariables] = useState({});
  const [isDuaCopied, setIsDuaCopied] = useState(false);

  // 1. Temporizador de Aula
  const [timerTotalSeconds, setTimerTotalSeconds] = useState(300); // 5 min default
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(300);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSoundEnabled, setTimerSoundEnabled] = useState(true);

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setTimerSecondsLeft(prev => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          if (timerSoundEnabled) playTimerChime();
          setToastMessage("⏰ ¡Tiempo de aula completado!");
          setTimeout(() => setToastMessage(null), 4000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSoundEnabled]);

  const startTimerPreset = (minutes) => {
    const secs = minutes * 60;
    setTimerTotalSeconds(secs);
    setTimerSecondsLeft(secs);
    setIsTimerRunning(true);
  };

  // 2. Semáforo de Ambiente / Ruido en Aula
  const [trafficMode, setTrafficMode] = useState("work"); // "silence" | "whisper" | "work" | "tidy"

  // 3. Sorteo Aleatorio de Alumnos
  const [studentCount, setStudentCount] = useState(() => {
    return Number(localStorage.getItem("sb_class_student_count")) || 25;
  });
  const [pickedStudent, setPickedStudent] = useState(null);
  const [pickedHistory, setPickedHistory] = useState([]);
  const [isRollingStudent, setIsRollingStudent] = useState(false);

  const handlePickRandomStudent = () => {
    const max = Math.max(2, Math.min(60, Number(studentCount) || 25));
    localStorage.setItem("sb_class_student_count", String(max));
    const allNums = Array.from({ length: max }, (_, i) => i + 1);
    let available = allNums.filter(n => !pickedHistory.includes(n));
    if (available.length === 0) {
      available = allNums;
      setPickedHistory([]);
    }
    setIsRollingStudent(true);
    let ticks = 0;
    const rollInterval = setInterval(() => {
      ticks++;
      const temp = allNums[Math.floor(Math.random() * allNums.length)];
      setPickedStudent(temp);
      if (ticks >= 10) {
        clearInterval(rollInterval);
        const winner = available[Math.floor(Math.random() * available.length)];
        setPickedStudent(winner);
        setPickedHistory(prev => [...prev.filter(n => n <= max), winner]);
        setIsRollingStudent(false);
      }
    }, 55);
  };

  // 4. Bloc de Notas Rápidas y Tareas del Profesor
  const [teacherQuickNote, setTeacherQuickNote] = useState(() => {
    return localStorage.getItem("sb_teacher_quick_note") || "";
  });
  const [teacherTodos, setTeacherTodos] = useState(() => {
    try {
      const saved = localStorage.getItem("sb_teacher_todos");
      return saved ? JSON.parse(saved) : [
        { id: 1, text: "Revisar comunicados de familias en Educamos", done: false },
        { id: 2, text: "Pasar lista de comedor antes de las 09:30h", done: false }
      ];
    } catch (e) {
      return [];
    }
  });
  const [newTodoInput, setNewTodoInput] = useState("");

  useEffect(() => {
    localStorage.setItem("sb_teacher_quick_note", teacherQuickNote);
  }, [teacherQuickNote]);

  useEffect(() => {
    localStorage.setItem("sb_teacher_todos", JSON.stringify(teacherTodos));
  }, [teacherTodos]);

  const handleAddTeacherTodo = (e) => {
    e.preventDefault();
    if (!newTodoInput.trim()) return;
    setTeacherTodos(prev => [{ id: Date.now(), text: newTodoInput.trim(), done: false }, ...prev]);
    setNewTodoInput("");
  };

  // SAN BUENAVENTURA OS · IDENTIDAD GOOGLE WORKSPACE & MODO ESCRITORIO
  const [osUser, setOsUser] = useState(null);
  const [osViewMode, setOsViewMode] = useState('os');
  const [activeOsSpace, setActiveOsSpace] = useState('midia');
  const [radarSlotEl, setRadarSlotEl] = useState(null);
  const [aulaSlotEl, setAulaSlotEl] = useState(null);

  // CENTRO DE HORARIOS & RADAR DEL CENTRO EN TIEMPO REAL
  const [myTeacherId, setMyTeacherId] = useState(() => {
    return localStorage.getItem("sb_my_teacher_id") || "";
  });
  const [isScheduleCenterOpen, setIsScheduleCenterOpen] = useState(false);
  const [scheduleCenterTab, setScheduleCenterTab] = useState("radar");
  const [supportFilterTeacher, setSupportFilterTeacher] = useState("all"); // "radar" | "teacher" | "classroom"
  const [selectedRadarDay, setSelectedRadarDay] = useState(() => {
    const d = new Date().getDay();
    return d >= 1 && d <= 5 ? d - 1 : 0;
  });
  const [selectedRadarPeriod, setSelectedRadarPeriod] = useState(() => getLivePeriodId(new Date()));
  const [selectedViewTeacherId, setSelectedViewTeacherId] = useState(() => {
    return localStorage.getItem("sb_my_teacher_id") || "jos7";
  });
  const [asenjoScheduleTab, setAsenjoScheduleTab] = useState("matriz"); // "matriz" | "dias" | "alumnos" | "cuadricula"
  const [asenjoDayFilter, setAsenjoDayFilter] = useState("all"); // "all" | "0" | "1" | "2" | "3" | "4" 
  const [selectedViewClassroom, setSelectedViewClassroom] = useState("6ºEP-B");
  const [scheduleTeacherFilter, setScheduleTeacherFilter] = useState("");
  const [selectedInfantilPatioWeek, setSelectedInfantilPatioWeek] = useState(() => {
    const today = new Date();
    const d = today.getDate();
    // Buscar la semana del mes activo que contiene el día de hoy (o la más cercana si es fin de semana)
    const exactWeek = INFANTIL_PATIO_WEEKS_NOVEMBER_2026.find(w =>
      w.days.some(day => day.date === d)
    );
    if (exactWeek) return exactWeek.id;
    for (let i = INFANTIL_PATIO_WEEKS_NOVEMBER_2026.length - 1; i >= 0; i--) {
      const w = INFANTIL_PATIO_WEEKS_NOVEMBER_2026[i];
      const firstDate = w.days.map(x => x.date).find(Boolean);
      if (firstDate && d >= firstDate) return w.id;
    }
    return 1;
  });
  const [showInfantilPatioMonthGrid, setShowInfantilPatioMonthGrid] = useState(false);
  const [patioModalMonthOffset, setPatioModalMonthOffset] = useState(0);
  const [showPrimariaPatioGrid, setShowPrimariaPatioGrid] = useState(false);
  const [showOfrendaModal, setShowOfrendaModal] = useState(false);
  const [showRainProtocolModal, setShowRainProtocolModal] = useState(false);
  const [isProtocolsMenuOpen, setIsProtocolsMenuOpen] = useState(false);
  const [isWeeklyActionsOpen, setIsWeeklyActionsOpen] = useState(false);
  const [rainModeToday, setRainModeToday] = useState(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      return localStorage.getItem(`sb_rain_mode_${todayKey}`) === "1";
    } catch {
      return false;
    }
  });
  const toggleRainModeToday = () => {
    setRainModeToday((prev) => {
      const next = !prev;
      try {
        const todayKey = new Date().toISOString().slice(0, 10);
        if (next) {
          localStorage.setItem(`sb_rain_mode_${todayKey}`, "1");
        } else {
          localStorage.removeItem(`sb_rain_mode_${todayKey}`);
        }
      } catch {
        // Ignore storage errors in restricted environments
      }
      return next;
    });
  };
  const [ofrendaDayFilter, setOfrendaDayFilter] = useState("all"); // "all" | "nov6" | "nov10"
  const [ofrendaStageFilter, setOfrendaStageFilter] = useState("all"); // "all" | "Infantil" | "1-3" | "4-6"
  const [ofrendaSearchQuery, setOfrendaSearchQuery] = useState("");

  const handleSelectMyTeacherProfile = (teacherId) => {
    setMyTeacherId(teacherId);
    if (teacherId) {
      localStorage.setItem("sb_my_teacher_id", teacherId);
      setSelectedViewTeacherId(teacherId);
      const tObj = SCHOOL_TEACHERS.find(t => t.id === teacherId);
      setToastMessage(`👨‍🏫 Perfil fijado: ${tObj ? tObj.name : teacherId}`);
    } else {
      localStorage.removeItem("sb_my_teacher_id");
      setToastMessage("Perfil docente desvinculado");
    }
    setTimeout(() => setToastMessage(null), 2800);
  };

  // Formulario Programación Semanal
  const [planWeekTitle, setPlanWeekTitle] = useState("");
  const [planSummary, setPlanSummary] = useState("");
  const [planAuthor, setPlanAuthor] = useState("Dirección & Jefatura de Estudios");
  const [planLunes, setPlanLunes] = useState("");
  const [planMartes, setPlanMartes] = useState("");
  const [planMiercoles, setPlanMiercoles] = useState("");
  const [planJueves, setPlanJueves] = useState("");
  const [planViernes, setPlanViernes] = useState("");
  const [planGeneralNotes, setPlanGeneralNotes] = useState("");
  const [planFullEmail, setPlanFullEmail] = useState("");
  const [planIsCurrent, setPlanIsCurrent] = useState(true);

  useEffect(() => {
    localStorage.setItem("sb_theme_mode", themeMode);
    if (themeMode === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem("sb_text_size", textSize);
    document.documentElement.classList.remove("text-size-normal", "text-size-large", "text-size-xl");
    document.documentElement.classList.add(`text-size-${textSize}`);
  }, [textSize]);

  useEffect(() => {
    localStorage.setItem("sb_high_contrast", isHighContrast);
    if (isHighContrast) {
      document.documentElement.classList.add("high-contrast");
    } else {
      document.documentElement.classList.remove("high-contrast");
    }
  }, [isHighContrast]);

  useEffect(() => {
    localStorage.setItem("sb_school_notices", JSON.stringify(notices));
  }, [notices]);

  useEffect(() => {
    localStorage.setItem("sb_teacher_bookmarks", JSON.stringify(customBookmarks));
  }, [customBookmarks]);

  const handleGenerateTeams = () => {
    const max = Math.max(2, Math.min(60, Number(studentCount) || 25));
    const size = Math.max(2, Math.min(10, Number(teamSize) || 4));
    localStorage.setItem("sb_class_student_count", String(max));
    const nums = Array.from({ length: max }, (_, i) => i + 1);
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = nums[i];
      nums[i] = nums[j];
      nums[j] = tmp;
    }
    const numTeams = Math.ceil(max / size);
    const teams = Array.from({ length: numTeams }, () => []);
    nums.forEach((n, idx) => {
      teams[idx % numTeams].push(n);
    });
    setGeneratedTeams(teams.map(t => t.sort((a, b) => a - b)));
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsCommandPaletteOpen(false);
        setIsPreferencesDropdownOpen(false);
        setIsProtocolsMenuOpen(false);
        setIsWeeklyActionsOpen(false);
        setIsAdminOpen(false);
        setShowOfrendaModal(false);
        setShowRainProtocolModal(false);
        setIsWeeklyPlanModalOpen(false);
        setPendingAppModal(null);
        setIsPwaModalOpen(false);
        setIsAddBookmarkOpen(false);
        setIsRiddleOpen(false);
        setIsClassroomKitOpen(false);
        setIsScheduleCenterOpen(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsClassroomKitOpen(prev => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setIsScheduleCenterOpen(prev => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'c') {
        window.open("https://comedor-san-buenaventura.vercel.app/", "_blank");
      } else if (e.altKey && e.key.toLowerCase() === 'e') {
        window.open("https://sanbuenaventura-hmc-madrid.educamos.com/", "_blank");
      } else if (e.altKey && e.key.toLowerCase() === 'n') {
        window.open("https://www.snapp.care/login", "_blank");
      } else if (e.altKey && e.key.toLowerCase() === 'i') {
        window.open("https://incidencias-colegio-1wx3.vercel.app/", "_blank");
      } else if (e.altKey && e.key.toLowerCase() === 'd') {
        window.open("https://gestion-dispositivos-three.vercel.app/#view-calendar", "_blank");
      } else if (e.altKey && e.key.toLowerCase() === 'o') {
        window.open("https://orientacion.vercel.app/", "_blank");
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAddBookmark = (e) => {
    e.preventDefault();
    if (!bmTitle.trim() || !bmUrl.trim()) return;

    let formattedUrl = bmUrl.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    const newBm = {
      id: Date.now(),
      title: bmTitle.trim(),
      url: formattedUrl,
      icon: "Bookmark"
    };

    const updatedBookmarks = [...customBookmarks, newBm];
    setCustomBookmarks(updatedBookmarks);
    localStorage.setItem("sb_teacher_bookmarks", JSON.stringify(updatedBookmarks));
    setBmTitle("");
    setBmUrl("");
    setIsAddBookmarkOpen(false);
    setToastMessage("📌 Marcador guardado correctamente");
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDeleteBookmark = (id) => {
    const updatedBookmarks = customBookmarks.filter(b => b.id !== id);
    setCustomBookmarks(updatedBookmarks);
    localStorage.setItem("sb_teacher_bookmarks", JSON.stringify(updatedBookmarks));
  };

  const handleExportBookmarks = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(customBookmarks));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "mis_marcadores_san_buenaventura.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const FIREBASE_DB_URL = "https://avengers-6a-cbbcc-default-rtdb.europe-west1.firebasedatabase.app/portal_docente_avisos";
  const [cloudStatus, setCloudStatus] = useState("checking");

  const fetchCloudNotices = async () => {
    try {
      const res = await fetch(`${FIREBASE_DB_URL}.json`);
      if (!res.ok) {
        setCloudStatus("unauthorized");
        return;
      }
      const data = await res.json();
      setCloudStatus("connected");
      if (data) {
        const deletedIds = JSON.parse(localStorage.getItem("sb_deleted_notice_ids") || "[]");
        const list = (Array.isArray(data)
          ? data.filter(Boolean)
          : Object.entries(data).map(([key, val]) => ({ ...val, id: key })))
          .filter(n => !deletedIds.includes(n.id) && !isNoticeObsolete(n));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setNotices(list);
        localStorage.setItem("sb_school_notices", JSON.stringify(list));
      }
    } catch (err) {
      setCloudStatus("offline");
    }
  };

  const FIREBASE_PLANS_URL = "https://avengers-6a-cbbcc-default-rtdb.europe-west1.firebasedatabase.app/portal_docente_programaciones_semanales";

  const fetchCloudWeeklyPlans = async () => {
    try {
      const res = await fetch(`${FIREBASE_PLANS_URL}.json`);
      if (!res.ok) return;
      const data = await res.json();
      if (data) {
        const list = Array.isArray(data)
          ? data.filter(Boolean)
          : Object.entries(data).map(([key, val]) => ({ ...val, id: key }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setWeeklyPlans(list);
        localStorage.setItem("sb_weekly_plans", JSON.stringify(list));
        if (!list.some(w => w.id === selectedWeekId)) {
          const current = list.find(w => w.isCurrent);
          setSelectedWeekId(current ? current.id : (list[0] ? list[0].id : ""));
        }
      }
    } catch (err) {}
  };

  useEffect(() => {
    fetchCloudNotices();
    fetchCloudWeeklyPlans();
    
    // Revalidación inteligente: al volver a la pestaña o cambiar visibilidad
    const handleRevalidate = () => {
      if (document.visibilityState === 'visible') {
        fetchCloudNotices();
        fetchCloudWeeklyPlans();
      }
    };

    window.addEventListener('focus', handleRevalidate);
    document.addEventListener('visibilitychange', handleRevalidate);

    // Fallback pasivo de 3 minutos (180.000 ms) en lugar de 20s
    const fallbackInterval = setInterval(() => {
      handleRevalidate();
    }, 180000);

    return () => {
      window.removeEventListener('focus', handleRevalidate);
      document.removeEventListener('visibilitychange', handleRevalidate);
      clearInterval(fallbackInterval);
    };
  }, []);

  const handleOpenCreatePlan = () => {
    setEditingPlanId(null);
    setPlanWeekTitle(`Semana del ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`);
    setPlanSummary("");
    setPlanAuthor("Dirección & Jefatura de Estudios");
    setPlanLunes("");
    setPlanMartes("");
    setPlanMiercoles("");
    setPlanJueves("");
    setPlanViernes("");
    setPlanGeneralNotes("");
    setPlanFullEmail("");
    setPlanIsCurrent(true);
    setPinError("");
    setIsWeeklyPlanModalOpen(true);
  };

  const handleEditPlan = (plan) => {
    setEditingPlanId(plan.id);
    setPlanWeekTitle(plan.weekTitle || "");
    setPlanSummary(plan.summary || "");
    setPlanAuthor(plan.author || "Dirección & Jefatura de Estudios");
    
    const getDayItems = (dayName) => {
      const d = plan.days?.find(item => item.day.toLowerCase().includes(dayName.toLowerCase()));
      return d?.items ? d.items.join("\n") : "";
    };

    setPlanLunes(getDayItems("Lunes"));
    setPlanMartes(getDayItems("Martes"));
    setPlanMiercoles(getDayItems("Miércoles") || getDayItems("Miercoles"));
    setPlanJueves(getDayItems("Jueves"));
    setPlanViernes(getDayItems("Viernes"));
    setPlanGeneralNotes(plan.generalNotes || "");
    setPlanFullEmail(plan.fullEmailText || "");
    setPlanIsCurrent(!!plan.isCurrent);
    setPinError("");
    setIsWeeklyPlanModalOpen(true);
  };

  const handleAutoGenerateEmail = () => {
    let text = `Estimados compañeros y compañeras:\n\nOs compartimos la planificación para la ${planWeekTitle || "semana"}:\n\n`;
    if (planSummary) text += `📌 ${planSummary}\n\n`;
    const formatDay = (name, val) => {
      if (!val || !val.trim()) return `• ${name}: Sin eventos especiales.\n`;
      const lines = val.split("\n").map(l => l.trim()).filter(Boolean);
      return `• ${name}:\n` + lines.map(l => `  - ${l}`).join("\n") + "\n";
    };
    text += formatDay("Lunes", planLunes);
    text += formatDay("Martes", planMartes);
    text += formatDay("Miércoles", planMiercoles);
    text += formatDay("Jueves", planJueves);
    text += formatDay("Viernes", planViernes);
    if (planGeneralNotes) text += `\n⚠️ Recordatorios: ${planGeneralNotes}\n`;
    text += `\n¡Mucho ánimo y buen trabajo a todos!`;
    setPlanFullEmail(text);
  };

  const handleSmartParseEmail = () => {
    if (!planFullEmail || !planFullEmail.trim()) {
      setToastMessage("⚠️ Primero pega el texto del correo semanal abajo para extraer los días");
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    const blocks = planFullEmail.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
    const buckets = {
      lunes: [],
      martes: [],
      miercoles: [],
      jueves: [],
      viernes: [],
      notes: []
    };

    const summarizeBlock = (block) => {
      const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) return "";
      const first = lines[0];
      const isHeading = first.length <= 75 && (first === first.toUpperCase() || first.includes("–") || first.includes("-") || !first.endsWith("."));
      if (isHeading && lines.length > 1) {
        const rest = lines.slice(1).join(" ");
        const firstSentence = rest.split(/(?<=[.!?])\s+/)[0] || rest;
        return `📌 ${first}: ${firstSentence.slice(0, 180)}`;
      }
      const firstSentence = block.replace(/\n+/g, " ").split(/(?<=[.!?])\s+/)[0];
      return firstSentence.slice(0, 180);
    };

    blocks.forEach(block => {
      const lower = block.toLowerCase();
      // Ignorar saludos iniciales cortos o reflexión final del Evangelio
      if (/^(hola a todos|buenos d[ií]as|estimados compa|un abrazo|feliz semana)/i.test(block) && block.length < 180) {
        return;
      }
      if (/evangelio|mirada franciscana|jes[uú]s de nazaret/i.test(block)) {
        return;
      }

      const summaryLine = summarizeBlock(block);
      if (!summaryLine) return;

      let matchedDay = false;
      if (/\blunes\b/i.test(lower)) { buckets.lunes.push(summaryLine); matchedDay = true; }
      if (/\bmartes\b/i.test(lower)) { buckets.martes.push(summaryLine); matchedDay = true; }
      if (/\bmi[eé]rcoles\b/i.test(lower)) { buckets.miercoles.push(summaryLine); matchedDay = true; }
      if (/\bjueves\b/i.test(lower)) { buckets.jueves.push(summaryLine); matchedDay = true; }
      if (/\bviernes\b/i.test(lower)) { buckets.viernes.push(summaryLine); matchedDay = true; }

      if (!matchedDay && block.length > 35) {
        buckets.notes.push(summaryLine.replace(/^📌\s*/, ""));
      }
    });

    if (buckets.lunes.length > 0) setPlanLunes(buckets.lunes.join("\n"));
    if (buckets.martes.length > 0) setPlanMartes(buckets.martes.join("\n"));
    if (buckets.miercoles.length > 0) setPlanMiercoles(buckets.miercoles.join("\n"));
    if (buckets.jueves.length > 0) setPlanJueves(buckets.jueves.join("\n"));
    if (buckets.viernes.length > 0) setPlanViernes(buckets.viernes.join("\n"));

    if (buckets.notes.length > 0 && !planGeneralNotes.trim()) {
      setPlanGeneralNotes(buckets.notes.slice(0, 3).join(" · "));
    }
    if (!planSummary.trim()) {
      const allExtracted = [
        ...buckets.lunes,
        ...buckets.martes,
        ...buckets.miercoles,
        ...buckets.jueves,
        ...buckets.viernes,
        ...buckets.notes
      ].map(s => s.replace(/^📌\s*/, "").split(":")[0]);
      if (allExtracted.length > 0) {
        setPlanSummary(allExtracted.slice(0, 4).join(", ") + ".");
      }
    }

    setToastMessage("🪄 Días, notas y resumen extraídos automáticamente del correo");
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleSaveWeeklyPlan = (e) => {
    e.preventDefault();
    if (!planWeekTitle.trim()) return;

    const parseLines = (text) => text.split("\n").map(l => l.trim()).filter(Boolean);

    // Extraer números de día si el título dice "del X al Y de Mes"
    let dayDates = ["Lun", "Mar", "Mié", "Jue", "Vie"];
    const rangeMatch = planWeekTitle.match(/del\s+(\d{1,2})\s+al\s+(\d{1,2})\s+de\s+([a-záéíóú]+)/i);
    if (rangeMatch) {
      const startDay = parseInt(rangeMatch[1], 10);
      const monthShort = rangeMatch[3].slice(0, 3).replace(/^./, c => c.toUpperCase());
      dayDates = [0, 1, 2, 3, 4].map(offset => `${startDay + offset} ${monthShort}`);
    }

    const days = [
      { day: "Lunes", date: dayDates[0], items: parseLines(planLunes) },
      { day: "Martes", date: dayDates[1], items: parseLines(planMartes) },
      { day: "Miércoles", date: dayDates[2], items: parseLines(planMiercoles) },
      { day: "Jueves", date: dayDates[3], items: parseLines(planJueves) },
      { day: "Viernes", date: dayDates[4], items: parseLines(planViernes) }
    ];

    const planId = editingPlanId || `plan_${Date.now()}`;
    const newPlan = {
      id: planId,
      weekTitle: planWeekTitle.trim(),
      summary: planSummary.trim(),
      author: planAuthor.trim() || "Dirección & Jefatura de Estudios",
      publishedAt: new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
      isCurrent: planIsCurrent,
      days,
      generalNotes: planGeneralNotes.trim(),
      fullEmailText: planFullEmail.trim(),
      createdAt: Date.now()
    };

    let updatedList = [];
    if (editingPlanId) {
      updatedList = weeklyPlans.map(p => p.id === editingPlanId ? newPlan : (planIsCurrent ? { ...p, isCurrent: false } : p));
    } else {
      updatedList = [newPlan, ...weeklyPlans.map(p => planIsCurrent ? { ...p, isCurrent: false } : p)];
    }

    setWeeklyPlans(updatedList);
    setSelectedWeekId(planId);
    localStorage.setItem("sb_weekly_plans", JSON.stringify(updatedList));

    // Sincronizar mapa completo en Firebase para que las semanas antiguas desmarquen isCurrent en todos los dispositivos
    const plansMap = {};
    updatedList.forEach(p => {
      if (p && p.id) plansMap[p.id] = p;
    });

    fetch(`${FIREBASE_PLANS_URL}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(plansMap)
    }).catch(() => {});

    setIsWeeklyPlanModalOpen(false);
    setToastMessage("📋 Programación semanal guardada y sincronizada");
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDeleteWeeklyPlan = (planId) => {
    if (!isPinAuthenticated) {
      setIsAdminOpen(true);
      return;
    }
    if (!confirm("¿Seguro que deseas eliminar esta programación semanal del historial?")) return;
    const updatedList = weeklyPlans.filter(p => p.id !== planId);
    setWeeklyPlans(updatedList);
    localStorage.setItem("sb_weekly_plans", JSON.stringify(updatedList));
    if (selectedWeekId === planId) {
      setSelectedWeekId(updatedList[0] ? updatedList[0].id : "");
    }
    fetch(`${FIREBASE_PLANS_URL}/${planId}.json`, { method: "DELETE" }).catch(() => {});
    setToastMessage("🗑️ Programación eliminada");
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleCopyPlanText = (plan) => {
    if (!plan) return;
    let text = `📅 ${plan.weekTitle.toUpperCase()}\nPublicado por: ${plan.author}\n\n`;
    if (plan.summary) text += `📌 Resumen: ${plan.summary}\n\n`;
    plan.days?.forEach(d => {
      text += `🔹 ${d.day.toUpperCase()}:\n`;
      if (d.items?.length > 0) {
        d.items.forEach(it => text += `  • ${it}\n`);
      } else {
        text += `  • Sin eventos especiales\n`;
      }
      text += `\n`;
    });
    if (plan.generalNotes) text += `⚠️ Notas Generales:\n${plan.generalNotes}\n\n`;
    if (plan.fullEmailText) text += `✉️ Texto del Correo:\n${plan.fullEmailText}\n`;

    navigator.clipboard.writeText(text).then(() => {
      setToastMessage("📋 Programación copiada al portapapeles");
      setTimeout(() => setToastMessage(null), 3000);
    }).catch(() => {
      setToastMessage("📋 Selección de texto lista");
      setTimeout(() => setToastMessage(null), 2000);
    });
  };

  const handleCopyEmailToClipboard = () => {
    const plan = weeklyPlans.find(p => p.id === selectedWeekId) || weeklyPlans[0];
    if (!plan) return;
    const textToCopy = plan.fullEmailText || (
      `Estimados compañeros y compañeras:\n\n` +
      `Os compartimos la planificación para la ${plan.weekTitle}:\n\n` +
      (plan.summary ? `📌 ${plan.summary}\n\n` : "") +
      (plan.days || []).map(d => `• ${d.day}:\n` + (d.items && d.items.length > 0 ? d.items.map(it => `  - ${it}`).join("\n") : "  - Sin eventos especiales")).join("\n\n") +
      (plan.generalNotes ? `\n\n⚠️ ${plan.generalNotes}` : "") +
      `\n\n¡Mucho ánimo y buena semana a todos!`
    );

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        setToastMessage("✉️ Correo del claustro copiado al portapapeles");
        setTimeout(() => setToastMessage(null), 3000);
      }).catch(() => {
        setToastMessage("✉️ Correo listo");
        setTimeout(() => setToastMessage(null), 2000);
      });
    } else {
      setToastMessage("✉️ Correo listo");
      setTimeout(() => setToastMessage(null), 2000);
    }
  };

  const nowTs = Date.now();
  const activeNotices = notices.filter(n => !isNoticeObsolete(n) && (!n.expiresAt || n.expiresAt > nowTs));
  const urgentNotice = activeNotices.find(n => n.priority === "urgent" && n.id !== dismissedUrgentId);

  const [isRiddleOpen, setIsRiddleOpen] = useState(false);
  const [riddle1Answer, setRiddle1Answer] = useState("");
  const [riddle1Solved, setRiddle1Solved] = useState(false);
  const [riddle1Error, setRiddle1Error] = useState("");

  const [riddle2Answer, setRiddle2Answer] = useState("");
  const [riddle2Solved, setRiddle2Solved] = useState(false);
  const [riddle2Error, setRiddle2Error] = useState("");

  useEffect(() => {
    console.log("%c👑 El lider fue, es y será por siempre", "color: #f59e0b; font-size: 14px; font-weight: bold; background: #0f172a; padding: 6px 12px; border-radius: 8px; border: 1px solid #f59e0b;");
  }, []);

  const handleLogoClick = () => {
    const next = logoClicks + 1;
    if (next >= 5) {
      setIsRiddleOpen(true);
      setRiddle1Answer("");
      setRiddle1Solved(false);
      setRiddle1Error("");
      setRiddle2Answer("");
      setRiddle2Solved(false);
      setRiddle2Error("");
      setLogoClicks(0);
    } else {
      setLogoClicks(next);
    }
  };

  const handleRiddle1Submit = (e) => {
    e.preventDefault();
    const clean = riddle1Answer.trim().toLowerCase();
    if (clean.includes("lider") || clean.includes("líder") || clean.includes("jose")) {
      setRiddle1Solved(true);
      setRiddle1Error("");
    } else {
      setRiddle1Error("Respuesta incorrecta. El manuscrito sigue oculto.");
    }
  };

  const handleRiddle2Submit = (e) => {
    e.preventDefault();
    const clean = riddle2Answer.trim().toLowerCase();
    if (clean.includes("siempre") || clean.includes("eterno") || clean.includes("eternidad") || clean.includes("por siempre") || clean.includes("para siempre")) {
      setRiddle2Solved(true);
      setRiddle2Error("");
    } else {
      setRiddle2Error("Respuesta incorrecta. La llave de descifrado no encaja.");
    }
  };

  const handlePinSubmit = async (e) => {
    if (e) e.preventDefault();
    const isValid = await verifyAdminPin(pinInput);
    if (isValid) {
      setIsPinAuthenticated(true);
      setPinError("");
      setPinInput("");
      setToastMessage("🔓 Acceso de Administración concedido");
      setTimeout(() => setToastMessage(null), 2500);
    } else {
      setPinError("Contraseña incorrecta. Introduce la clave de Dirección.");
    }
  };

  const handleAddNotice = async (e) => {
    if (e) e.preventDefault();
    if (!isPinAuthenticated) {
      setFormError("Debes identificarte con la clave de administración.");
      return;
    }
    if (!newTitle.trim()) {
      setFormError("Por favor escribe el título del aviso.");
      return;
    }
    if (!newContent.trim()) {
      setFormError("Por favor escribe el contenido o detalle del aviso.");
      return;
    }
    setFormError("");

    let expiresAt = null;
    if (newExpiryDays === "today") {
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);
      expiresAt = endOfToday.getTime();
    } else if (newExpiryDays === "3days") {
      expiresAt = Date.now() + 3 * 24 * 60 * 60 * 1000;
    } else if (newExpiryDays === "7days") {
      expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
    }

    const noticeId = `notice_${Date.now()}`;
    const noticeObj = {
      id: noticeId,
      title: newTitle.trim(),
      content: newContent.trim(),
      priority: newPriority,
      author: newAuthor.trim() || "Dirección",
      linkUrl: newLinkUrl.trim() || undefined,
      linkText: newLinkText.trim() || undefined,
      date: `Hoy, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      createdAt: Date.now(),
      expiresAt
    };

    const updated = [noticeObj, ...notices];
    setNotices(updated);
    localStorage.setItem("sb_school_notices", JSON.stringify(updated));
    setNewTitle("");
    setNewContent("");
    setNewLinkUrl("");
    setNewLinkText("");
    setIsNoticesCollapsed(false);
    setDismissedUrgentId(null);
    setIsAdminOpen(false);

    try {
      const res = await fetch(`${FIREBASE_DB_URL}/${noticeId}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noticeObj)
      });
      if (res.ok) {
        setCloudStatus("connected");
        setToastMessage("📢 Aviso publicado en la nube para todo el colegio");
      } else {
        setToastMessage("📢 Aviso guardado localmente (configura las reglas de Firebase)");
      }
    } catch (err) {
      setToastMessage("📢 Aviso guardado localmente");
    }
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleDeleteNotice = async (id) => {
    const updated = notices.filter(n => n.id !== id);
    setNotices(updated);
    localStorage.setItem("sb_school_notices", JSON.stringify(updated));

    // Registrar ID en lista de eliminados permanentes
    try {
      const deletedIds = JSON.parse(localStorage.getItem("sb_deleted_notice_ids") || "[]");
      if (!deletedIds.includes(id)) {
        deletedIds.push(id);
        localStorage.setItem("sb_deleted_notice_ids", JSON.stringify(deletedIds));
      }
    } catch (e) {}

    try {
      await fetch(`${FIREBASE_DB_URL}/${id}.json`, {
        method: "DELETE"
      });
      setToastMessage("Aviso eliminado");
    } catch (err) {
      setToastMessage("Aviso eliminado");
    }
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleClearAllNotices = async () => {
    setNotices([]);
    localStorage.removeItem("sb_school_notices");
    localStorage.setItem("sb_notices_version", Date.now().toString());
    try {
      await fetch(`${FIREBASE_DB_URL}.json`, {
        method: "DELETE"
      });
    } catch (err) {}
    setToastMessage("🗑️ Todos los avisos han sido eliminados");
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleOsUserResolved = useCallback((resolved) => {
    setOsUser(resolved);
    if (resolved?.teacherId) {
      handleSelectMyTeacherProfile(resolved.teacherId);
    }
  }, []);

  const handleAppClick = (item, e) => {
    if (item.pendingUrl) {
      e.preventDefault();
      setPendingAppModal(item);
      return;
    }
    if (osUser?.accessToken && item.url) {
      const lowerUrl = item.url.toLowerCase();
      if (lowerUrl.includes('orientacion.vercel.app')) {
        e.preventDefault();
        launchSsoApp({ ssoAppId: 'orientacion', url: item.url }, osUser);
        return;
      }
      if (lowerUrl.includes('sanbuenactas.vercel.app')) {
        e.preventDefault();
        launchSsoApp({ ssoAppId: 'sanbuenactas', url: item.url }, osUser);
        return;
      }
    }
  };

  const allAppItems = SIDEBAR_SECTIONS.flatMap(s => s.items);
  const favoriteApps = favoriteAppIds
    .map(id => allAppItems.find(a => a.id === id))
    .filter(Boolean);

  const handleShareWhatsApp = (plan) => {
    if (!plan) return;
    let text = `🏫 *COLEGIO SAN BUENAVENTURA*\n📅 *${plan.weekTitle}*\n\n`;
    if (plan.summary) text += `📌 _${plan.summary}_\n\n`;
    (plan.days || []).forEach(d => {
      if (d.items && d.items.length > 0) {
        text += `*${d.day} (${d.date || ""}):*\n`;
        d.items.forEach(it => {
          const cleanItem = it.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1 ($2)");
          text += `• ${cleanItem}\n`;
        });
        text += `\n`;
      }
    });
    if (plan.generalNotes) text += `⚠️ *Recordatorios:* ${plan.generalNotes}\n\n`;
    text += `🔗 Portal Docente: https://portal-san-buenaventura.vercel.app/`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handlePrintWeeklyPlan = () => {
    window.print();
  };

  const qLower = searchQuery.trim().toLowerCase();
  const filteredSearchApps = allAppItems.filter(item => 
    item.title.toLowerCase().includes(qLower) ||
    item.subtitle.toLowerCase().includes(qLower)
  );
  const filteredSearchBookmarks = customBookmarks.filter(bm => 
    bm.title.toLowerCase().includes(qLower)
  );
  const filteredSearchPlans = qLower.length >= 2
    ? weeklyPlans.filter(wp => {
        const hay = `${wp.weekTitle || ""} ${wp.summary || ""} ${wp.generalNotes || ""} ${wp.fullEmailText || ""} ${(wp.days || []).map(d => (d.items || []).join(" ")).join(" ")}`.toLowerCase();
        return hay.includes(qLower);
      })
    : [];
  const filteredSearchTeachers = qLower.length >= 2
    ? SCHOOL_TEACHERS.filter(t =>
        t.name.toLowerCase().includes(qLower) ||
        t.dept.toLowerCase().includes(qLower)
      )
    : [];
  const all27Classrooms = [...INFANTIL_CLASSROOMS, ...PRIMARIA_CLASSROOMS];
  const filteredSearchClassrooms = qLower.length >= 1
    ? all27Classrooms.filter(c => c.toLowerCase().includes(qLower) || formatShortAula(c).toLowerCase().includes(qLower))
    : [];

  const quickActionsList = [
    {
      id: "qa-radar",
      title: "📡 Radar de 27 Aulas en Vivo (Alt+H)",
      subtitle: "Ver quién está disponible o qué asignatura hay en cada aula de Infantil y Primaria",
      action: () => { setScheduleCenterTab("radar"); setIsScheduleCenterOpen(true); }
    },
    {
      id: "qa-substitutions",
      title: "🔄 Generador Inteligente de Sustituciones y Salidas",
      subtitle: "Calcular sustituciones automáticas por ausencias o excursiones en segundos",
      action: () => { setScheduleCenterTab("substitutions"); setIsScheduleCenterOpen(true); }
    },
    {
      id: "qa-teacher-sched",
      title: "👨‍🏫 Cuadrantes Horarios de Profesores y Cursos",
      subtitle: "Consultar horario semanal de los 38 docentes y las 27 aulas de Infantil y Primaria",
      action: () => { setScheduleCenterTab("teacher"); setIsScheduleCenterOpen(true); }
    },
    {
      id: "qa-timer",
      title: "⏱️ Temporizador y Cronómetro de Aula",
      subtitle: "Cuenta atrás visual con aviso acústico para actividades",
      action: () => { setActiveKitTab("timer"); setIsClassroomKitOpen(true); }
    },
    {
      id: "qa-traffic",
      title: "🚦 Semáforo de Ambiente y Ruido",
      subtitle: "Modo visual proyectable (Silencio, Susurro, Equipo, Recogida)",
      action: () => { setActiveKitTab("traffic"); setIsClassroomKitOpen(true); }
    },
    {
      id: "qa-random",
      title: "🎲 Sorteo Aleatorio de Alumnos",
      subtitle: "Elegir número de lista al azar sin repeticiones",
      action: () => { setActiveKitTab("random"); setIsClassroomKitOpen(true); }
    },
    {
      id: "qa-notes",
      title: "📝 Mi Bloc de Notas y Tareas Rápidas",
      subtitle: "Post-it personal del profesor guardado en este navegador",
      action: () => { setActiveKitTab("notes"); setIsClassroomKitOpen(true); }
    },
    {
      id: "qa-theme",
      title: themeMode === "dark" ? "☀️ Cambiar a Modo Claro" : "🌙 Cambiar a Modo Oscuro",
      subtitle: "Alternar apariencia visual del portal",
      action: () => setThemeMode(themeMode === "dark" ? "light" : "dark")
    },
    {
      id: "qa-projector",
      title: "👁️ Alternar Modo Proyector (Alto Contraste)",
      subtitle: "Optimizar lectura para pizarras digitales en el aula",
      action: () => setIsHighContrast(prev => !prev)
    }
  ].filter(qa => !qLower || qa.title.toLowerCase().includes(qLower) || qa.subtitle.toLowerCase().includes(qLower));

  const isDark = themeMode === "dark";

  // Fecha y saludo dinámico personalizado
  const nowDateObj = new Date();
  const currentTime = nowDateObj;
  const currentHour = nowDateObj.getHours();
  const myTeacherObj = SCHOOL_TEACHERS.find(t => t.id === myTeacherId) || null;
  const myShortFirstName = myTeacherObj ? myTeacherObj.name.split(" ")[0] : "Claustro";
  const greetingText = currentHour < 14
    ? `☀️ Buenos días, ${myShortFirstName}`
    : currentHour < 20
    ? `🌤️ Buenas tardes, ${myShortFirstName}`
    : `🌙 Buenas noches, ${myShortFirstName}`;
  const formattedTodayDate = nowDateObj.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  const currentWeekdayIdx = nowDateObj.getDay() - 1; // 0 = Lunes ... 4 = Viernes
  const activeDayForSchedule = (currentWeekdayIdx >= 0 && currentWeekdayIdx <= 4) ? currentWeekdayIdx : 0;
  const livePeriodIdNow = getLivePeriodId(nowDateObj, myTeacherObj?.stage === "Infantil");

  const handleToggleSmartAlerts = async () => {
    const next = !smartAlertsEnabled;
    if (next && typeof Notification !== "undefined" && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch {}
    }
    setSmartAlertsEnabled(next);
    try { localStorage.setItem("sb_smart_alerts_enabled", next ? "true" : "false"); } catch {}
    setToastMessage(next
      ? (myTeacherObj ? "🔔 Alertas activadas: te avisaremos 5 min antes de cada clase o patio" : "🔔 Alertas activadas (elige tu perfil docente para avisos de clase/patio)")
      : "🔕 Alertas de clase y patio desactivadas"
    );
    setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    if (!smartAlertsEnabled || !myTeacherObj) return;
    const checkUpcomingAlert = () => {
      const now = new Date();
      const day = now.getDay();
      if (day === 0 || day === 6) return;
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const dayKey = String(day - 1);
      const dateStamp = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      const isInf = myTeacherObj.stage === "Infantil";

      const fireAlert = (slotKey, title, body) => {
        const fullKey = `${dateStamp}:${slotKey}`;
        if (notifiedSlotsRef.current.has(fullKey)) return;
        notifiedSlotsRef.current.add(fullKey);
        playTimerChime();
        setToastMessage(`🔔 ${title}: ${body}`);
        setTimeout(() => setToastMessage(null), 6000);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try { new Notification(title, { body }); } catch {}
        }
      };

      // Aviso de patio 5 min antes del recreo
      const patioStart = isInf ? 10 * 60 : 10 * 60 + 30;
      if (patioStart - nowMins > 0 && patioStart - nowMins <= 5) {
        const hasPatio = isInf
          ? getInfantilPatioInfo(myTeacherObj.id, now)?.hasDutyToday
          : Boolean(getPrimariaPatioInfo(myTeacherObj.id, now));
        if (hasPatio) {
          fireAlert("PATIO", "Turno de Patio en breve", `En ${patioStart - nowMins} min comienza tu vigilancia de patio.`);
        }
      }

      // Aviso de próxima clase 5 min antes
      const periodStarts = isInf
        ? [
            { id: "1H", start: 8 * 60 + 45 },
            { id: "2H", start: 9 * 60 + 30 },
            { id: "3H", start: 10 * 60 + 30 },
            { id: "4H", start: 11 * 60 + 15 },
            { id: "5H", start: 14 * 60 },
            { id: "6H", start: 15 * 60 }
          ]
        : [
            { id: "1H", start: 9 * 60 },
            { id: "2H", start: 9 * 60 + 45 },
            { id: "3H", start: 11 * 60 },
            { id: "4H", start: 11 * 60 + 45 },
            { id: "5H", start: 14 * 60 + 30 },
            { id: "6H", start: 15 * 60 + 15 }
          ];
      const todaySched = TEACHER_SCHEDULES[myTeacherObj.id]?.[dayKey] || {};
      for (let i = 0; i < periodStarts.length; i++) {
        const p = periodStarts[i];
        const diff = p.start - nowMins;
        if (diff > 0 && diff <= 5 && todaySched[p.id]) {
          const slot = todaySched[p.id];
          const [typeCode, rawAula, rawMat] = Array.isArray(slot) ? slot : ["L", slot.aula, slot.materia];
          if (typeCode === "L" || typeCode === "D") {
            const aula = rawAula && rawAula !== "Sin Aula" ? formatShortAula(rawAula) : "";
            const mat = rawMat ? formatShortSubject(rawMat) : (typeCode === "D" ? "Guardia / Apoyo" : "Clase");
            fireAlert(p.id, `Próxima sesión en ${diff} min`, [aula, mat].filter(Boolean).join(" · "));
          }
        }
      }
    };
    checkUpcomingAlert();
    const interval = setInterval(checkUpcomingAlert, 30000);
    return () => clearInterval(interval);
  }, [smartAlertsEnabled, myTeacherObj]);

  let activeCalendarSrc = "";
  const calBaseParams = `ctz=Europe%2FMadrid&mode=${calViewMode}&showTitle=0&showNav=1&showDate=1&showPrint=0&showTabs=0&showCalendars=0&showTz=0`;
  if (activeCalTab === "unificados") {
    activeCalendarSrc = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CALENDAR_ACTIVIDADES_ID)}&color=%234285F4&src=${encodeURIComponent(CALENDAR_SUSTITUCIONES_ID)}&color=%23E67C73&src=${encodeURIComponent(CALENDAR_SALON_ACTOS_ID)}&color=%239C27B0&${calBaseParams}`;
  } else if (activeCalTab === "actividades") {
    activeCalendarSrc = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CALENDAR_ACTIVIDADES_ID)}&color=%234285F4&${calBaseParams}`;
  } else if (activeCalTab === "salon") {
    activeCalendarSrc = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CALENDAR_SALON_ACTOS_ID)}&color=%239C27B0&${calBaseParams}`;
  } else {
    activeCalendarSrc = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CALENDAR_SUSTITUCIONES_ID)}&color=%23E67C73&${calBaseParams}`;
  }

  const calendarExternalUrl =
    activeCalTab === "actividades"
      ? `https://calendar.google.com/calendar/u/0/r?cid=${encodeURIComponent(CALENDAR_ACTIVIDADES_ID)}`
      : activeCalTab === "sustituciones"
      ? `https://calendar.google.com/calendar/u/0/r?cid=${encodeURIComponent(CALENDAR_SUSTITUCIONES_ID)}`
      : activeCalTab === "salon"
      ? `https://calendar.google.com/calendar/u/0/r?cid=${encodeURIComponent(CALENDAR_SALON_ACTOS_ID)}`
      : `https://calendar.google.com/calendar/u/0/r`;

  const isInlineRadar = osViewMode === 'os' && activeOsSpace === 'radar' && Boolean(radarSlotEl) && !isScheduleCenterOpen;
  const isInlineAula = osViewMode === 'os' && activeOsSpace === 'aula' && Boolean(aulaSlotEl) && !isClassroomKitOpen;

  return (
    <div className={`min-h-screen flex flex-col font-sans selection:bg-[#6D4C3D] selection:text-white transition-colors ${osViewMode === 'os' ? '' : 'bg-[#FAF9F7] dark:bg-[#070913] text-stone-900 dark:text-slate-100 pb-16 md:pb-0'}`}>
      {osViewMode === 'os' ? (
        <SanBuenaventuraOsDesktop
          myTeacherId={myTeacherId}
          onSelectTeacherId={handleSelectMyTeacherProfile}
          onUserResolved={handleOsUserResolved}
          activeCalendarSrc={activeCalendarSrc}
          activeCalTab={activeCalTab}
          onSelectCalTab={setActiveCalTab}
          calViewMode={calViewMode}
          onSelectCalViewMode={setCalViewMode}
          calendarExternalUrl={calendarExternalUrl}
          weeklyPlans={weeklyPlans}
          selectedWeekId={selectedWeekId}
          onSelectWeekId={setSelectedWeekId}
          renderEditorialEmailFn={renderEditorialEmail}
          onShareWhatsApp={handleShareWhatsApp}
          portalNotices={activeNotices}
          urgentNotice={urgentNotice}
          onOpenPortalAdmin={() => setIsAdminOpen(true)}
          activeDayForSchedule={activeDayForSchedule}
          currentWeekdayIdx={currentWeekdayIdx}
          livePeriodIdNow={livePeriodIdNow}
          rainModeToday={rainModeToday}
          onToggleRainMode={() => setRainModeToday((prev) => !prev)}
          onOpenRainProtocol={() => setShowRainProtocolModal(true)}
          getRainProtocolForTeacherFn={getRainProtocolForTeacher}
          onOpenInfantilPatios={() => setShowInfantilPatioMonthGrid(true)}
          onOpenPrimariaPatios={() => setShowPrimariaPatioGrid(true)}
          smartAlertsEnabled={smartAlertsEnabled}
          onToggleSmartAlerts={handleToggleSmartAlerts}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          activeSpace={activeOsSpace}
          onChangeSpace={setActiveOsSpace}
          onRadarSlotRef={setRadarSlotEl}
          onAulaSlotRef={setAulaSlotEl}
          onJumpToTeacherMatrix={(teacherId) => {
            if (teacherId) setSelectedViewTeacherId(teacherId);
            setScheduleCenterTab("teacher");
            setActiveOsSpace("radar");
          }}
          onJumpToSubstitutions={() => {
            setScheduleCenterTab("substitutions");
            setActiveOsSpace("radar");
          }}
          isDark={isDark}
          onToggleDark={() => setThemeMode(isDark ? "light" : "dark")}
          onSwitchToClassic={() => setOsViewMode('classic')}
        />
      ) : (
        <>
          <div className="bg-[#6D4C3D] text-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-semibold">Estás viendo el modo Portal Clásico</span>
            <button
              onClick={() => setOsViewMode('os')}
              className="px-3 py-1 rounded-lg bg-white text-[#6D4C3D] font-bold hover:bg-stone-100 transition cursor-pointer"
            >
              Volver a San Buenaventura OS
            </button>
          </div>
      {/* BANNER FLOTANTE DE ALERTA URGENTE */}
      {urgentNotice && (
        <div className="bg-gradient-to-r from-rose-600 via-rose-500 to-amber-600 dark:from-rose-950 dark:via-rose-900 dark:to-amber-950 border-b border-rose-300 dark:border-rose-500/40 text-white px-4 py-2.5 flex items-center justify-between text-xs shadow-xl relative z-40">
          <div className="flex items-center gap-2.5 max-w-4xl">
            <span className="p-1 rounded-lg bg-white/20 text-white flex-shrink-0 animate-bounce">
              <IconRenderer name="AlertTriangle" className="w-4 h-4" />
            </span>
            <div>
              <span className="font-extrabold uppercase tracking-wider text-white mr-2 text-[10px] bg-white/20 px-2 py-0.5 rounded">
                🚨 ALERTA URGENTE ({urgentNotice.author})
              </span>
              <span className="font-bold">{urgentNotice.title}: </span>
              <span className="text-rose-100 dark:text-slate-200">{urgentNotice.content}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {urgentNotice.linkUrl && (
              <a
                href={urgentNotice.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-rose-950 hover:bg-rose-50 font-black text-xs rounded-xl shadow-md transition whitespace-nowrap"
                title={urgentNotice.linkText || "Abrir enlace adjunto"}
              >
                <IconRenderer name="FileSpreadsheet" className="w-3.5 h-3.5 text-emerald-600" />
                <span>{urgentNotice.linkText || "Abrir Documento"}</span>
                <IconRenderer name="ExternalLink" className="w-3 h-3 opacity-60" />
              </a>
            )}
            <button
              onClick={() => setDismissedUrgentId(urgentNotice.id)}
              className="text-white hover:bg-white/20 text-xs px-2.5 py-1 bg-black/20 rounded-xl shrink-0 transition font-bold"
              title="Descartar aviso"
            >
              Entendido ✕
            </button>
          </div>
        </div>
      )}

      {/* HEADER SUPERIOR LIMPIO Y CONSOLIDADO (3 ZONAS) */}
      <header className="bg-white/95 dark:bg-slate-900/95 border-t-[3px] border-t-amber-800/85 dark:border-t-amber-600/80 border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-6 py-2.5 sticky top-0 z-30 backdrop-blur-xl shadow-sm transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          
          {/* ZONA 1: MARCA & IDENTIDAD */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-1.5 sm:p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl bg-slate-100 dark:bg-slate-800 md:hidden transition shrink-0"
              title="Abrir menú lateral"
              aria-label="Abrir menú de aplicaciones"
            >
              <IconRenderer name="Menu" className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button onClick={handleLogoClick} className="focus:outline-none transition transform active:scale-95 shrink-0" title="Colegio San Buenaventura">
                <GoogleTauFranciscanLogo className="w-10 h-10 sm:w-11 sm:h-11 drop-shadow-sm cursor-pointer shrink-0" />
              </button>
              <div className="shrink min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="font-extrabold text-sm sm:text-base md:text-lg text-stone-900 dark:text-white tracking-tight leading-none truncate">
                    San Buenaventura
                  </h1>
                  <span className="hidden lg:inline-flex text-[10px] font-bold bg-tau-soft text-tau px-2 py-0.5 rounded-md border border-tau uppercase tracking-wider">
                    Portal Docente
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block truncate">
                  Infantil y Primaria · Curso 2026/2027
                </p>
              </div>
            </div>
          </div>

          {/* ZONA CENTRAL: BARRA DE BÚSQUEDA OMNIBAR EN ESCRITORIO */}
          <div className="hidden md:flex items-center justify-center flex-1 max-w-md lg:max-w-xl min-w-0 px-2">
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-2 bg-stone-100/90 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-slate-200 rounded-2xl border border-stone-200/90 dark:border-slate-700/80 hover:border-[#6D4C3D]/45 text-xs transition-all shadow-2xs group cursor-pointer"
              title="Buscar profesores, las 27 aulas, aplicaciones, correos semanales o herramientas (Ctrl + K / ⌘K)"
            >
              <div className="flex items-center gap-2.5 min-w-0 truncate">
                <IconRenderer name="Search" className="w-4 h-4 text-tau group-hover:scale-110 transition-transform shrink-0" />
                <span className="truncate text-xs font-medium text-stone-500 dark:text-slate-400 group-hover:text-stone-800 dark:group-hover:text-slate-200">
                  Buscar profes, aulas (ej. 4 años B, 6ºEP-B), apps o circulares...
                </span>
              </div>
              <kbd className="bg-white dark:bg-slate-900 text-stone-500 dark:text-slate-400 font-mono text-[10px] font-bold px-2 py-0.5 rounded-lg border border-stone-200 dark:border-slate-700/90 shadow-2xs shrink-0">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* ACCIONES RÁPIDAS & ACCESIBILIDAD CONSOLIDADA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

            {/* PÍLDORA ACTIVA SI EL TEMPORIZADOR DE AULA ESTÁ EN MARCHA */}
            {isTimerRunning && (
              <button
                onClick={() => { setActiveKitTab("timer"); setIsClassroomKitOpen(true); }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-600 text-white font-mono text-xs font-extrabold shadow-md animate-pulse"
                title="Ver temporizador de aula en curso"
              >
                <IconRenderer name="Timer" className="w-3.5 h-3.5" />
                <span>
                  {Math.floor(timerSecondsLeft / 60)}:{String(timerSecondsLeft % 60).padStart(2, "0")}
                </span>
              </button>
            )}

            {/* BOTÓN HORARIOS, RADAR & SUSTITUCIONES (ACCIÓN PRINCIPAL TAU) */}
            <button
              onClick={() => {
                setSelectedRadarDay(activeDayForSchedule);
                setSelectedRadarPeriod(livePeriodIdNow);
                setIsScheduleCenterOpen(true);
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-tau text-white text-xs font-extrabold transition shadow-xs active:scale-95 cursor-pointer"
              title="Abrir Centro de Horarios, Radar 27 Aulas y Motor de Sustituciones (Alt+H)"
            >
              <IconRenderer name="Compass" className="w-3.5 h-3.5 text-amber-100 shrink-0" />
              <span className="hidden sm:inline">Horarios & Radar</span>
            </button>

            {/* ACCESO DIRECTO A MOTOR DE SUSTITUCIONES */}
            <button
              onClick={() => {
                setSelectedRadarDay(activeDayForSchedule);
                setScheduleCenterTab("substitutions");
                setIsScheduleCenterOpen(true);
              }}
              className="hidden md:flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-tau-soft hover:opacity-90 text-tau border border-tau text-xs font-extrabold transition active:scale-95 cursor-pointer"
              title="Abrir Generador Inteligente de Sustituciones y Salidas"
            >
              <IconRenderer name="RefreshCw" className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Sustituciones</span>
            </button>

            {/* BOTÓN KIT DE AULA INTERACTIVO (INCLUYE DUA, TEMPORIZADOR Y NOTAS) */}
            <button
              onClick={() => setIsClassroomKitOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-extrabold transition shadow-2xs active:scale-95"
              title="Abrir Kit de Aula: Temporizador, Semáforo de Ruido, Sorteo, Notas y Asistente DUA (Alt+K)"
            >
              <IconRenderer name="Zap" className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
              <span className="hidden lg:inline">Kit Aula</span>
              {teacherTodos.filter(t => !t.done).length > 0 && (
                <span className="hidden xl:inline-flex items-center justify-center px-1.5 py-0.2 text-[10px] rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-black">
                  {teacherTodos.filter(t => !t.done).length}
                </span>
              )}
            </button>

            {/* INTERRUPTOR RÁPIDO MODO LLUVIA HOY */}
            <button
              type="button"
              onClick={toggleRainModeToday}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-extrabold transition shadow-2xs active:scale-95 border cursor-pointer ${
                rainModeToday
                  ? "bg-sky-600 hover:bg-sky-500 text-white border-sky-400 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
              }`}
              title={rainModeToday ? "Modo Lluvia activo hoy (clic para desactivar)" : "Activar Modo Lluvia hoy: muestra tu patio cubierto y recogida en tu jornada"}
              aria-pressed={rainModeToday}
            >
              <span className="text-sm leading-none">🌧️</span>
              <span className="hidden xl:inline">{rainModeToday ? "Lluvia activa" : "Lluvia"}</span>
            </button>

            {/* MENÚ AGRUPADO DE PROTOCOLOS Y EVENTOS */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsProtocolsMenuOpen(prev => !prev);
                  setIsPreferencesDropdownOpen(false);
                }}
                className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-extrabold transition shadow-2xs active:scale-95 border cursor-pointer ${
                  isProtocolsMenuOpen
                    ? "bg-slate-800 text-white dark:bg-white dark:text-slate-900 border-slate-700 dark:border-slate-200"
                    : "bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                }`}
                title="Protocolos de centro y eventos (Lluvia, Ofrenda a la Almudena...)"
              >
                <span className="text-sm leading-none">📌</span>
                <span className="hidden lg:inline">Protocolos</span>
                {rainModeToday && (
                  <span className="w-2 h-2 rounded-full bg-sky-500 ring-2 ring-white dark:ring-slate-900" />
                )}
              </button>

              {isProtocolsMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 p-2 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-2xl shadow-2xl z-50 text-xs space-y-1 animate-fade-in">
                  <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                    Cuadrantes y Protocolos
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProtocolsMenuOpen(false);
                      setPatioModalMonthOffset(0);
                      setShowInfantilPatioMonthGrid(true);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-tau-soft text-stone-800 dark:text-slate-100 font-bold transition text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span>🛝</span>
                      <span>Patios Educación Infantil</span>
                    </span>
                    <span className="text-[10px] text-stone-400">↗</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProtocolsMenuOpen(false);
                      setShowPrimariaPatioGrid(true);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-tau-soft text-stone-800 dark:text-slate-100 font-bold transition text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span>🛝</span>
                      <span>Patios y Filas Primaria</span>
                    </span>
                    <span className="text-[10px] text-stone-400">↗</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProtocolsMenuOpen(false);
                      setShowRainProtocolModal(true);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-sky-50 dark:hover:bg-sky-950/40 text-stone-800 dark:text-slate-100 font-bold transition text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span>🌧️</span>
                      <span>Protocolo de Lluvia</span>
                    </span>
                    <span className="text-[10px] text-stone-400">↗</span>
                  </button>
                  <div className="border-t border-stone-100 dark:border-slate-800 my-1 pt-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        toggleRainModeToday();
                        setIsProtocolsMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-700 dark:text-slate-300 font-semibold transition text-left cursor-pointer"
                    >
                      <span>Modo Lluvia hoy</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        rainModeToday
                          ? "bg-sky-600 text-white"
                          : "bg-stone-200 dark:bg-slate-700 text-stone-600 dark:text-slate-300"
                      }`}>
                        {rainModeToday ? "ON" : "OFF"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProtocolsMenuOpen(false);
                        setShowOfrendaModal(true);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-400 dark:text-slate-500 font-medium text-[11px] transition text-left cursor-pointer"
                    >
                      <span>📁 Histórico: Ofrenda Almudena</span>
                      <span className="text-[10px]">↗</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* BOTÓN BUSCADOR COMPACTO (SOLO MÓVIL) */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="md:hidden flex items-center justify-center p-2 bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold transition shadow-sm"
              title="Buscar aplicaciones o sitios"
              aria-label="Buscar"
            >
              <IconRenderer name="Search" className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
            </button>

            {/* MENÚ FLOTANTE DE PREFERENCIAS & ACCESIBILIDAD */}
            <div className="relative">
              <button
                onClick={() => setIsPreferencesDropdownOpen(!isPreferencesDropdownOpen)}
                className={`p-2 rounded-xl flex items-center justify-center transition border shadow-sm ${
                  isHighContrast || textSize !== "normal"
                    ? "bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/40"
                    : "bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700"
                }`}
                title="Preferencias de visualización y accesibilidad"
                aria-label="Preferencias de visualización y accesibilidad"
              >
                <IconRenderer name="SlidersHorizontal" className="w-4 h-4" />
              </button>

              {isPreferencesDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl z-50 text-xs space-y-3 animate-slide-up">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="font-extrabold text-slate-900 dark:text-white">Accesibilidad & Pantalla</span>
                    <button 
                      onClick={() => setIsPreferencesDropdownOpen(false)}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Tamaño de Letra */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                      Tamaño de Letra
                    </label>
                    <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                      <button
                        onClick={() => { setTextSize("normal"); setToastMessage("Tamaño Estándar"); setTimeout(() => setToastMessage(null), 2000); }}
                        className={`py-1 rounded-lg font-bold text-[11px] transition ${textSize === "normal" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-600 dark:text-slate-400"}`}
                      >
                        100%
                      </button>
                      <button
                        onClick={() => { setTextSize("large"); setToastMessage("Tamaño Grande (+15%)"); setTimeout(() => setToastMessage(null), 2000); }}
                        className={`py-1 rounded-lg font-bold text-[11px] transition ${textSize === "large" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-600 dark:text-slate-400"}`}
                      >
                        +15%
                      </button>
                      <button
                        onClick={() => { setTextSize("xl"); setToastMessage("Tamaño Extra Grande (+30%)"); setTimeout(() => setToastMessage(null), 2000); }}
                        className={`py-1 rounded-lg font-bold text-[11px] transition ${textSize === "xl" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-600 dark:text-slate-400"}`}
                      >
                        +30%
                      </button>
                    </div>
                  </div>

                  {/* Opciones de Visualización */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => {
                        const nextHc = !isHighContrast;
                        setIsHighContrast(nextHc);
                        setToastMessage(nextHc ? "👁️ Alto Contraste Activado" : "Contraste Estándar");
                        setTimeout(() => setToastMessage(null), 2000);
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-800 dark:text-slate-200"
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <IconRenderer name="Eye" className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Modo Proyector (WCAG)</span>
                      </span>
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isHighContrast ? "bg-indigo-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400"}`}>
                        {isHighContrast ? "ACTIVO" : "OFF"}
                      </span>
                    </button>

                    <button
                      onClick={() => setThemeMode(isDark ? "light" : "dark")}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-800 dark:text-slate-200"
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <IconRenderer name={isDark ? "Sun" : "Moon"} className="w-3.5 h-3.5 text-amber-500" />
                        <span>Tema de Color</span>
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {isDark ? "🌙 Oscuro" : "☀️ Claro"}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setIsPreferencesDropdownOpen(false);
                        setIsPwaModalOpen(true);
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-indigo-50/60 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition text-indigo-900 dark:text-indigo-200"
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <IconRenderer name="Download" className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Instalar Aplicación</span>
                      </span>
                      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">PWA</span>
                    </button>

                    <button
                      onClick={() => {
                        localStorage.removeItem("sb_weekly_plans");
                        localStorage.removeItem("sb_school_notices");
                        localStorage.removeItem("sb_deleted_notice_ids");
                        localStorage.setItem("sb_notices_version", "2026-09-30-v3");
                        if ('caches' in window) {
                          caches.keys().then((names) => {
                            names.forEach((name) => caches.delete(name));
                          });
                        }
                        setToastMessage("🔄 Actualizando a la última versión...");
                        setTimeout(() => {
                          window.location.reload(true);
                        }, 400);
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition text-emerald-900 dark:text-emerald-200 border border-emerald-200/60 dark:border-emerald-500/30"
                      title="Forzar actualización y limpiar caché local"
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <IconRenderer name="RefreshCw" className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Recargar última versión</span>
                      </span>
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-200 dark:bg-emerald-600 text-emerald-900 dark:text-white">v5</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* BOTÓN ADMIN DIRECCIÓN */}
            <button
              onClick={() => { setIsAdminOpen(true); setFormError(""); }}
              className="p-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 transition shadow-sm"
              title="Panel de Administración y Avisos de Dirección"
              aria-label="Panel de Administración"
            >
              <IconRenderer name="Lock" className="w-4 h-4" />
            </button>

          </div>

        </div>
      </header>

      {/* MAIN BODY WITH SIDEBAR (LEFT) + CONTENT (RIGHT) */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row min-w-0">
        
        {/* BACKDROP PARA MÓVIL AL ABRIR LA BARRA LATERAL */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden animate-fade-in"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* SIDEBAR ADAPTATIVA (DRAWER EN MÓVIL, COLUMNA FIJA EN PC) */}
        <aside className={`bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4 shrink-0 transition-all border-r border-slate-200 dark:border-slate-800 ${
          isSidebarOpen
            ? 'fixed inset-y-0 left-0 z-50 w-4/5 max-w-xs shadow-2xl overflow-y-auto block'
            : 'hidden md:block'
        } ${isSidebarCollapsed ? 'md:w-20' : 'md:w-72'}`}>
          
          {/* CABECERA DE LA BARRA LATERAL EN MÓVIL */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800 md:hidden">
            <div className="flex items-center gap-2">
              <IconRenderer name="LayoutGrid" className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Menú & Marcadores</span>
            </div>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              ✕ Cerrar
            </button>
          </div>

          {/* CONTROLES DE COLAPSO EN PC */}
          <div className="hidden md:flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
            {!isSidebarCollapsed && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-300">Navegación & Apps</span>
            )}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg bg-slate-100 dark:bg-slate-800 ml-auto"
              title={isSidebarCollapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
            >
              <IconRenderer name={isSidebarCollapsed ? "PanelLeftOpen" : "PanelLeftClose"} className="w-4 h-4" />
            </button>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between mb-2 px-2">
              {!isSidebarCollapsed && (
                <div className="flex items-center gap-2">
                  <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                    📌 Mis Marcadores
                  </h3>
                  <button
                    onClick={handleExportBookmarks}
                    className="text-[9px] text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300"
                    title="Exportar copia de seguridad"
                  >
                    💾 Guardar
                  </button>
                </div>
              )}
              <button
                onClick={() => setIsAddBookmarkOpen(true)}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
                title="Añadir enlace propio"
              >
                + Añadir
              </button>
            </div>

            <div className="space-y-1">
              {customBookmarks.map(bm => (
                <div key={bm.id} className="group relative flex items-center justify-between">
                  <a
                    href={bm.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 flex items-center justify-between p-2 rounded-xl border border-indigo-200 dark:border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-500/5 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/80 dark:hover:bg-indigo-500/10"
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <IconRenderer name="Bookmark" className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
                      {!isSidebarCollapsed && (
                        <span className="text-xs font-semibold truncate leading-snug">{bm.title}</span>
                      )}
                    </div>
                    {!isSidebarCollapsed && <IconRenderer name="ExternalLink" className="w-3 h-3 text-indigo-500 dark:text-indigo-400" />}
                  </a>
                  {!isSidebarCollapsed && (
                    <button
                      onClick={() => handleDeleteBookmark(bm.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-rose-500 hover:text-rose-700 ml-1 text-xs"
                      title="Eliminar marcador"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            {SIDEBAR_SECTIONS.map((sec, i) => (
              <div key={i}>
                {!isSidebarCollapsed && (
                  <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-400 mb-2 px-2">
                    {sec.title}
                  </h3>
                )}
                <div className="space-y-1">
                  {sec.items.map(item => {
                    const isFav = favoriteAppIds.includes(item.id);
                    return (
                      <div key={item.id} className="group relative flex items-center">
                        <a
                          href={item.url}
                          target={item.pendingUrl ? "_self" : "_blank"}
                          rel="noreferrer"
                          onClick={(e) => handleAppClick(item, e)}
                          title={isSidebarCollapsed ? item.title : (item.pendingUrl ? "Enlace en preparación" : "")}
                          className={`flex-1 flex items-center justify-between p-2.5 rounded-xl border border-transparent transition hover:translate-x-0.5 min-w-0 ${
                            item.isHero 
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-bold' 
                              : (item.pendingUrl ? 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-dashed border-slate-300 dark:border-slate-700/80 hover:border-slate-400' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80')
                          }`}
                        >
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center border text-xs shrink-0 ${item.color}`}>
                              <IconRenderer name={item.icon} className="w-3.5 h-3.5" />
                            </div>
                            {!isSidebarCollapsed && (
                              <div className="overflow-hidden">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-semibold block truncate leading-snug">{item.title}</span>
                                  {(item.pendingUrl || item.isNew) && (
                                    <span className="text-[9px] bg-tau text-white font-extrabold px-1.5 py-0.2 rounded shrink-0">
                                      NUEVA
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">{item.subtitle}</span>
                              </div>
                            )}
                          </div>
                          {!isSidebarCollapsed && (
                            <div className="flex items-center gap-1 shrink-0">
                              {item.shortcut && (
                                <span className="text-[9px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded font-mono font-bold border border-slate-300 dark:border-slate-700 hidden sm:inline">
                                  {item.shortcut}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => toggleFavoriteApp(item.id, e)}
                                className={`p-1 rounded-lg transition ${
                                  isFav
                                    ? "text-amber-500 opacity-100"
                                    : "text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 hover:text-amber-500"
                                }`}
                                title={isFav ? "Quitar de Accesos Rápidos" : "Fijar en Accesos Rápidos"}
                              >
                                <IconRenderer name="Star" className="w-3.5 h-3.5" fill={isFav ? "currentColor" : "none"} />
                              </button>
                            </div>
                          )}
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-28 sm:pb-8 space-y-5 overflow-y-auto">
          <SanBuenaventuraOsBar
            onUserResolved={handleOsUserResolved}
            darkMode={isDark}
          />
          
          {/* 1. CABECERA COCKPIT DIARIO + HORARIO EN VIVO + ACCESOS RÁPIDOS BENTO */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-stone-200/90 dark:border-slate-800 border-t-2 border-t-[#6D4C3D]/60 shadow-2xs transition-all space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-extrabold text-base sm:text-lg text-stone-900 dark:text-white tracking-tight">
                    {greetingText}
                  </h2>
                  <span className="text-[11px] font-bold text-tau bg-tau-soft border border-tau px-2.5 py-0.5 rounded-full capitalize">
                    📅 {formattedTodayDate}
                  </span>

                  {/* Selector Rápido de Perfil Docente */}
                  <div className="inline-flex items-center gap-1.5 bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    <span>👨‍🏫</span>
                    <select
                      value={myTeacherId}
                      onChange={(e) => handleSelectMyTeacherProfile(e.target.value)}
                      className="bg-transparent outline-none cursor-pointer font-bold max-w-[180px] sm:max-w-[210px] truncate"
                      title="Elige tu nombre para ver tu horario de hoy en directo"
                    >
                      <option value="" className="dark:bg-slate-900">Elegir mi horario docente...</option>
                      <optgroup label="👶 Educación Infantil" className="dark:bg-slate-900 font-bold text-emerald-600 dark:text-emerald-400">
                        {SCHOOL_TEACHERS.filter(t => t.stage === "Infantil").map(t => (
                          <option key={t.id} value={t.id} className="dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                            {t.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🎒 Educación Primaria" className="dark:bg-slate-900 font-bold text-indigo-600 dark:text-indigo-400">
                        {SCHOOL_TEACHERS.filter(t => t.stage !== "Infantil").map(t => (
                          <option key={t.id} value={t.id} className="dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                            {t.name}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Panel central de Infantil y Primaria · Pulsa <kbd className="px-1.5 py-0.2 bg-slate-100 dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-700 font-mono text-[10px]">⭐</kbd> en el menú para personalizar tus accesos directos
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <MondayCountdownPill />
                <PeriodBellTracker
                  onOpenClassroomKit={() => {
                    setSelectedRadarDay(activeDayForSchedule);
                    setSelectedRadarPeriod(livePeriodIdNow);
                    setIsScheduleCenterOpen(true);
                  }}
                />
                <button
                  type="button"
                  onClick={handleToggleSmartAlerts}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    smartAlertsEnabled
                      ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40"
                      : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                  title={smartAlertsEnabled ? "Alertas activadas (aviso 5 min antes de clase y patio)" : "Activar avisos 5 min antes de tu próxima clase o turno de patio"}
                >
                  <IconRenderer name={smartAlertsEnabled ? "BellRing" : "Bell"} className={`w-3.5 h-3.5 ${smartAlertsEnabled ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"}`} />
                  <span className="hidden sm:inline">{smartAlertsEnabled ? "Alertas ON" : "Alertas"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isQuickLaunchOpen;
                    setIsQuickLaunchOpen(next);
                    localStorage.setItem("sb_quick_launch_closed", next ? "false" : "true");
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
                  title={isQuickLaunchOpen ? "Ocultar tarjetas de acceso rápido" : "Mostrar tarjetas de acceso rápido"}
                >
                  <IconRenderer name="LayoutGrid" className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="hidden sm:inline">{isQuickLaunchOpen ? "Ocultar Accesos" : "Accesos Rápidos"}</span>
                  <IconRenderer name={isQuickLaunchOpen ? "ChevronUp" : "ChevronDown"} className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* RESUMEN INTELIGENTE DE HOY (EXTRAÍDO DE LA SEMANA ACTIVA) */}
            <TodaySchoolBrief
              currentPlan={weeklyPlans.find(p => p.isCurrent) || weeklyPlans[0]}
              onJumpToWeekly={() => {
                document.getElementById("programacion-semanal")?.scrollIntoView({ behavior: "smooth" });
              }}
              onOpenCircular={() => {
                const activePlan = weeklyPlans.find(p => p.isCurrent) || weeklyPlans[0];
                if (activePlan) setSelectedWeekId(activePlan.id);
                setIsEmailViewExpanded(true);
                setTimeout(() => {
                  document.getElementById("programacion-semanal")?.scrollIntoView({ behavior: "smooth" });
                }, 80);
              }}
            />

            {/* DISPOSICIÓN EN 2 COLUMNAS EQUILIBRADAS EN ESCRITORIO */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className={isQuickLaunchOpen && favoriteApps.length > 0 ? "xl:col-span-8 space-y-3 min-w-0" : "xl:col-span-12 space-y-3 min-w-0"}>
                {/* WIDGET INTELIGENTE: EN DIRECTO / PRÓXIMA SESIÓN DOCENTE (PROPUESTA 1) */}
                <LiveTeacherNextClassBanner
              myTeacherObj={myTeacherObj}
              activeDayForSchedule={activeDayForSchedule}
              currentWeekdayIdx={currentWeekdayIdx}
              onOpenSchedule={() => {
                if (myTeacherObj) {
                  setSelectedViewTeacherId(myTeacherObj.id);
                  setScheduleCenterTab("teacher");
                  setIsScheduleCenterOpen(true);
                }
              }}
              onOpenClassroomKit={() => {
                setActiveKitTab("timer");
                setIsClassroomKitOpen(true);
              }}
              onOpenDuaAssistant={() => {
                setActiveKitTab("dua");
                setIsClassroomKitOpen(true);
              }}
            />

            {/* TIRA EN VIVO DEL HORARIO DE HOY SI EL DOCENTE HA ELEGIDO SU PERFIL */}
            {myTeacherObj && (
              <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col gap-3">
                {/* Cabecera independiente a ancho completo con indicador sutil de patio */}
                <div className="flex items-center justify-between gap-2.5 flex-wrap pb-2 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <IconRenderer name="Clock" className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Tu jornada de hoy ({["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"][activeDayForSchedule]}):</span>
                    </span>
                    {(() => {
                      if (myTeacherObj?.id === "dasenjo") {
                        return (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 border border-amber-500 shadow-2xs">
                            🛝 Patio por pesado
                          </span>
                        );
                      }
                      if (myTeacherObj?.id === "mvazquez") {
                        return (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white border border-rose-600 shadow-2xs">
                            🛝 Patio por CULPA de Dani
                          </span>
                        );
                      }
                      if (myTeacherObj?.stage === "Infantil") {
                        const patio = getInfantilPatioInfo(myTeacherObj.id, nowDateObj);
                        if (patio.isInfantilTutor) {
                          return patio.hasDutyToday ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-2xs animate-pulse">
                              ⭐ ¡Hoy te toca Patio! (Turno {patio.teacherLetter})
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              🛝 Patio: Turno {patio.teacherLetter}
                            </span>
                          );
                        }
                      }
                      if (myTeacherObj?.stage !== "Infantil") {
                        const primPatio = getPrimariaPatioInfo(myTeacherObj.id, nowDateObj);
                        if (primPatio.hasPatioAssigned) {
                          return primPatio.hasDutyToday ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-2xs animate-pulse">
                              ⭐ ¡Hoy te toca Fila y Patio! ({primPatio.assignment.space})
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              🛝 Patio: {primPatio.assignment.dayName} ({primPatio.assignment.space})
                            </span>
                          );
                        }
                      }
                      return null;
                    })()}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedViewTeacherId(myTeacherObj.id);
                      setScheduleCenterTab("teacher");
                      setIsScheduleCenterOpen(true);
                    }}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Ver semana completa</span>
                    <span>→</span>
                  </button>
                </div>

                {rainModeToday && (() => {
                  const rainInfo = getRainProtocolForTeacher(myTeacherObj);
                  return (
                    <button
                      type="button"
                      onClick={() => setShowRainProtocolModal(true)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 border border-sky-200 dark:border-sky-800/70 text-[11px] text-sky-900 dark:text-sky-200 transition text-left cursor-pointer"
                      title="Ver protocolo completo de lluvia"
                    >
                      <span className="flex items-center gap-1.5 flex-wrap font-semibold">
                        <span>🌧️</span>
                        <span className="font-black">Modo Lluvia hoy:</span>
                        {rainInfo ? (
                          <span>
                            Recreo en <strong>{rainInfo.patio}</strong> · Recogida en <strong>{rainInfo.recogida}</strong>
                          </span>
                        ) : (
                          <span>Patios de recreo y recogidas de familias en zonas cubiertas</span>
                        )}
                      </span>
                      <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 shrink-0">
                        Ver distribución ↗
                      </span>
                    </button>
                  );
                })()}

                {myTeacherObj.id === "dasenjo" ? (() => {
                  const daySessions = DANIEL_ASENJO_CUSTOM_TIMETABLE[String(activeDayForSchedule)] || [];
                  const nowMins = nowDateObj.getHours() * 60 + nowDateObj.getMinutes();
                  const isTodayWeekday = currentWeekdayIdx >= 0 && currentWeekdayIdx <= 4 && currentWeekdayIdx === activeDayForSchedule;

                  return (
                    <div className="flex items-stretch gap-2 overflow-x-auto pb-1 scrollbar-thin flex-1 min-w-0">
                      {daySessions.map((ses, sIdx) => {
                        const [sH, sM] = ses.start.split(":").map(Number);
                        const [eH, eM] = ses.end.split(":").map(Number);
                        const sTotal = sH * 60 + sM;
                        const eTotal = eH * 60 + eM;
                        const isNow = isTodayWeekday && nowMins >= sTotal && nowMins < eTotal;

                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => {
                              setSelectedViewTeacherId(myTeacherObj.id);
                              setScheduleCenterTab("teacher");
                              setIsScheduleCenterOpen(true);
                            }}
                            className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between shrink-0 min-w-[155px] sm:min-w-[170px] max-w-[210px] ${
                              isNow
                                ? "ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-500/60 shadow-sm"
                                : "bg-white dark:bg-slate-900 border-indigo-200/80 dark:border-indigo-500/30 hover:border-indigo-400 hover:shadow-xs"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px] font-bold mb-1">
                              <span className="font-mono text-indigo-700 dark:text-indigo-300 font-black flex items-center gap-1">
                                ⏱️ {ses.time}
                              </span>
                              <span title={ses.aula} className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                ses.stage === "Infantil"
                                  ? "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
                                  : ses.stage === "Secundaria"
                                  ? "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                                  : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                              }`}>
                                {formatShortAula(ses.aula)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-black text-slate-900 dark:text-white truncate" title={ses.materia}>
                                {formatShortSubject(ses.materia)}
                              </span>
                              {isNow && (
                                <span className="animate-pulse inline-flex items-center px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[8px] font-black uppercase shrink-0">
                                  AHORA
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-1 pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-1" title={ses.students}>
                              <span className="shrink-0">👥</span>
                              <span className="truncate font-medium">{ses.studentsShort || ses.students}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })() : (() => {
                    const isInf = myTeacherObj?.stage === "Infantil";
                    const periodCols = (isInf ? SCHEDULE_PERIOD_COLUMNS_INFANTIL : SCHEDULE_PERIOD_COLUMNS).filter(c => !c.isBreak);

                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 w-full">
                        {periodCols.map((col, idx) => {
                          const pId = col.id;
                          const slot = TEACHER_SCHEDULES[myTeacherObj.id]?.[String(activeDayForSchedule)]?.[pId];
                          const isNow = currentWeekdayIdx >= 0 && currentWeekdayIdx <= 4 && livePeriodIdNow === pId;
                          const type = slot ? slot[0] : "N";
                          const aula = slot ? slot[1] : "";
                          const materia = slot ? slot[2] : "Libre / Comp.";

                          const supportList = (myTeacherObj && slot && slot[1])
                            ? getSupportForSession(activeDayForSchedule, pId, slot[1], myTeacherObj.id)
                            : [];

                          return (
                            <button
                              key={pId}
                              type="button"
                              onClick={() => {
                                setSelectedViewTeacherId(myTeacherObj.id);
                                setScheduleCenterTab("teacher");
                                setIsScheduleCenterOpen(true);
                              }}
                              className={`p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                                isNow
                                  ? "ring-2 ring-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/50 shadow-xs"
                                  : type === "L"
                                  ? "bg-white dark:bg-slate-900 border-indigo-200/80 dark:border-indigo-500/30"
                                  : type === "D"
                                  ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-500/30"
                                  : "bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800 opacity-75"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                                <span className="text-slate-500 dark:text-slate-400">
                                  {idx + 1}.ª Hora <span className="font-mono text-[9px] opacity-80">({col.shortTime})</span>
                                </span>
                                {aula ? (
                                  <span title={aula} className={`px-1.5 py-0.2 rounded font-extrabold text-[9px] text-white ${type === "D" ? "bg-emerald-600" : isInf ? "bg-emerald-600" : "bg-indigo-600"}`}>
                                    {formatShortAula(aula)}
                                  </span>
                                ) : type === "D" ? (
                                  <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white font-extrabold text-[9px]">
                                    APOYO
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-[11px] font-extrabold text-slate-900 dark:text-white truncate mt-0.5" title={materia}>
                                {type === "L" ? formatShortSubject(materia) : type === "D" ? (materia || "Disponible / Guardia") : "Sin clase lectiva"}
                              </div>
                              {supportList.length > 0 && (
                                <div
                                  className="text-[9.5px] font-bold text-amber-800 dark:text-amber-200 truncate flex items-center gap-1 mt-0.5 pt-0.5 border-t border-slate-100 dark:border-slate-800/80"
                                  title={`Apoyo en el aula: ${formatSupportText(supportList)}`}
                                >
                                  <span>🤝</span>
                                  <span className="truncate">{formatSupportText(supportList)}</span>
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedViewTeacherId(myTeacherObj.id);
                    setScheduleCenterTab("teacher");
                    setIsScheduleCenterOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-extrabold shrink-0 shadow-xs transition"
                >
                  <span>Mi Cuadrante</span>
                  <IconRenderer name="ArrowUpRight" className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
              </div>

            {/* BENTO GRID DE APLICACIONES FAVORITAS (COMPACTO EN 1 LÍNEA POR APP) */}
            {isQuickLaunchOpen && favoriteApps.length > 0 && (
              <div className="xl:col-span-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-1.5">
                {favoriteApps.map(app => (
                  <a
                    key={app.id}
                    href={app.url}
                    target="_blank"
                    rel="noreferrer"
                    title={app.subtitle ? `${app.title} · ${app.subtitle}` : app.title}
                    className="group px-2.5 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/45 hover:bg-indigo-50/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all flex items-center justify-between gap-2 min-w-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition-transform group-hover:scale-105 ${app.color}`}>
                        <IconRenderer name={app.icon} className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-bold text-[11px] text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 truncate">
                        {app.title}
                      </span>
                    </div>
                    <IconRenderer name="ArrowUpRight" className="w-3 h-3 text-slate-300 dark:text-slate-600 group-hover:text-indigo-500 shrink-0 transition-colors" />
                  </a>
                ))}
                </div>
              </div>
            )}
            </div>
          </section>

          {/* 2. TABLÓN DE AVISOS DEL DÍA (ULTRALIMPIO SI ESTÁ VACÍO) */}
          {activeNotices.length === 0 ? (
            <section className="bg-white/90 dark:bg-slate-900/80 rounded-2xl px-4 py-2.5 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="font-bold text-slate-800 dark:text-slate-200">Tablón de Avisos al día</span>
                <span className="hidden sm:inline text-slate-400">·</span>
                <span className="hidden sm:inline text-[11px]">No hay alertas puntuales activas en este momento</span>
              </div>
              <button
                onClick={() => { setIsAdminOpen(true); setFormError(""); }}
                className="flex items-center gap-1 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 px-2.5 py-1 rounded-xl border border-amber-200 dark:border-amber-500/30 font-bold transition"
              >
                <IconRenderer name="PlusCircle" className="w-3.5 h-3.5 shrink-0" />
                <span>+ Publicar Aviso</span>
              </button>
            </section>
          ) : (
            <section className="bg-white dark:bg-slate-900/90 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 sm:p-2 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 shrink-0">
                    <IconRenderer name="Bell" className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>Avisos del Día</span>
                      <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-slate-800 dark:text-amber-300 font-bold px-1.5 py-0.2 rounded-full border border-amber-200 dark:border-slate-700">
                        {activeNotices.length}
                      </span>
                    </h2>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">Información publicada por Dirección y Jefatura</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={() => setIsNoticesCollapsed(!isNoticesCollapsed)}
                    className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg transition"
                  >
                    <span>{isNoticesCollapsed ? "Mostrar" : "Plegar"}</span>
                    <IconRenderer name={isNoticesCollapsed ? "ChevronDown" : "ChevronUp"} className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => { setIsAdminOpen(true); setFormError(""); }}
                    className="flex items-center gap-1 text-xs text-amber-800 dark:text-amber-200 bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-500/40 font-bold transition shadow-sm whitespace-nowrap"
                  >
                    <IconRenderer name="PlusCircle" className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">+ Publicar Aviso</span>
                    <span className="sm:hidden font-bold">+ Aviso</span>
                  </button>
                </div>
              </div>

              {!isNoticesCollapsed && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                  {activeNotices.slice(0, 4).map(n => (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-2xl border transition relative ${
                        n.priority === 'urgent'
                          ? 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-200'
                          : (n.priority === 'important' ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-200' : 'bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-200')
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9px] uppercase font-bold tracking-wider mb-1 opacity-80">
                        <span>{n.author}</span>
                        <div className="flex items-center gap-1">
                          {n.expiresAt && <span className="text-[8px] bg-amber-100 text-amber-800 dark:bg-slate-900/80 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-500/30">⏳ Caduca pronto</span>}
                          <span>{n.date}</span>
                        </div>
                      </div>
                      <h3 className="font-bold text-xs text-slate-900 dark:text-white mb-0.5">{n.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{renderFormattedText(n.content)}</p>
                      {n.linkUrl && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center">
                          <a
                            href={n.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 transition shadow-xs group"
                          >
                            <IconRenderer name="FileSpreadsheet" className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
                            <span className="truncate">{n.linkText || "Ver Documento Adjunto"}</span>
                            <IconRenderer name="ExternalLink" className="w-3 h-3 opacity-60 ml-0.5 shrink-0" />
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 3. SECCIÓN PROGRAMACIÓN SEMANAL DEL CLAUSTRO */}
          <section id="programacion-semanal" className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors scroll-mt-20">
            {(() => {
              const currentSelectedPlan = weeklyPlans.find(p => p.id === selectedWeekId) || weeklyPlans[0];
              const weekdaysList = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
              const todayDayName = (currentWeekdayIdx >= 0 && currentWeekdayIdx <= 4) ? weekdaysList[currentWeekdayIdx] : null;
              const todayPlanData = (currentSelectedPlan?.isCurrent && todayDayName)
                ? currentSelectedPlan.days?.find(d => d.day.toLowerCase().includes(todayDayName.toLowerCase()))
                : null;

              return (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-stone-100 dark:border-slate-800/80 pb-3.5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 sm:p-2.5 rounded-2xl bg-tau-soft text-tau border border-tau shrink-0">
                        <IconRenderer name="ClipboardList" className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-display font-extrabold text-base sm:text-lg text-stone-900 dark:text-white">
                            Programación Semanal del Claustro
                          </h2>
                          {currentSelectedPlan?.isCurrent && (
                            <span className="text-[10px] bg-tau-soft text-tau font-extrabold px-2 py-0.5 rounded-full border border-tau">
                              Semana en Curso
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 dark:text-slate-400">Planificación sintética y circular de Dirección</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      {/* Filtro rápido Mi Etapa */}
                      {myTeacherObj && (
                        <button
                          type="button"
                          onClick={() => setOnlyMyStageFilter(prev => !prev)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                            onlyMyStageFilter
                              ? "bg-tau text-white border-transparent shadow-2xs"
                              : "bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:bg-stone-200"
                          }`}
                          title="Atenuar eventos exclusivos de otra etapa para enfocar los tuyos"
                        >
                          <IconRenderer name="Filter" className="w-3.5 h-3.5" />
                          <span>Mi etapa ({myTeacherObj.stage})</span>
                        </button>
                      )}

                      {/* Selector de Semanas Guardadas (Historial) */}
                      <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 max-w-[220px] sm:max-w-xs">
                        <IconRenderer name="History" className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <select
                          value={selectedWeekId}
                          onChange={(e) => setSelectedWeekId(e.target.value)}
                          className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer truncate w-full"
                          title="Seleccionar semana del historial"
                        >
                          {weeklyPlans.map(wp => (
                            <option key={wp.id} value={wp.id} className="dark:bg-slate-900">
                              {wp.weekTitle} {wp.isCurrent ? "🌟 (Actual)" : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Menú agrupado de acciones de la semana */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setIsWeeklyActionsOpen(prev => !prev)}
                          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                            isWeeklyActionsOpen
                              ? "bg-slate-800 text-white dark:bg-white dark:text-slate-900 border-slate-700 dark:border-slate-200"
                              : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                          }`}
                          title="Compartir, imprimir, copiar correo o editar semana"
                        >
                          <IconRenderer name="MoreVertical" className="w-3.5 h-3.5" />
                          <span>Acciones</span>
                        </button>

                        {isWeeklyActionsOpen && (
                          <div className="absolute right-0 mt-2 w-56 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-40 text-xs space-y-1 animate-slide-up">
                            {currentSelectedPlan && (
                              <button
                                type="button"
                                onClick={() => { setIsWeeklyActionsOpen(false); handleShareWhatsApp(currentSelectedPlan); }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-800 dark:text-slate-100 font-bold text-left cursor-pointer"
                              >
                                <IconRenderer name="Share2" className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Compartir por WhatsApp</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => { setIsWeeklyActionsOpen(false); handleCopyEmailToClipboard(); }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold text-left cursor-pointer"
                            >
                              <IconRenderer name="Mail" className="w-3.5 h-3.5 text-indigo-500" />
                              <span>Copiar Mail de Dirección</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => { setIsWeeklyActionsOpen(false); handlePrintWeeklyPlan(); }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold text-left cursor-pointer"
                            >
                              <IconRenderer name="Printer" className="w-3.5 h-3.5 text-slate-500" />
                              <span>Imprimir / PDF</span>
                            </button>
                            <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1 space-y-1">
                              {currentSelectedPlan && (
                                <button
                                  type="button"
                                  onClick={() => { setIsWeeklyActionsOpen(false); handleEditPlan(currentSelectedPlan); }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/30 text-slate-800 dark:text-slate-100 font-bold text-left cursor-pointer"
                                >
                                  <IconRenderer name="Edit3" className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Editar esta semana</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => { setIsWeeklyActionsOpen(false); handleOpenCreatePlan(); }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 font-extrabold text-left cursor-pointer"
                              >
                                <IconRenderer name="PlusCircle" className="w-3.5 h-3.5" />
                                <span>Publicar nueva semana</span>
                              </button>
                              {isPinAuthenticated && currentSelectedPlan && (
                                <button
                                  type="button"
                                  onClick={() => { setIsWeeklyActionsOpen(false); handleDeleteWeeklyPlan(currentSelectedPlan.id); }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 font-bold text-left cursor-pointer"
                                >
                                  <IconRenderer name="Trash2" className="w-3.5 h-3.5" />
                                  <span>Eliminar del historial</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {currentSelectedPlan ? (
                    <div className="space-y-3">
                      {/* Título breve de la semana */}
                      <div className="flex items-center justify-between gap-2 px-1">
                        <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 truncate">
                          {currentSelectedPlan.weekTitle}
                        </h3>
                      </div>

                      {/* Lista continua y compacta (Lunes a Viernes todo seguido, cada día con su color) */}
                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
                        {weekdaysList.map((dayName, idx) => {
                          const isTodayCard = Boolean(currentSelectedPlan.isCurrent && currentWeekdayIdx === idx);
                          const dayData = currentSelectedPlan.days?.find(d => d.day.toLowerCase().includes(dayName.toLowerCase())) || { day: dayName, date: "", items: [] };
                          const dayThemes = [
                            {
                              row: "bg-blue-50/50 dark:bg-blue-950/25 border-l-4 border-l-blue-500",
                              title: "text-blue-700 dark:text-blue-300",
                              badge: "bg-blue-600 text-white"
                            },
                            {
                              row: "bg-emerald-50/50 dark:bg-emerald-950/25 border-l-4 border-l-emerald-500",
                              title: "text-emerald-700 dark:text-emerald-300",
                              badge: "bg-emerald-600 text-white"
                            },
                            {
                              row: "bg-amber-50/50 dark:bg-amber-950/25 border-l-4 border-l-amber-500",
                              title: "text-amber-700 dark:text-amber-300",
                              badge: "bg-amber-600 text-white"
                            },
                            {
                              row: "bg-purple-50/50 dark:bg-purple-950/25 border-l-4 border-l-purple-500",
                              title: "text-purple-700 dark:text-purple-300",
                              badge: "bg-purple-600 text-white"
                            },
                            {
                              row: "bg-rose-50/50 dark:bg-rose-950/25 border-l-4 border-l-rose-500",
                              title: "text-rose-700 dark:text-rose-300",
                              badge: "bg-rose-600 text-white"
                            }
                          ];
                          const theme = dayThemes[idx] || dayThemes[0];

                          return (
                            <div
                              key={dayName}
                              className={`px-3 py-2.5 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4 transition ${theme.row} ${
                                isTodayCard ? "ring-1 ring-inset ring-indigo-400/50" : ""
                              }`}
                            >
                              <div className="sm:w-32 shrink-0 flex items-center gap-1.5">
                                <span className={`text-xs font-extrabold ${theme.title}`}>
                                  {dayName}
                                </span>
                                {dayData.date && (
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                    {dayData.date}
                                  </span>
                                )}
                                {isTodayCard && (
                                  <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-full uppercase tracking-wider ${theme.badge}`}>
                                    Hoy
                                  </span>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                {dayData.items && dayData.items.length > 0 ? (
                                  <ul className="space-y-1 text-xs text-stone-700 dark:text-slate-300">
                                    {dayData.items.map((item, iIdx) => {
                                      let isDimmed = false;
                                      if (onlyMyStageFilter && myTeacherObj) {
                                        const low = item.toLowerCase();
                                        const mentionsInf = /\binf\.|\binfantil\b|\b[345]\s*años|\b4–5\s*años|\boratorio\b/i.test(low);
                                        const mentionsPrim = /\b[1-6]\.º|\bprimaria\b|\bbeti jai\b|\bcross\b|\blifeteen\b|\bcambridge\b/i.test(low);
                                        if (myTeacherObj.stage === "Infantil" && mentionsPrim && !mentionsInf) isDimmed = true;
                                        if (myTeacherObj.stage !== "Infantil" && mentionsInf && !mentionsPrim) isDimmed = true;
                                      }
                                      return (
                                        <li
                                          key={iIdx}
                                          className={`leading-snug break-words transition-opacity ${
                                            isDimmed ? "opacity-35" : "opacity-100 font-medium"
                                          }`}
                                        >
                                          {renderFormattedText(item)}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                ) : (
                                  <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                                    Sin eventos especiales
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desplegable de Correo Original con Vista Editorial */}
                      {currentSelectedPlan.fullEmailText && (
                        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              onClick={() => setIsEmailViewExpanded(!isEmailViewExpanded)}
                              className="flex items-center gap-2 text-xs font-extrabold text-tau hover:opacity-90 bg-tau-soft px-3 py-1.5 rounded-xl border border-tau transition cursor-pointer"
                            >
                              <IconRenderer name="Mail" className="w-3.5 h-3.5" />
                              <span>{isEmailViewExpanded ? "Ocultar carta semanal del claustro" : "📖 Leer correo completo de la semana"}</span>
                              <IconRenderer name={isEmailViewExpanded ? "ChevronUp" : "ChevronDown"} className="w-3.5 h-3.5" />
                            </button>

                            {isEmailViewExpanded && (
                              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => setIsEmailEditorialMode(true)}
                                  className={`px-2.5 py-1 rounded-lg transition ${isEmailEditorialMode ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs" : "text-slate-500"}`}
                                >
                                  ✨ Lectura Editorial
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setIsEmailEditorialMode(false)}
                                  className={`px-2.5 py-1 rounded-lg transition ${!isEmailEditorialMode ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs" : "text-slate-500"}`}
                                >
                                  📄 Texto Original
                                </button>
                              </div>
                            )}
                          </div>

                          {isEmailViewExpanded && (
                            <div className="mt-3 p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800">
                              {isEmailEditorialMode ? (
                                renderEditorialEmail(currentSelectedPlan.fullEmailText)
                              ) : (
                                <div className="text-xs text-slate-700 dark:text-slate-300 font-mono whitespace-pre-wrap leading-relaxed">
                                  {renderFormattedText(currentSelectedPlan.fullEmailText)}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-xs">
                      No hay programaciones semanales registradas. Haz clic en <strong>+ Semana</strong> para publicar la primera.
                    </div>
                  )}
                </div>
              );
            })()}
          </section>

          {/* 4. CALENDARIO DE GOOGLE CON VISTA MENSUAL POR DEFECTO */}
          <section id="calendario-escolar" className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 border-t-2 border-t-teal-500/45 dark:border-t-teal-500/35 shadow-xs transition-colors scroll-mt-20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30 flex-shrink-0">
                  <IconRenderer name="Calendar" className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-extrabold text-base text-slate-900 dark:text-white whitespace-nowrap">
                      Calendario Escolar
                    </h2>
                    <a
                      href={
                        activeCalTab === "actividades"
                          ? `https://calendar.google.com/calendar/u/0/r?cid=${encodeURIComponent(CALENDAR_ACTIVIDADES_ID)}`
                          : activeCalTab === "sustituciones"
                          ? `https://calendar.google.com/calendar/u/0/r?cid=${encodeURIComponent(CALENDAR_SUSTITUCIONES_ID)}`
                          : activeCalTab === "salon"
                          ? `https://calendar.google.com/calendar/u/0/r?cid=${encodeURIComponent(CALENDAR_SALON_ACTOS_ID)}`
                          : `https://calendar.google.com/calendar/u/0/r`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 transition whitespace-nowrap"
                      title="Abrir en Google Calendar web o app"
                    >
                      <IconRenderer name="ExternalLink" className="w-3 h-3" />
                      <span>Abrir</span>
                    </a>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Infantil y Primaria · Actividades, Salón de Actos y Sustituciones</p>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                {/* Switcher Agenda / Mes / Semana */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700/60 flex-shrink-0">
                  <button
                    onClick={() => setCalViewMode("AGENDA")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] transition ${calViewMode === "AGENDA" ? "bg-white dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 font-extrabold shadow-sm" : "text-slate-600 dark:text-slate-400"}`}
                    title="Vista Lista / Agenda (Ideal para móvil)"
                  >
                    📋 Agenda
                  </button>
                  <button
                    onClick={() => setCalViewMode("MONTH")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] transition ${calViewMode === "MONTH" ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm" : "text-slate-600 dark:text-slate-400"}`}
                  >
                    📅 Mes
                  </button>
                  <button
                    onClick={() => setCalViewMode("WEEK")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] transition ${calViewMode === "WEEK" ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm" : "text-slate-600 dark:text-slate-400"}`}
                  >
                    📆 Sem
                  </button>
                </div>

                {/* Selector de Calendario */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700/60 flex-shrink-0">
                  <button
                    onClick={() => setActiveCalTab("unificados")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      activeCalTab === "unificados"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                    title="Ver Actividades, Salón de Actos y Sustituciones unificadas"
                  >
                    🗓️ Unificado
                  </button>
                  <button
                    onClick={() => setActiveCalTab("actividades")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      activeCalTab === "actividades"
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    🔵 Actividades
                  </button>
                  <button
                    onClick={() => setActiveCalTab("salon")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      activeCalTab === "salon"
                        ? "bg-purple-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                    title="Reservas del Salón de Actos (ensayos festivales, musical, talleres)"
                  >
                    🟣 Salón de Actos
                  </button>
                  <button
                    onClick={() => setActiveCalTab("sustituciones")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      activeCalTab === "sustituciones"
                        ? "bg-amber-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    🟠 Sustituciones
                  </button>
                </div>
              </div>
            </div>

            <div className="w-full h-[520px] sm:h-[680px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-inner">
              <iframe
                src={activeCalendarSrc}
                className="w-full h-full border-0 bg-white dark:bg-slate-950"
                title="Google Calendar San Buenaventura"
              />
            </div>
          </section>

        </main>

      </div>

      {/* BARRA DE NAVEGACIÓN INFERIOR MÓVIL OPTIMIZADA (TOP 5 APPS ESCOLARES) */}
      <div className="md:hidden fixed bottom-2.5 left-2 right-2 sm:left-4 sm:right-4 z-40 bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 ring-1 ring-black/5 dark:ring-white/5 backdrop-blur-xl px-1.5 pt-1.5 safe-area-bottom rounded-2xl flex items-center justify-around shadow-2xl">
        
        {/* 1. Comedor */}
        <a
          href="https://comedor-san-buenaventura.vercel.app/"
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-bold text-[9px] p-1 rounded-xl active:scale-95 transition"
          title="Pase de lista Comedor"
        >
          <IconRenderer name="Utensils" className="w-4 h-4" />
          <span>Comedor</span>
        </a>

        {/* 2. Orientación */}
        <a
          href="https://orientacion.vercel.app/"
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center gap-0.5 text-teal-600 dark:text-teal-400 font-bold text-[9px] p-1 rounded-xl active:scale-95 transition"
          title="Orientación Escolar & DUA"
        >
          <IconRenderer name="Brain" className="w-4 h-4" />
          <span>Orientación</span>
        </a>

        {/* 3. Incidencias & TIC */}
        <a
          href="https://incidencias-colegio-1wx3.vercel.app/"
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center gap-0.5 text-cyan-600 dark:text-cyan-400 font-bold text-[9px] p-1 rounded-xl active:scale-95 transition"
          title="Incidencias & TIC"
        >
          <IconRenderer name="Wrench" className="w-4 h-4" />
          <span>Incidencias</span>
        </a>

        {/* 4. Recogidas (Infantil) */}
        <a
          href="https://recogida-infantil.vercel.app/"
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold text-[9px] p-1 rounded-xl active:scale-95 transition"
          title="Recogida Infantil"
        >
          <IconRenderer name="UserCheck" className="w-4 h-4" />
          <span>Recogidas</span>
        </a>

        {/* 5. Horarios & Sustituciones */}
        <button
          type="button"
          onClick={() => {
            setSelectedRadarDay(activeDayForSchedule);
            setSelectedRadarPeriod(livePeriodIdNow);
            setIsScheduleCenterOpen(true);
          }}
          className="flex flex-col items-center gap-0.5 text-tau font-extrabold text-[9px] p-1 rounded-xl active:scale-95 transition cursor-pointer"
          title="Horarios, Radar y Sustituciones"
        >
          <IconRenderer name="Compass" className="w-4 h-4" />
          <span>Horarios</span>
        </button>

        {/* 6. Menú General */}
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="flex flex-col items-center gap-0.5 text-slate-600 dark:text-slate-400 font-bold text-[9px] p-1 rounded-xl active:scale-95 transition"
          title="Abrir Menú Completo de Aplicaciones"
        >
          <IconRenderer name="Menu" className="w-4 h-4" />
          <span>Menú</span>
        </button>

      </div>
        </>
      )}

      {/* MODAL O ESPACIO INLINE: RADAR EN TIEMPO REAL & VISOR DE HORARIOS DEL CENTRO */}
      {(isScheduleCenterOpen || isInlineRadar) && (() => {
        const node = (
        <div
          className={isInlineRadar ? "flex-1 min-h-0 flex flex-col w-full h-full overflow-hidden" : "fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md"}
          role={isInlineRadar ? "region" : "dialog"}
          aria-modal={isInlineRadar ? undefined : "true"}
          aria-label="Centro de Horarios y Radar en Tiempo Real"
          onClick={isInlineRadar ? undefined : () => setIsScheduleCenterOpen(false)}
        >
          <div
            className={isInlineRadar ? "w-full h-full flex-1 bg-white dark:bg-[#101013] overflow-hidden flex flex-col" : "w-full max-w-6xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera del Centro de Horarios */}
            <div className={`px-4 py-2.5 bg-white dark:bg-[#101013] border-b border-zinc-200/80 dark:border-white/[0.07] ${isInlineRadar ? "" : "border-t-[3px] border-t-[#6D4C3D]"} flex flex-wrap items-center justify-between gap-3`}>
              <div className="flex items-center gap-2.5">
                <h3 className="font-semibold text-[13.5px] tracking-[-0.015em] text-zinc-900 dark:text-white leading-tight">
                  Radar, Horarios y Sustituciones
                </h3>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-mono font-medium bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 border border-zinc-200/80 dark:border-white/[0.08]">
                  38 docentes · 27 aulas
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="https://drive.google.com/drive/folders/1d2feN-ffN6C0-m0-2312141q1a4a24D1"
                  target="_blank"
                  rel="noreferrer"
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200/80 dark:bg-white/[0.06] dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-200 text-xs font-medium border border-zinc-200/80 dark:border-white/[0.08] transition"
                  title="Abrir carpeta oficial de Google Drive con los cuadrantes originales"
                >
                  <IconRenderer name="ExternalLink" className="w-3 h-3" />
                  <span>Drive Oficial</span>
                </a>
                {!isInlineRadar && (
                  <button
                    type="button"
                    onClick={() => setIsScheduleCenterOpen(false)}
                    className="px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200 font-semibold text-xs transition cursor-pointer"
                  >
                    ✕ Cerrar
                  </button>
                )}
              </div>
            </div>

            {/* Selector de Pestañas */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-2 bg-stone-100/80 dark:bg-slate-950 border-b border-stone-200 dark:border-slate-800 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => setScheduleCenterTab("radar")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  scheduleCenterTab === "radar"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <span>📡 Radar (27)</span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleCenterTab("substitutions")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  scheduleCenterTab === "substitutions"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <span>🔄 Sustituciones</span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleCenterTab("teacher")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  scheduleCenterTab === "teacher"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <span>👨‍🏫 Por Profesor</span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleCenterTab("classroom")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  scheduleCenterTab === "classroom"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <span>🎓 Por Aula</span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleCenterTab("support")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer col-span-2 sm:col-span-1 ${
                  scheduleCenterTab === "support"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <span>🤝 Apoyos</span>
              </button>
            </div>

            {/* Contenido de las Pestañas */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {/* TAB SUSTITUCIONES INTELIGENTES */}
              {scheduleCenterTab === "substitutions" && (
                <SubstitutionEngineTab
                  teachers={SCHOOL_TEACHERS}
                  primariaClassrooms={PRIMARIA_CLASSROOMS}
                  infantilClassrooms={INFANTIL_CLASSROOMS}
                  schedules={TEACHER_SCHEDULES}
                  periodColumns={SCHEDULE_PERIOD_COLUMNS}
                  supportAssignments={SCHOOL_SUPPORT_ASSIGNMENTS}
                  initialDayIdx={selectedRadarDay}
                  formatShortAula={formatShortAula}
                  formatShortSubject={formatShortSubject}
                  onSelectTeacher={(id) => {
                    setSelectedViewTeacherId(id);
                    setScheduleCenterTab("teacher");
                  }}
                  onNotifyToast={(msg) => {
                    setToastMessage(msg);
                    setTimeout(() => setToastMessage(null), 3200);
                  }}
                />
              )}
              {/* TAB 1: RADAR EN VIVO */}
              {scheduleCenterTab === "radar" && (() => {
                const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
                const availableTeachers = [];
                const classroomOccupation = {};

                SCHOOL_TEACHERS.forEach((t) => {
                  const slot = TEACHER_SCHEDULES[t.id]?.[String(selectedRadarDay)]?.[selectedRadarPeriod];
                  if (!slot) return;
                  const [typeCode, aula, materia] = slot;
                  if (typeCode === "D") {
                    availableTeachers.push({ ...t, aula, materia });
                  } else if (typeCode === "L") {
                    const cleanAula = aula && aula !== "Sin Aula" ? aula : "Otros / Desdoble";
                    if (!classroomOccupation[cleanAula]) classroomOccupation[cleanAula] = [];
                    classroomOccupation[cleanAula].push({ teacher: t, materia, aula });
                  }
                });

                const currentPeriodInfo = SCHEDULE_PERIOD_COLUMNS.find(p => p.id === selectedRadarPeriod) || SCHEDULE_PERIOD_COLUMNS[0];

                return (
                  <div className="space-y-5">
                    {/* Barra de control de Día y Hora del Radar */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/90 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                          Día:
                        </span>
                        {dayNames.map((dName, idx) => (
                          <button
                            key={dName}
                            type="button"
                            onClick={() => setSelectedRadarDay(idx)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                              selectedRadarDay === idx
                                ? "bg-indigo-600 text-white shadow-xs"
                                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-400"
                            }`}
                          >
                            {dName}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                          Tramo:
                        </span>
                        {SCHEDULE_PERIOD_COLUMNS.map((col) => (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => setSelectedRadarPeriod(col.id)}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1 ${
                              selectedRadarPeriod === col.id
                                ? "bg-amber-500 text-slate-950 shadow-xs"
                                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-amber-400"
                            }`}
                          >
                            <span>{col.short}</span>
                            <span className="text-[10px] opacity-75 hidden sm:inline">({col.time.split(" - ")[0]})</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const d = currentTime.getDay();
                            setSelectedRadarDay(d >= 1 && d <= 5 ? d - 1 : 0);
                            setSelectedRadarPeriod(getLivePeriodId(currentTime));
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 hover:bg-emerald-200 transition"
                          title="Volver al día y hora actual en vivo"
                        >
                          ⚡ Ahora mismo
                        </button>
                      </div>
                    </div>

                    {/* Bloque 1: Profesores Disponibles / Apoyo en este tramo */}
                    <div className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-4">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          <h4 className="font-extrabold text-xs sm:text-sm uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                            🟢 Docentes Disponibles / Apoyo ({dayNames[selectedRadarDay]} · {currentPeriodInfo.label} {currentPeriodInfo.time})
                          </h4>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-200/80 dark:bg-emerald-500/30 text-emerald-950 dark:text-emerald-200">
                          {availableTeachers.length} disponibles
                        </span>
                      </div>

                      {availableTeachers.length === 0 ? (
                        <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                          No figuran docentes en tramo de Disponibilidad/Apoyo en esta hora concreta.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                          {availableTeachers.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setSelectedViewTeacherId(t.id);
                                setScheduleCenterTab("teacher");
                              }}
                              className="text-left p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/30 hover:border-emerald-500 transition shadow-2xs flex items-center justify-between gap-2 group"
                            >
                              <div className="min-w-0">
                                <p className="font-extrabold text-xs text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                                  {t.name}
                                </p>
                                <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold truncate">
                                  🟢 {t.materia || "Disponible / Apoyo"}
                                </p>
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 group-hover:text-emerald-600 shrink-0">
                                Ver →
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bloque 2: Mapa en vivo de las 27 Aulas (Infantil + Primaria) */}
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-extrabold text-xs sm:text-sm uppercase tracking-wider text-stone-700 dark:text-slate-300 flex items-center gap-2">
                          <span>🏫 Mapa en Vivo de las 27 Aulas (Infantil y Primaria)</span>
                        </h4>
                        <div className="flex items-center gap-1 bg-stone-100 dark:bg-slate-950 p-1 rounded-xl border border-stone-200 dark:border-slate-800 text-xs font-bold">
                          {[
                            { id: "all", label: "Todo (27)" },
                            { id: "Infantil", label: "Infantil (9)" },
                            { id: "Primaria", label: "Primaria (18)" }
                          ].map(opt => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setRadarStageFilter(opt.id)}
                              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                                radarStageFilter === opt.id
                                  ? "bg-tau text-white font-extrabold shadow-2xs"
                                  : "text-stone-600 dark:text-slate-400 hover:text-stone-900"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Aulas de Educación Infantil (9) */}
                      {(radarStageFilter === "all" || radarStageFilter === "Infantil") && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold text-emerald-800 dark:text-emerald-300">
                              👶 Educación Infantil (9 aulas)
                            </span>
                            {(() => {
                              const todayLetter = getInfantilPatioLetterForDate(currentTime);
                              return todayLetter ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300">
                                  🛝 Patio Infantil Hoy: Turno {todayLetter}
                                </span>
                              ) : null;
                            })()}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                            {INFANTIL_CLASSROOMS.map((aula) => {
                              const entries = classroomOccupation[aula] || [];
                              const tutorObj = SCHOOL_TEACHERS.find(t => t.stage === "Infantil" && (t.dept || "").toLowerCase().includes(aula.toLowerCase()));
                              return (
                                <button
                                  key={aula}
                                  type="button"
                                  onClick={() => {
                                    setSelectedViewClassroom(aula);
                                    setScheduleCenterTab("classroom");
                                  }}
                                  className="text-left p-3 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 border border-emerald-200/80 dark:border-emerald-800/50 transition flex flex-col justify-between min-h-[88px] group cursor-pointer"
                                >
                                  <div className="flex items-center justify-between gap-1 mb-1.5">
                                    <span className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-emerald-700 text-white">
                                      {formatShortAula(aula)}
                                    </span>
                                    <span className="text-[10px] font-bold text-stone-400 group-hover:text-emerald-700">
                                      Aula →
                                    </span>
                                  </div>
                                  {entries.length > 0 ? (
                                    <div className="space-y-1">
                                      {entries.map((item, i) => (
                                        <div key={i} className="border-l-2 border-emerald-600 pl-1.5">
                                          <p className="text-[11px] font-extrabold text-stone-900 dark:text-white leading-tight truncate">
                                            {formatShortSubject(item.materia)}
                                          </p>
                                          <p className="text-[10px] text-stone-500 dark:text-slate-400 truncate">
                                            {item.teacher.name}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <div>
                                      <p className="text-[11px] font-bold text-stone-700 dark:text-slate-300 truncate">
                                        Tutoría Infantil
                                      </p>
                                      {tutorObj && (
                                        <p className="text-[10px] text-stone-500 dark:text-slate-400 truncate">
                                          {tutorObj.name}
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Aulas de Educación Primaria (18) */}
                      {(radarStageFilter === "all" || radarStageFilter === "Primaria") && (
                        <div className="space-y-2">
                          {radarStageFilter === "all" && (
                            <span className="font-extrabold text-xs text-tau block">
                              🎒 Educación Primaria (18 aulas)
                            </span>
                          )}
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                            {PRIMARIA_CLASSROOMS.map((aula) => {
                              const entries = classroomOccupation[aula] || [];
                              return (
                                <button
                                  key={aula}
                                  type="button"
                                  onClick={() => {
                                    setSelectedViewClassroom(aula);
                                    setScheduleCenterTab("classroom");
                                  }}
                                  className="text-left p-3 rounded-2xl bg-stone-50 dark:bg-slate-950/80 hover:bg-tau-soft dark:hover:bg-slate-900 border border-stone-200 dark:border-slate-800 hover:border-stone-400 transition flex flex-col justify-between min-h-[92px] group cursor-pointer"
                                >
                                  <div className="flex items-center justify-between gap-1 mb-1.5">
                                    <span title={aula} className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-tau text-white">
                                      {formatShortAula(aula)}
                                    </span>
                                    <span className="text-[10px] font-bold text-stone-400 group-hover:text-tau">
                                      Horario →
                                    </span>
                                  </div>
                                  {entries.length === 0 ? (
                                    <p className="text-[11px] text-stone-400 dark:text-slate-500 italic">
                                      Especialidad / Sin registro
                                    </p>
                                  ) : (
                                    <div className="space-y-1">
                                      {entries.map((item, i) => (
                                        <div key={i} className="border-l-2 border-[#6D4C3D] pl-1.5">
                                          <p className="text-[11px] font-extrabold text-stone-900 dark:text-white leading-tight truncate">
                                            {item.materia}
                                          </p>
                                          <p className="text-[10px] text-stone-500 dark:text-slate-400 truncate">
                                            {item.teacher.name}
                                          </p>
                                          {(() => {
                                            const aulaSupports = getSupportForSession(selectedRadarDay, selectedRadarPeriod, aula);
                                            if (aulaSupports.length === 0) return null;
                                            return (
                                              <p className="text-[9.5px] text-amber-700 dark:text-amber-400 font-bold truncate flex items-center gap-0.5 mt-0.5">
                                                <span>🤝</span>
                                                <span className="truncate">{formatSupportText(aulaSupports)}</span>
                                              </p>
                                            );
                                          })()}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* TAB 2: HORARIO POR PROFESOR */}
              {scheduleCenterTab === "teacher" && (() => {
                const currentTeacher = SCHOOL_TEACHERS.find(t => t.id === selectedViewTeacherId) || SCHOOL_TEACHERS[0];
                const isDanielAsenjo = currentTeacher.id === "dasenjo";
                const isMariaVazquez = currentTeacher.id === "mvazquez";
                const isPtSpecialist = isDanielAsenjo || isMariaVazquez;
                const ptMatrixSlots = isDanielAsenjo ? DANIEL_ASENJO_MATRIX_SLOTS : MARIA_VAZQUEZ_MATRIX_SLOTS;
                const ptCustomTimetable = isDanielAsenjo ? DANIEL_ASENJO_CUSTOM_TIMETABLE : MARIA_VAZQUEZ_CUSTOM_TIMETABLE;
                const ptStudents = isDanielAsenjo ? DANIEL_ASENJO_STUDENTS : MARIA_VAZQUEZ_STUDENTS;
                const ptObservations = isDanielAsenjo ? DANIEL_ASENJO_OBSERVATIONS : MARIA_VAZQUEZ_OBSERVATIONS;
                const teacherSched = TEACHER_SCHEDULES[currentTeacher.id] || {};
                const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

                // Calcular resumen de horas del profesor
                let totalLectivas = 0;
                let totalApoyos = 0;
                const aulasImpartidas = new Set();
                for (let d = 0; d < 5; d++) {
                  SCHEDULE_PERIOD_COLUMNS.forEach(col => {
                    const slot = teacherSched[String(d)]?.[col.id];
                    if (slot) {
                      if (slot[0] === "L") {
                        totalLectivas++;
                        if (slot[1] && slot[1] !== "Sin Aula") aulasImpartidas.add(slot[1]);
                      } else if (slot[0] === "D") {
                        totalApoyos++;
                      }
                    }
                  });
                }

                // Total de sesiones en el horario personalizado de Daniel Asenjo
                const asenjoTotalSesiones = Object.values(DANIEL_ASENJO_CUSTOM_TIMETABLE).reduce((acc, curr) => acc + curr.length, 0);

                return (
                  <div className="space-y-4">
                    {/* Selector de docente + Botón para fijar como Mi Perfil */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-3 flex-1">
                        <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Docente:
                        </label>
                        <select
                          value={currentTeacher.id}
                          onChange={(e) => setSelectedViewTeacherId(e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white outline-none focus:border-indigo-500 min-w-[250px]"
                        >
                          <optgroup label="👶 Educación Infantil" className="font-bold text-emerald-600 dark:text-emerald-400">
                            {SCHOOL_TEACHERS.filter(t => t.stage === "Infantil").map(t => (
                              <option key={t.id} value={t.id} className="text-slate-900 dark:text-slate-100">
                                {t.name} ({t.dept})
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="🎒 Educación Primaria" className="font-bold text-indigo-600 dark:text-indigo-400">
                            {SCHOOL_TEACHERS.filter(t => t.stage !== "Infantil").map(t => (
                              <option key={t.id} value={t.id} className="text-slate-900 dark:text-slate-100">
                                {t.name} ({t.dept})
                              </option>
                            ))}
                          </optgroup>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleSelectMyTeacherProfile(currentTeacher.id)}
                          className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition flex items-center gap-1.5 ${
                            myTeacherId === currentTeacher.id
                              ? "bg-emerald-600 text-white border-emerald-500 shadow-xs"
                              : "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30 hover:bg-indigo-100"
                          }`}
                        >
                          <span>{myTeacherId === currentTeacher.id ? "✓ Es mi horario fijado en portada" : "📌 Fijar como Mi Horario en Portada"}</span>
                        </button>

                        {isDanielAsenjo && (
                          <a
                            href={DANIEL_ASENJO_DRIVE_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-2 rounded-xl text-xs font-extrabold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 hover:bg-blue-100 flex items-center gap-1.5 transition"
                            title="Abrir PDF oficial original en Google Drive"
                          >
                            <span>📄 PDF Oficial en Drive ↗</span>
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        {isDanielAsenjo ? (
                          <>
                            <span className="px-2.5 py-1 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300">
                              📚 {asenjoTotalSesiones} sesiones PT
                            </span>
                            <span className="px-2.5 py-1 rounded-xl bg-pink-100 dark:bg-pink-500/20 text-pink-800 dark:text-pink-300">
                              👶 Infantil (3 gr.)
                            </span>
                            <span className="px-2.5 py-1 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300">
                              🎒 Primaria (5 gr.)
                            </span>
                            <span className="px-2.5 py-1 rounded-xl bg-violet-100 dark:bg-violet-500/20 text-violet-800 dark:text-violet-300">
                              🎓 Secundaria (3 gr.)
                            </span>
                            <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-amber-400 text-slate-950 border border-amber-500 shadow-xs animate-pulse flex items-center gap-1">
                              🛝 Patio: A diario por pesado
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="px-2.5 py-1 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300">
                              📚 {totalLectivas} sesiones lectivas
                            </span>
                            <span className="px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                              🟢 {totalApoyos} apoyos/disp.
                            </span>
                            {aulasImpartidas.size > 0 && (
                              <span className="px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300">
                                🏫 Grupos: {Array.from(aulasImpartidas).join(", ")}
                              </span>
                            )}
                            {currentTeacher.stage === "Infantil" && (
                              <button
                                type="button"
                                onClick={() => setShowInfantilPatioMonthGrid(true)}
                                className={`px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 border transition cursor-pointer ${
                                  INFANTIL_TUTOR_LETTERS[currentTeacher.id]
                                    ? "bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 hover:bg-amber-200 shadow-xs"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200"
                                }`}
                                title="Ver cuadrante oficial de patios de Infantil del mes actual"
                              >
                                <span>🛝 {INFANTIL_TUTOR_LETTERS[currentTeacher.id]
                                  ? `Patio: Turno Letra ${INFANTIL_TUTOR_LETTERS[currentTeacher.id]}`
                                  : "Patios Infantil"}</span>
                                <span className="text-[10px] bg-amber-800/20 dark:bg-amber-300/20 px-1.5 py-0.5 rounded-md font-bold">
                                  Ver cuadrante ↗
                                </span>
                              </button>
                            )}
                            {currentTeacher.stage !== "Infantil" && currentTeacher.id !== "dasenjo" && currentTeacher.id !== "mvazquez" && (() => {
                              const primPatio = getPrimariaPatioInfo(currentTeacher.id, nowDateObj);
                              if (!primPatio.hasPatioAssigned) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={() => setShowPrimariaPatioGrid(true)}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 border transition cursor-pointer ${
                                    primPatio.hasDutyToday
                                      ? "bg-emerald-600 text-white border-emerald-700 shadow-xs ring-2 ring-emerald-400 animate-pulse"
                                      : "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-200"
                                  }`}
                                  title="Ver cuadrante oficial de fila y patio de Primaria"
                                >
                                  <span>🛝 Fila y Patio: {primPatio.assignment.dayName} · {primPatio.assignment.space}</span>
                                  <span className="text-[10px] bg-emerald-800/20 dark:bg-emerald-300/20 px-1.5 py-0.5 rounded-md font-bold">
                                    Ver cuadrante ↗
                                  </span>
                                </button>
                              );
                            })()}
                            {currentTeacher.id === "mvazquez" && (
                              <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-rose-500 text-white border border-rose-600 shadow-xs animate-pulse flex items-center gap-1">
                                🛝 Patio: A diario por CULPA de Dani
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* VISTA ESPECÍFICA PARA ESPECIALISTAS PT/AL CON FRANJAS INDIVIDUALES */}
                    {isPtSpecialist ? (
                      <div className="space-y-4">
                        {/* Subpestañas de visualización para Daniel Asenjo */}
                        <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-extrabold">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setAsenjoScheduleTab("matriz")}
                              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition ${
                                asenjoScheduleTab === "matriz"
                                  ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                              }`}
                            >
                              <span>📋 Cuadrante Oficial (Tabla Matriz)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setAsenjoScheduleTab("dias")}
                              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition ${
                                asenjoScheduleTab === "dias"
                                  ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                              }`}
                            >
                              <span>🗂️ Vista por Días y Turnos</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setAsenjoScheduleTab("alumnos")}
                              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition ${
                                asenjoScheduleTab === "alumnos"
                                  ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                              }`}
                            >
                              <span>👥 Alumnos e Intervenciones</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setAsenjoScheduleTab("cuadricula")}
                              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition ${
                                asenjoScheduleTab === "cuadricula"
                                  ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                              }`}
                            >
                              <span>📊 Cuadrícula General (1.ª - 6.ª hora)</span>
                            </button>
                          </div>
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 px-2 hidden sm:inline">
                            ⏱️ Franjas individualizadas según intervención
                          </span>
                        </div>

                        {/* SUB-TAB 1: CUADRANTE OFICIAL MATRIZ (IDÉNTICO A LA ESTRUCTURA DEL DOCUMENTO DE DANIEL) */}
                        {asenjoScheduleTab === "matriz" && (
                          <div className="space-y-3">
                            <div className="p-3 bg-indigo-50/80 dark:bg-indigo-950/30 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 text-xs text-indigo-900 dark:text-indigo-200 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-base leading-none">ℹ️</span>
                                <span>
                                  <strong>Cuadrante oficial sincronizado:</strong> Estructura semanal completa de Daniel Asenjo con franjas temporales por tramo y separación de mañana y tarde.
                                </span>
                              </div>
                              <a
                                href={DANIEL_ASENJO_DRIVE_URL}
                                target="_blank"
                                rel="noreferrer"
                                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                              >
                                Ver PDF en Drive ↗
                              </a>
                            </div>

                            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-slate-900">
                              <table className="w-full text-left border-collapse min-w-[840px]">
                                <thead>
                                  <tr className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                                    <th className="p-3 w-40 text-left">Tramo / Franja</th>
                                    {dayNames.map((dName, idx) => (
                                      <th key={dName} className={`p-3 text-center ${currentTime.getDay() - 1 === idx ? "text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30" : ""}`}>
                                        {dName} {currentTime.getDay() - 1 === idx && "⭐ (Hoy)"}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                                  {ptMatrixSlots.map((row, rowIdx) => {
                                    const isRecreoRow = row.id === "M4" || row.time.includes("10:30");
                                    const isComedorRow = row.id === "COM" || Object.keys(row.days || {}).length === 0;

                                    if (isComedorRow) {
                                      return (
                                        <tr key={row.id || rowIdx} className="bg-orange-50/70 dark:bg-orange-950/20 text-orange-800 dark:text-orange-300 font-extrabold text-[11px] text-center border-y border-orange-200/50 dark:border-orange-900/30">
                                          <td colSpan={6} className="py-2 px-3 tracking-widest uppercase">
                                            {row.label || "🍽️ 12:30 - 14:15 · Comedor Escolar y Descanso Mediodía"}
                                          </td>
                                        </tr>
                                      );
                                    }

                                    return (
                                      <React.Fragment key={row.id || rowIdx}>
                                        {/* Separador de Recreo */}
                                        {rowIdx === (isDanielAsenjo ? 3 : 3) && (
                                          <tr className="bg-amber-100/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-extrabold text-[11px] text-center border-y-2 border-amber-300 dark:border-amber-700">
                                            <td colSpan={6} className="py-2 px-3 tracking-widest uppercase animate-pulse">
                                              ☕ 10:30 - 11:00 · Recreo de Mañana · {isDanielAsenjo ? "🛝 Patio a diario por pesado" : "🛝 Patio a diario por CULPA de Dani"}
                                            </td>
                                          </tr>
                                        )}
                                        <tr className="bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                                          <td className="p-3 font-extrabold text-slate-800 dark:text-slate-200 bg-slate-50/60 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                                            <span className="block text-xs font-black text-indigo-600 dark:text-indigo-400">
                                              {row.time}
                                            </span>
                                            <span className="block text-[10px] font-mono text-slate-500 dark:text-slate-400">{row.label}</span>
                                          </td>
                                          {[0, 1, 2, 3, 4].map((dIdx) => {
                                            const slot = row.days?.[String(dIdx)];
                                            if (!slot) {
                                              return <td key={dIdx} className="p-2.5 text-slate-400 italic text-center">—</td>;
                                            }
                                            const stageColor = slot.stage === "Infantil"
                                              ? "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 border-pink-200 dark:border-pink-800"
                                              : slot.stage === "Secundaria"
                                              ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border-purple-200 dark:border-purple-800"
                                              : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800";

                                            return (
                                              <td key={dIdx} className="p-2 align-top">
                                                <div className="p-2.5 rounded-xl border h-full transition bg-slate-50/80 dark:bg-slate-950/50 border-slate-200/80 dark:border-slate-800 hover:border-indigo-300">
                                                  <div className="flex items-center justify-between gap-1 mb-1">
                                                    <span className="font-black text-xs text-indigo-950 dark:text-indigo-200">
                                                      {formatShortAula(slot.aula)}
                                                    </span>
                                                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${stageColor}`}>
                                                      {slot.stage || "PT"}
                                                    </span>
                                                  </div>
                                                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 leading-snug">
                                                    {slot.materia}
                                                  </div>
                                                  {slot.studentsShort && (
                                                    <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 truncate">
                                                      👤 {slot.studentsShort}
                                                    </div>
                                                  )}
                                                </div>
                                              </td>
                                            );
                                          })}
                                        </tr>
                                      </React.Fragment>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* SUB-TAB 2: VISTA POR DÍAS Y TURNOS CON FILTRO RÁPIDO */}
                        {asenjoScheduleTab === "dias" && (
                          <div className="space-y-4">
                            {/* Filtro por día */}
                            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 px-2 font-extrabold uppercase">
                                Ver Día:
                              </span>
                              <button
                                type="button"
                                onClick={() => setAsenjoDayFilter("all")}
                                className={`px-3 py-1.5 rounded-lg transition ${
                                  asenjoDayFilter === "all"
                                    ? "bg-indigo-600 text-white shadow-xs font-black"
                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                                }`}
                              >
                                🗓️ Todos los Días (L - V)
                              </button>
                              {dayNames.map((dName, dIdx) => {
                                const count = (ptCustomTimetable[String(dIdx)] || []).length;
                                const isCurrent = currentTime.getDay() - 1 === dIdx;
                                return (
                                  <button
                                    key={dName}
                                    type="button"
                                    onClick={() => setAsenjoDayFilter(String(dIdx))}
                                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1 transition ${
                                      asenjoDayFilter === String(dIdx)
                                        ? "bg-indigo-600 text-white shadow-xs font-black"
                                        : isCurrent
                                        ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-200/60 dark:border-indigo-500/30"
                                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                                    }`}
                                  >
                                    <span>{dName} ({count})</span>
                                    {isCurrent && <span className="text-[10px]">⭐</span>}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Contenido según filtro (Todos o Día Específico) */}
                            {asenjoDayFilter !== "all" ? (() => {
                              const dayIdx = parseInt(asenjoDayFilter);
                              const daySessions = ptCustomTimetable[String(dayIdx)] || [];
                              const morningSessions = daySessions.filter(s => s.turn === "mañana");
                              const afternoonSessions = daySessions.filter(s => s.turn === "tarde");
                              const isToday = currentTime.getDay() - 1 === dayIdx;
                              const nowMins = currentTime.getHours() * 60 + currentTime.getMinutes();

                              return (
                                <div className="space-y-4">
                                  {/* Mañana */}
                                  <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                                        <span>☀️ Sesiones de Mañana · {dayNames[dayIdx]}</span>
                                        {isToday && (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                                            HOY
                                          </span>
                                        )}
                                      </h4>
                                      <span className="text-xs font-bold text-slate-500">{morningSessions.length} sesiones</span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                      {morningSessions.map((ses, sIdx) => {
                                        const [sH, sM] = ses.start.split(":").map(Number);
                                        const [eH, eM] = ses.end.split(":").map(Number);
                                        const isNow = isToday && nowMins >= (sH * 60 + sM) && nowMins < (eH * 60 + eM);

                                        return (
                                          <div
                                            key={sIdx}
                                            className={`p-3.5 rounded-2xl border text-xs transition flex flex-col justify-between ${
                                              isNow
                                                ? "ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-500/60 shadow-xs"
                                                : "bg-slate-50/80 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-indigo-300"
                                            }`}
                                          >
                                            <div>
                                              <div className="flex items-center justify-between gap-1 mb-1.5">
                                                <span className="font-mono text-xs font-black text-indigo-700 dark:text-indigo-300">
                                                  ⏱️ {ses.time}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                  ses.stage === "Infantil"
                                                    ? "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
                                                    : ses.stage === "Secundaria"
                                                    ? "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                                                    : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                                                }`}>
                                                  {ses.stage}
                                                </span>
                                              </div>
                                              <div className="flex items-center justify-between gap-1">
                                                <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                                                  {ses.aula}
                                                </span>
                                                {isNow && (
                                                  <span className="animate-pulse inline-flex items-center gap-1 text-[9px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                                                    🟢 EN CURSO
                                                  </span>
                                                )}
                                              </div>
                                              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
                                                {ses.materia}
                                              </p>
                                            </div>
                                            <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                                              <span className="font-bold text-slate-800 dark:text-slate-200">👥 Alumnos: </span>
                                              <span>{ses.students}</span>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Recreo y Patio a diario */}
                                  <div className="p-3 bg-amber-100/90 dark:bg-amber-950/40 rounded-2xl border border-amber-300 dark:border-amber-700/60 text-xs font-black text-amber-950 dark:text-amber-200 flex items-center justify-center gap-2 animate-pulse shadow-xs">
                                    <span>☕ 10:30 - 11:00 · Recreo de Mañana · 🛝 Patio a diario por pesado</span>
                                  </div>

                                  {/* Pausa de Mediodía */}
                                  <div className="p-3 bg-orange-50/70 dark:bg-orange-950/25 rounded-2xl border border-orange-200/80 dark:border-orange-900/50 text-xs font-bold text-orange-900 dark:text-orange-300 flex items-center justify-center gap-2">
                                    <span>🍽️ 12:30 - 14:00 · Comedor Escolar y Descanso Mediodía</span>
                                  </div>

                                  {/* Tarde */}
                                  <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                                        <span>🌤️ Sesiones de Tarde · {dayNames[dayIdx]}</span>
                                      </h4>
                                      <span className="text-xs font-bold text-slate-500">{afternoonSessions.length} sesiones</span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                      {afternoonSessions.map((ses, sIdx) => {
                                        const [sH, sM] = ses.start.split(":").map(Number);
                                        const [eH, eM] = ses.end.split(":").map(Number);
                                        const isNow = isToday && nowMins >= (sH * 60 + sM) && nowMins < (eH * 60 + eM);

                                        return (
                                          <div
                                            key={sIdx}
                                            className={`p-3.5 rounded-2xl border text-xs transition flex flex-col justify-between ${
                                              isNow
                                                ? "ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-500/60 shadow-xs"
                                                : "bg-slate-50/80 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-indigo-300"
                                            }`}
                                          >
                                            <div>
                                              <div className="flex items-center justify-between gap-1 mb-1.5">
                                                <span className="font-mono text-xs font-black text-indigo-700 dark:text-indigo-300">
                                                  ⏱️ {ses.time}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                  ses.stage === "Infantil"
                                                    ? "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
                                                    : ses.stage === "Secundaria"
                                                    ? "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                                                    : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                                                }`}>
                                                  {ses.stage}
                                                </span>
                                              </div>
                                              <div className="flex items-center justify-between gap-1">
                                                <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                                                  {ses.aula}
                                                </span>
                                                {isNow && (
                                                  <span className="animate-pulse inline-flex items-center gap-1 text-[9px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                                                    🟢 EN CURSO
                                                  </span>
                                                )}
                                              </div>
                                              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
                                                {ses.materia}
                                              </p>
                                            </div>
                                            <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                                              <span className="font-bold text-slate-800 dark:text-slate-200">👥 Alumnos: </span>
                                              <span>{ses.students}</span>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              );
                            })() : (
                              /* Vista 5 Columnas con separación Mañana/Tarde */
                              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
                                {dayNames.map((dName, dIdx) => {
                                  const sessions = ptCustomTimetable[String(dIdx)] || [];
                                  const morningSessions = sessions.filter(s => s.turn === "mañana");
                                  const afternoonSessions = sessions.filter(s => s.turn === "tarde");
                                  const isToday = currentTime.getDay() - 1 === dIdx;
                                  const nowMins = currentTime.getHours() * 60 + currentTime.getMinutes();

                                  return (
                                    <div
                                      key={dName}
                                      className={`rounded-2xl border p-3 flex flex-col gap-2.5 transition ${
                                        isToday
                                          ? "bg-indigo-50/50 dark:bg-indigo-950/25 border-indigo-300 dark:border-indigo-500/50 shadow-xs"
                                          : "bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800"
                                      }`}
                                    >
                                      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                                        <span className={`text-xs font-black uppercase tracking-wider ${isToday ? "text-indigo-600 dark:text-indigo-400" : "text-slate-700 dark:text-slate-300"}`}>
                                          {dName} {isToday && "⭐ (Hoy)"}
                                        </span>
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                          {sessions.length} ses.
                                        </span>
                                      </div>

                                      {/* Mañana */}
                                      <div className="space-y-1.5">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                          ☀️ Mañana ({morningSessions.length})
                                        </span>
                                        {morningSessions.map((ses, sIdx) => {
                                          const [sH, sM] = ses.start.split(":").map(Number);
                                          const [eH, eM] = ses.end.split(":").map(Number);
                                          const isNow = isToday && nowMins >= (sH * 60 + sM) && nowMins < (eH * 60 + eM);

                                          return (
                                            <div
                                              key={sIdx}
                                              className={`p-2.5 rounded-xl border text-xs transition ${
                                                isNow
                                                  ? "ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/60 shadow-xs"
                                                  : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-indigo-300"
                                              }`}
                                            >
                                              <div className="flex items-center justify-between gap-1 mb-1">
                                                <span className="font-mono text-[10px] font-black text-indigo-700 dark:text-indigo-300">
                                                  ⏱️ {ses.time}
                                                </span>
                                                <span className={`px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-wider ${
                                                  ses.stage === "Infantil"
                                                    ? "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
                                                    : ses.stage === "Secundaria"
                                                    ? "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                                                    : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                                                }`}>
                                                  {ses.stage}
                                                </span>
                                              </div>
                                              <div className="flex items-center justify-between gap-1">
                                                <span className="font-extrabold text-slate-900 dark:text-white text-xs">
                                                  {ses.aula}
                                                </span>
                                                {isNow && (
                                                  <span className="animate-pulse inline-flex items-center gap-0.5 text-[8px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-1 py-0.2 rounded">
                                                    🟢 AHORA
                                                  </span>
                                                )}
                                              </div>
                                              <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                                                {ses.materia}
                                              </p>
                                              <div className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1" title={ses.students}>
                                                <span className="shrink-0">👥</span>
                                                <span className="truncate font-medium">{ses.studentsShort || ses.students}</span>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {/* Separador de Comedor */}
                                      <div className="py-1 px-2 rounded-lg bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200/60 dark:border-orange-900/40 text-[10px] font-bold text-orange-800 dark:text-orange-300 text-center">
                                        🍽️ 12:30 Comedor
                                      </div>

                                      {/* Tarde */}
                                      <div className="space-y-1.5 flex-1">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                          🌤️ Tarde ({afternoonSessions.length})
                                        </span>
                                        {afternoonSessions.map((ses, sIdx) => {
                                          const [sH, sM] = ses.start.split(":").map(Number);
                                          const [eH, eM] = ses.end.split(":").map(Number);
                                          const isNow = isToday && nowMins >= (sH * 60 + sM) && nowMins < (eH * 60 + eM);

                                          return (
                                            <div
                                              key={sIdx}
                                              className={`p-2.5 rounded-xl border text-xs transition ${
                                                isNow
                                                  ? "ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/60 shadow-xs"
                                                  : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-indigo-300"
                                              }`}
                                            >
                                              <div className="flex items-center justify-between gap-1 mb-1">
                                                <span className="font-mono text-[10px] font-black text-indigo-700 dark:text-indigo-300">
                                                  ⏱️ {ses.time}
                                                </span>
                                                <span className={`px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-wider ${
                                                  ses.stage === "Infantil"
                                                    ? "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
                                                    : ses.stage === "Secundaria"
                                                    ? "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                                                    : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                                                }`}>
                                                  {ses.stage}
                                                </span>
                                              </div>
                                              <div className="flex items-center justify-between gap-1">
                                                <span className="font-extrabold text-slate-900 dark:text-white text-xs">
                                                  {ses.aula}
                                                </span>
                                                {isNow && (
                                                  <span className="animate-pulse inline-flex items-center gap-0.5 text-[8px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-1 py-0.2 rounded">
                                                    🟢 AHORA
                                                  </span>
                                                )}
                                              </div>
                                              <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                                                {ses.materia}
                                              </p>
                                              <div className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1" title={ses.students}>
                                                <span className="shrink-0">👥</span>
                                                <span className="truncate font-medium">{ses.studentsShort || ses.students}</span>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

{/* SUB-TAB 3: ALUMNOS E INTERVENCIONES POR ETAPA */}
                        {asenjoScheduleTab === "alumnos" && (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              {ptStudents.map((stageGroup, stIdx) => (
                                <div key={stIdx} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                                  <div>
                                    <div className="flex items-center justify-between mb-3">
                                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                                        {stageGroup.stage}
                                      </h4>
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${stageGroup.badgeColor}`}>
                                        {stageGroup.badge}
                                      </span>
                                    </div>
                                    <div className="space-y-2.5">
                                      {stageGroup.groups.map((grp, gIdx) => (
                                        <div key={gIdx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-xs">
                                          <div className="flex items-center justify-between gap-1 font-bold text-slate-800 dark:text-slate-200">
                                            <span>🎒 {grp.curso || grp.aula}</span>
                                            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Tut: {grp.tutor}</span>
                                          </div>
                                          <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium list-disc list-inside">
                                            {(grp.alumnos || grp.students || []).map((alum, aIdx) => {
                                              const name = typeof alum === "string" ? alum : alum.name;
                                              const details = typeof alum === "object" ? alum.details : null;
                                              return (
                                                <li key={aIdx} className="leading-snug">
                                                  <span className="font-semibold text-slate-800 dark:text-slate-200">{name}</span>
                                                  {details && <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-normal pl-4">• {details}</span>}
                                                </li>
                                              );
                                            })}
                                          </ul>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Observaciones de asistencia y horarios específicos */}
                            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs">
                              <h5 className="font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5 mb-2">
                                <span>⚠️ Observaciones de Horarios y Asistencia de Alumnos:</span>
                              </h5>
                              <ul className="space-y-1.5 text-amber-800 dark:text-amber-300 font-medium">
                                {ptObservations.map((obsItem, oIdx) => (
                                  <li key={oIdx} className="flex items-start gap-1.5">
                                    <span className="font-bold">• {obsItem.student}:</span>
                                    <span>{obsItem.obs}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        {/* SUB-TAB 4: CUADRÍCULA GENERAL 1H-6H */}
                        {asenjoScheduleTab === "cuadricula" && (
                          <div className="space-y-3">
                            <div className="p-3 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
                              <span>ℹ️ Esta vista muestra el mapeo aproximado de {currentTeacher.name} a los 6 periodos lectivos generales del centro escolar.</span>
                              <button
                                type="button"
                                onClick={() => setAsenjoScheduleTab("matriz")}
                                className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                              >
                                Ver Cuadrante Oficial PT →
                              </button>
                            </div>

                            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                              <table className="table-fixed w-full text-left border-collapse min-w-[750px]">
                                <thead>
                                  <tr className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                                    <th className="p-3 w-36">Hora / Tramo</th>
                                    {dayNames.map((dName, idx) => (
                                      <th key={dName} className={`p-3 ${currentTime.getDay() - 1 === idx ? "text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30" : ""}`}>
                                        {dName} {currentTime.getDay() - 1 === idx && " (Hoy)"}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                                  {SCHEDULE_PERIOD_COLUMNS.map((col, rowIdx) => (
                                    <React.Fragment key={col.id}>
                                      {rowIdx === 2 && (
                                        <tr className="bg-amber-100/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-extrabold text-[11px] text-center border-y-2 border-amber-300 dark:border-amber-700">
                                          <td colSpan={6} className="py-2 px-3 tracking-widest uppercase animate-pulse">
                                            ☕ 10:30 - 11:00 · Recreo de Mañana · 🛝 Patio a diario por pesado
                                          </td>
                                        </tr>
                                      )}
                                      {rowIdx === 4 && (
                                        <tr className="bg-orange-50/70 dark:bg-orange-950/20 text-orange-800 dark:text-orange-300 font-extrabold text-[11px] text-center">
                                          <td colSpan={6} className="py-1.5 px-3 tracking-widest uppercase">
                                            🍽️ 12:30 - 14:15 · Comedor Escolar, Catequesis y Descanso Mediodía
                                          </td>
                                        </tr>
                                      )}
                                      <tr className="bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                                        <td className="p-3 font-extrabold text-slate-800 dark:text-slate-200 bg-slate-50/60 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                                          <span className="block text-xs text-indigo-600 dark:text-indigo-400">{col.label}</span>
                                          <span className="block text-[10px] font-mono text-slate-500 dark:text-slate-400">{col.time}</span>
                                        </td>
                                        {[0, 1, 2, 3, 4].map((dIdx) => {
                                          const slot = teacherSched[String(dIdx)]?.[col.id];
                                          if (!slot) {
                                            return <td key={dIdx} className="p-2.5 text-slate-400 italic">—</td>;
                                          }
                                          const [typeCode, aula, materia] = slot;
                                          const isLectiva = typeCode === "L";
                                          const isDisp = typeCode === "D";
                                          return (
                                            <td key={dIdx} className="p-2 align-top">
                                              <div
                                                className={`p-2.5 rounded-xl border h-full transition ${
                                                  isLectiva
                                                    ? "bg-indigo-50/50 dark:bg-indigo-950/25 border-indigo-200/80 dark:border-indigo-500/30"
                                                    : isDisp
                                                    ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-500/30"
                                                    : "bg-slate-50 dark:bg-slate-950 border-slate-200/60 dark:border-slate-800 opacity-60"
                                                }`}
                                              >
                                                <div className="flex items-center justify-between gap-1 mb-1">
                                                  <span
                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                                      isLectiva
                                                        ? "bg-indigo-600 text-white"
                                                        : isDisp
                                                        ? "bg-emerald-600 text-white"
                                                        : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                                    }`}
                                                  >
                                                    {isLectiva ? (aula !== "Sin Aula" ? formatShortAula(aula) : "Aula") : isDisp ? "🟢 Apoyo" : "Libre"}
                                                  </span>
                                                </div>
                                                <p className="font-extrabold text-xs text-slate-900 dark:text-white leading-snug">
                                                  {isLectiva ? materia : isDisp ? "Disponibilidad / Sustitución" : "Sin sesión lectiva"}
                                                </p>
                                              </div>
                                            </td>
                                          );
                                        })}
                                      </tr>
                                    </React.Fragment>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (() => {
                      const isInfTeacher = currentTeacher?.stage === "Infantil";
                      const teacherLetter = INFANTIL_TUTOR_LETTERS[currentTeacher?.id] || null;
                      const periodCols = (isInfTeacher ? SCHEDULE_PERIOD_COLUMNS_INFANTIL : SCHEDULE_PERIOD_COLUMNS).filter(c => !c.isBreak);
                      const activeWeekObj = INFANTIL_PATIO_WEEKS_NOVEMBER_2026.find(w => w.id === selectedInfantilPatioWeek) || INFANTIL_PATIO_WEEKS_NOVEMBER_2026[0];

                      return (
                        <div className="space-y-4">
                          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                            <table className="table-fixed w-full text-left border-collapse min-w-[760px]">
                              <thead>
                                <tr className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                                  <th className="p-3 w-32 shrink-0">Hora / Tramo</th>
                                  {dayNames.map((dName, idx) => (
                                    <th key={dName} className={`p-3 w-[17.6%] ${currentTime.getDay() - 1 === idx ? "text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30" : ""}`}>
                                      {dName} {currentTime.getDay() - 1 === idx && " (Hoy)"}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                                {periodCols.map((col, rowIdx) => (
                                  <React.Fragment key={col.id}>
                                    {rowIdx === 2 && (
                                      isInfTeacher ? (
                                        <tr className="bg-amber-50/60 dark:bg-amber-950/20 text-center border-y border-amber-200/60 dark:border-amber-900/40">
                                          <td className="py-1.5 px-2.5 font-bold text-amber-900 dark:text-amber-200 bg-amber-100/40 dark:bg-amber-950/40 border-r border-slate-200 dark:border-slate-800 text-left whitespace-nowrap">
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="text-[11px] font-black text-amber-800 dark:text-amber-300">☕ 10:00 - 10:30</span>
                                              <button
                                                type="button"
                                                onClick={() => setShowInfantilPatioMonthGrid(true)}
                                                className="text-[9px] font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                                                title="Abrir cuadrante de patios de Infantil"
                                              >
                                                Mes ↗
                                              </button>
                                            </div>
                                          </td>
                                          {activeWeekObj.days.map((dayInfo, dIdx) => {
                                            if (!dayInfo.date) {
                                              return <td key={dIdx} className="py-1 px-2 text-center text-slate-400 text-xs">—</td>;
                                            }
                                            if (dayInfo.festivo) {
                                              return (
                                                <td key={dIdx} className="py-1 px-2 text-center">
                                                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                                    Festivo ({dayInfo.date})
                                                  </span>
                                                </td>
                                              );
                                            }
                                            const isDuty = teacherLetter && dayInfo.turno === teacherLetter;
                                            return (
                                              <td key={dIdx} className="py-1 px-2 text-center align-middle">
                                                {isDuty ? (
                                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-600 text-white shadow-xs">
                                                    ⭐ 🛝 Patio (Turno {dayInfo.turno})
                                                  </span>
                                                ) : (
                                                  <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                                                    Recreo ({dayInfo.turno})
                                                  </span>
                                                )}
                                              </td>
                                            );
                                          })}
                                        </tr>
                                      ) : currentTeacher?.id === "mvazquez" ? (
                                        <tr className="bg-rose-50/60 dark:bg-rose-950/20 text-center border-y border-rose-200/60 dark:border-rose-900/40">
                                          <td className="py-1.5 px-2.5 font-bold text-rose-900 dark:text-rose-200 bg-rose-100/40 dark:bg-rose-950/40 border-r border-slate-200 dark:border-slate-800 text-left whitespace-nowrap">
                                            <span className="text-[11px] font-black text-rose-800 dark:text-rose-300">☕ 10:30 - 11:00</span>
                                          </td>
                                          {[0, 1, 2, 3, 4].map((dIdx) => (
                                            <td key={dIdx} className="py-1 px-2 text-center align-middle">
                                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-500 text-white shadow-xs">
                                                🛝 Patio por CULPA de Dani
                                              </span>
                                            </td>
                                          ))}
                                        </tr>
                                      ) : currentTeacher?.id === "dasenjo" ? (
                                        <tr className="bg-amber-50/60 dark:bg-amber-950/20 text-center border-y border-amber-200/60 dark:border-amber-900/40">
                                          <td className="py-1.5 px-2.5 font-bold text-amber-900 dark:text-amber-200 bg-amber-100/40 dark:bg-amber-950/40 border-r border-slate-200 dark:border-slate-800 text-left whitespace-nowrap">
                                            <span className="text-[11px] font-black text-amber-800 dark:text-amber-300">☕ 10:30 - 11:00</span>
                                          </td>
                                          {[0, 1, 2, 3, 4].map((dIdx) => (
                                            <td key={dIdx} className="py-1 px-2 text-center align-middle">
                                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-400 text-slate-950 shadow-xs">
                                                🛝 Patio (a diario x pesado)
                                              </span>
                                            </td>
                                          ))}
                                        </tr>
                                      ) : (() => {
                                        const primPatio = getPrimariaPatioInfo(currentTeacher?.id, nowDateObj);
                                        if (primPatio.hasPatioAssigned) {
                                          return (
                                            <tr className="bg-emerald-50/60 dark:bg-emerald-950/20 text-center border-y border-emerald-200/60 dark:border-emerald-900/40">
                                              <td className="py-1.5 px-2.5 font-bold text-emerald-900 dark:text-emerald-200 bg-emerald-100/40 dark:bg-emerald-950/40 border-r border-slate-200 dark:border-slate-800 text-left whitespace-nowrap">
                                                <div className="flex items-center justify-between gap-1">
                                                  <span className="text-[11px] font-black text-emerald-800 dark:text-emerald-300">☕ 10:30 - 11:00</span>
                                                  <button
                                                    type="button"
                                                    onClick={() => setShowPrimariaPatioGrid(true)}
                                                    className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                                    title="Abrir cuadrante general de Primaria"
                                                  >
                                                    General ↗
                                                  </button>
                                                </div>
                                              </td>
                                              {[0, 1, 2, 3, 4].map((dIdx) => {
                                                const isDutyDay = dIdx === primPatio.assignment.dayIdx;
                                                return (
                                                  <td key={dIdx} className="py-1 px-2 text-center align-middle">
                                                    {isDutyDay ? (
                                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-600 text-white shadow-xs">
                                                        ⭐ 🛝 Fila y Patio ({primPatio.assignment.space})
                                                      </span>
                                                    ) : (
                                                      <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                                                        Recreo
                                                      </span>
                                                    )}
                                                  </td>
                                                );
                                              })}
                                            </tr>
                                          );
                                        }
                                        return (
                                          <tr className="bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 font-extrabold text-[11px] text-center border-y border-amber-200/40 dark:border-amber-900/40">
                                            <td colSpan={6} className="py-1 px-3 tracking-wider uppercase text-[10px]">
                                              ☕ 10:30 - 11:00 · Recreo
                                            </td>
                                          </tr>
                                        );
                                      })()
                                    )}
                                    {rowIdx === 4 && (
                                      <tr className="bg-orange-50/70 dark:bg-orange-950/20 text-orange-800 dark:text-orange-300 font-extrabold text-[11px] text-center">
                                        <td colSpan={6} className="py-1.5 px-3 tracking-widest uppercase">
                                          {isInfTeacher
                                            ? "🍽️ 12:15 - 14:00 · Comedor Infantil y Descanso"
                                            : "🍽️ 12:30 - 14:15 · Comedor Escolar, Catequesis y Descanso Mediodía"}
                                        </td>
                                      </tr>
                                    )}
                                    <tr className="bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                                      <td className="p-3 font-extrabold text-slate-800 dark:text-slate-200 bg-slate-50/60 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                                        <span className={`block text-xs font-black ${isInfTeacher ? "text-emerald-600 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"}`}>
                                          {col.label}
                                        </span>
                                        <span className="block text-[10px] font-mono text-slate-500 dark:text-slate-400">{col.time}</span>
                                      </td>
                                      {[0, 1, 2, 3, 4].map((dIdx) => {
                                        const slot = teacherSched[String(dIdx)]?.[col.id];
                                        if (!slot) {
                                          return <td key={dIdx} className="p-2.5 text-slate-400 italic text-center">—</td>;
                                        }
                                        const [typeCode, aula, materia] = slot;
                                        const isLectiva = typeCode === "L";
                                        const isDisp = typeCode === "D";
                                        return (
                                          <td key={dIdx} className="p-2 align-top">
                                            <div
                                              className={`p-2.5 rounded-xl border h-full transition ${
                                                isLectiva
                                                  ? isInfTeacher
                                                    ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-500/30"
                                                    : "bg-indigo-50/50 dark:bg-indigo-950/25 border-indigo-200/80 dark:border-indigo-500/30"
                                                  : isDisp
                                                  ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-500/30"
                                                  : "bg-slate-50 dark:bg-slate-950 border-slate-200/60 dark:border-slate-800 opacity-60"
                                              }`}
                                            >
                                              <div className="flex items-center justify-between gap-1 mb-1">
                                                <span
                                                  className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                                    isLectiva
                                                      ? isInfTeacher ? "bg-emerald-600 text-white cursor-pointer hover:bg-emerald-500" : "bg-indigo-600 text-white cursor-pointer hover:bg-indigo-500"
                                                      : isDisp
                                                      ? "bg-emerald-600 text-white cursor-pointer hover:bg-emerald-500"
                                                      : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                                  }`}
                                                  onClick={() => {
                                                    if (aula && SCHOOL_CLASSROOMS.some(c => aula.includes(c))) {
                                                      const targetAula = SCHOOL_CLASSROOMS.find(c => aula.includes(c)) || aula;
                                                      setSelectedViewClassroom(targetAula);
                                                      setScheduleCenterTab("classroom");
                                                    }
                                                  }}
                                                  title={aula ? `Ver horario de ${aula}` : ""}
                                                >
                                                  {isLectiva
                                                    ? (aula !== "Sin Aula" ? formatShortAula(aula) : "Aula")
                                                    : isDisp
                                                    ? (aula ? `🟢 ${formatShortAula(aula)}` : "🟢 Apoyo")
                                                    : "Libre"}
                                                </span>
                                              </div>
                                              <p className="font-extrabold text-xs text-slate-900 dark:text-white leading-snug" title={materia}>
                                                {isLectiva ? formatShortSubject(materia) : isDisp ? (materia || "Disponibilidad / Sustitución") : "Sin sesión lectiva"}
                                              </p>
                                              {(() => {
                                                const supportList = isLectiva && currentTeacher && aula
                                                  ? getSupportForSession(dIdx, col.id, aula, currentTeacher.id)
                                                  : [];
                                                if (supportList.length === 0) return null;
                                                return (
                                                  <div className="mt-1">
                                                    <span
                                                      className="inline-flex items-center gap-1 text-[9.5px] font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 px-1.5 py-0.5 rounded-md leading-tight"
                                                      title={`Docente(s) de apoyo: ${formatSupportText(supportList)}`}
                                                    >
                                                      <span>🤝</span>
                                                      <span className="truncate max-w-[130px]">Apoyo: {formatSupportText(supportList)}</span>
                                                    </span>
                                                  </div>
                                                );
                                              })()}
                                            </div>
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  </React.Fragment>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              {/* TAB 3: HORARIO POR CURSO / AULA */}
              {scheduleCenterTab === "classroom" && (() => {
                const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

                return (
                  <div className="space-y-4">
                    {/* Selector de Aulas organizado por Etapa: Infantil y Primaria */}
                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Selecciona Curso y Grupo:
                        </span>
                        <span className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                          INFANTIL_CLASSROOMS.includes(selectedViewClassroom)
                            ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                            : "bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700"
                        }`}>
                          Aula activa: {selectedViewClassroom}
                        </span>
                      </div>

                      {/* Grupo Infantil */}
                      <div>
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1.5 flex items-center gap-1.5">
                          <span>👶</span>
                          <span>Educación Infantil (9 Aulas):</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {INFANTIL_CLASSROOMS.map((aula) => (
                            <button
                              key={aula}
                              type="button"
                              onClick={() => setSelectedViewClassroom(aula)}
                              title={aula}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition ${
                                selectedViewClassroom === aula
                                  ? "bg-emerald-600 text-white shadow-xs scale-105"
                                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-emerald-200/80 dark:border-emerald-900/40 hover:border-emerald-500"
                              }`}
                            >
                              {formatShortAula(aula)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Grupo Primaria */}
                      <div>
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 mb-1.5 flex items-center gap-1.5">
                          <span>🎒</span>
                          <span>Educación Primaria (18 Aulas):</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PRIMARIA_CLASSROOMS.map((aula) => (
                            <button
                              key={aula}
                              type="button"
                              onClick={() => setSelectedViewClassroom(aula)}
                              title={aula}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition ${
                                selectedViewClassroom === aula
                                  ? "bg-indigo-600 text-white shadow-xs scale-105"
                                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-400"
                              }`}
                            >
                              {formatShortAula(aula)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Tabla del Horario del Grupo */}
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                      <table className="w-full text-left border-collapse min-w-[720px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                            <th className="p-3 w-36">Hora / Tramo</th>
                            {dayNames.map((dName, idx) => (
                              <th key={dName} className={`p-3 ${currentTime.getDay() - 1 === idx ? "text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30" : ""}`}>
                                {dName} {currentTime.getDay() - 1 === idx && " (Hoy)"}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                          {(() => {
                            const isInfAula = INFANTIL_CLASSROOMS.includes(selectedViewClassroom);
                            const periodCols = (isInfAula ? SCHEDULE_PERIOD_COLUMNS_INFANTIL : SCHEDULE_PERIOD_COLUMNS).filter(c => !c.isBreak);

                            return periodCols.map((col, rowIdx) => (
                              <React.Fragment key={col.id}>
                                {rowIdx === 2 && (
                                  isInfAula ? (() => {
                                    const aulaLetter = selectedViewClassroom.trim().slice(-1);
                                    const activeWeekObj = INFANTIL_PATIO_WEEKS_NOVEMBER_2026.find(w => w.id === selectedInfantilPatioWeek) || INFANTIL_PATIO_WEEKS_NOVEMBER_2026[0];

                                    return (
                                      <tr className="bg-amber-50/70 dark:bg-amber-950/30 border-y-2 border-amber-300 dark:border-amber-700">
                                        <td className="p-3 font-extrabold text-amber-950 dark:text-amber-200 bg-amber-100/60 dark:bg-amber-950/60 border-r border-slate-200 dark:border-slate-800">
                                          <span className="block text-xs font-black text-amber-800 dark:text-amber-300">☕ 10:00 - 10:30</span>
                                          <span className="block text-[10px] font-bold text-amber-700 dark:text-amber-400">Recreo · Patio</span>
                                          <span className="block text-[9px] font-mono text-amber-600 dark:text-amber-500 opacity-90 mt-0.5">{activeWeekObj.label.split(" · ")[1]}</span>
                                        </td>
                                        {activeWeekObj.days.map((dayInfo, dIdx) => {
                                          if (!dayInfo.date) {
                                            return <td key={dIdx} className="p-2 text-center text-slate-400 italic">—</td>;
                                          }
                                          if (dayInfo.festivo) {
                                            return (
                                              <td key={dIdx} className="p-2 text-center">
                                                <div className="py-2 px-1 rounded-xl bg-rose-100/80 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-[11px] font-extrabold">
                                                  <span>🛑 Festivo</span>
                                                  <span className="block text-[9px] font-mono opacity-80">Día {dayInfo.date}</span>
                                                </div>
                                              </td>
                                            );
                                          }
                                          const isTutoraDuty = aulaLetter && dayInfo.turno === aulaLetter;
                                          const bgBadge = dayInfo.turno === "A"
                                            ? "bg-blue-600 text-white"
                                            : dayInfo.turno === "B"
                                            ? "bg-amber-400 text-slate-950"
                                            : "bg-emerald-600 text-white";

                                          return (
                                            <td key={dIdx} className="p-2 align-middle text-center">
                                              {isTutoraDuty ? (
                                                <div className="p-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-white font-black shadow-sm border border-emerald-400 ring-2 ring-emerald-300 flex flex-col items-center justify-center gap-0.5 animate-pulse">
                                                  <span className="text-[10px] uppercase tracking-wider font-extrabold bg-white/20 px-1.5 py-0.2 rounded-full">
                                                    Día {dayInfo.date} · Turno {dayInfo.turno}
                                                  </span>
                                                  <span className="text-xs font-black flex items-center gap-1 mt-0.5">
                                                    ⭐ Patio Tutora ({aulaLetter})
                                                  </span>
                                                </div>
                                              ) : (
                                                <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold flex flex-col items-center justify-center gap-0.5">
                                                  <div className="flex items-center gap-1">
                                                    <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${bgBadge}`}>
                                                      Turno {dayInfo.turno}
                                                    </span>
                                                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                                      Día {dayInfo.date}
                                                    </span>
                                                  </div>
                                                  <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">
                                                    Patio otra tutora
                                                  </span>
                                                </div>
                                              )}
                                            </td>
                                          );
                                        })}
                                      </tr>
                                    );
                                  })() : (
                                    <tr className="bg-amber-50/70 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 font-extrabold text-[11px] text-center">
                                      <td colSpan={6} className="py-1.5 px-3 tracking-widest uppercase">
                                        ☕ 10:30 - 11:00 · Recreo de Mañana (Patio)
                                      </td>
                                    </tr>
                                  )
                                )}
                                {rowIdx === 4 && (
                                  <tr className="bg-orange-50/70 dark:bg-orange-950/20 text-orange-800 dark:text-orange-300 font-extrabold text-[11px] text-center">
                                    <td colSpan={6} className="py-1.5 px-3 tracking-widest uppercase">
                                      {isInfAula
                                        ? "🍽️ 12:15 - 14:00 · Comedor Infantil y Descanso"
                                        : "🍽️ 12:30 - 14:15 · Comedor Escolar, Catequesis y Descanso Mediodía"}
                                    </td>
                                  </tr>
                                )}
                                <tr className="bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                                  <td className="p-3 font-extrabold text-slate-800 dark:text-slate-200 bg-slate-50/60 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                                    <span className={`block text-xs font-black ${isInfAula ? "text-emerald-600 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"}`}>
                                      {col.label}
                                    </span>
                                    <span className="block text-[10px] font-mono text-slate-500 dark:text-slate-400">{col.time}</span>
                                  </td>
                                  {[0, 1, 2, 3, 4].map((dIdx) => {
                                    const rawMatches = [];
                                    SCHOOL_TEACHERS.forEach((t) => {
                                      const slot = TEACHER_SCHEDULES[t.id]?.[String(dIdx)]?.[col.id];
                                      if (slot && slot[0] === "L" && slot[1] === selectedViewClassroom) {
                                        rawMatches.push({ teacher: t, materia: slot[2] });
                                      }
                                    });

                                    const matches = [];
                                    const seen = new Set();
                                    rawMatches.forEach(m => {
                                      if (m.teacher.id === "mparras" || m.teacher.id === "plozano") {
                                        if (!seen.has("mparras_group")) {
                                          seen.add("mparras_group");
                                          matches.push({
                                            teacher: { ...m.teacher, name: "Mª Jesús Parras / Paula Lozano" },
                                            materia: m.materia
                                          });
                                        }
                                      } else if (m.teacher.id === "jos7" || m.teacher.id === "colivares") {
                                        if (!seen.has("jos7_group")) {
                                          seen.add("jos7_group");
                                          matches.push({
                                            teacher: { ...m.teacher, name: "José Manuel Santos / Casandra Olivares" },
                                            materia: m.materia
                                          });
                                        }
                                      } else if (m.teacher.id === "ipena" || m.teacher.id === "feli") {
                                        if (!seen.has("ipena_group")) {
                                          seen.add("ipena_group");
                                          matches.push({
                                            teacher: { ...m.teacher, name: "Feli / Isabel Peña" },
                                            materia: m.materia
                                          });
                                        }
                                      } else if (!seen.has(m.teacher.id)) {
                                        seen.add(m.teacher.id);
                                        matches.push(m);
                                      }
                                    });

                                    return (
                                      <td key={dIdx} className="p-2 align-top">
                                        {matches.length === 0 ? (
                                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 text-slate-400 italic text-[11px]">
                                            — Sin asignar
                                          </div>
                                        ) : (
                                          <div className="space-y-1.5">
                                            {matches.map((m, mIdx) => (
                                              <button
                                                key={mIdx}
                                                type="button"
                                                onClick={() => {
                                                  setSelectedViewTeacherId(m.teacher.id);
                                                  setScheduleCenterTab("teacher");
                                                }}
                                                className={`w-full text-left p-2.5 rounded-xl border transition group hover:shadow-xs ${
                                                  isInfAula
                                                    ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-500/30 hover:border-emerald-500"
                                                    : "bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-500/30 hover:border-indigo-500"
                                                }`}
                                              >
                                                <p className={`font-extrabold text-xs text-slate-900 dark:text-white ${
                                                  isInfAula ? "group-hover:text-emerald-700 dark:group-hover:text-emerald-400" : "group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                                                }`} title={m.materia}>
                                                  {formatShortSubject(m.materia)}
                                                </p>
                                                <p className={`text-[10px] font-bold truncate mt-0.5 ${
                                                  isInfAula ? "text-emerald-700 dark:text-emerald-300" : "text-indigo-700 dark:text-indigo-300"
                                                }`}>
                                                  👩‍🏫 {m.teacher.name}
                                                </p>
                                                {(() => {
                                                  const supportList = getSupportForSession(dIdx, col.id, selectedViewClassroom);
                                                  if (supportList.length === 0) return null;
                                                  return (
                                                    <div className="mt-1">
                                                      <span
                                                        className="inline-flex items-center gap-1 text-[9.5px] font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 px-1.5 py-0.5 rounded-md leading-tight"
                                                        title={`Docente(s) de apoyo asignado(s): ${formatSupportText(supportList)}`}
                                                      >
                                                        <span>🤝</span>
                                                        <span className="truncate max-w-[130px]">Apoyo: {formatSupportText(supportList)}</span>
                                                      </span>
                                                    </div>
                                                  );
                                                })()}
                                              </button>
                                            ))}
                                          </div>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              </React.Fragment>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* TAB: OFRENDA A SANTA MARÍA DE LA ALMUDENA 2026 */}
              {scheduleCenterTab === "ofrenda" && (
                <div className="space-y-4">
                  {/* Cabecera Informativa */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-pink-600 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">💐</span>
                      <div>
                        <h4 className="font-extrabold text-base sm:text-lg leading-tight">
                          Horarios de la Ofrenda a Santa María de la Almudena 2026
                        </h4>
                        <p className="text-xs text-amber-100 font-medium">
                          Viernes 6 de noviembre y Martes 10 de noviembre · Ed. Infantil y Ed. Primaria en el colegio
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-xl bg-white/20 text-white text-xs font-bold backdrop-blur-sm border border-white/25">
                        27 Aulas organizadas
                      </span>
                    </div>
                  </div>

                  {/* Filtros de Día y Etapa */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 p-2 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 font-extrabold">
                        Día:
                      </span>
                      <button
                        type="button"
                        onClick={() => setOfrendaDayFilter("all")}
                        className={`px-3 py-1.5 rounded-xl transition ${
                          ofrendaDayFilter === "all"
                            ? "bg-rose-600 text-white font-black shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        }`}
                      >
                        🗓️ Ambos Días (Comparativa)
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfrendaDayFilter("nov6")}
                        className={`px-3 py-1.5 rounded-xl transition ${
                          ofrendaDayFilter === "nov6"
                            ? "bg-rose-600 text-white font-black shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        }`}
                      >
                        🌸 Viernes 6 Nov (12 franjas)
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfrendaDayFilter("nov10")}
                        className={`px-3 py-1.5 rounded-xl transition ${
                          ofrendaDayFilter === "nov10"
                            ? "bg-rose-600 text-white font-black shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        }`}
                      >
                        🌸 Martes 10 Nov (11 franjas)
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 font-extrabold">
                        Etapa:
                      </span>
                      <button
                        type="button"
                        onClick={() => setOfrendaStageFilter("all")}
                        className={`px-2.5 py-1 rounded-lg text-xs transition ${
                          ofrendaStageFilter === "all"
                            ? "bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-extrabold"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        }`}
                      >
                        Todas
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfrendaStageFilter("Infantil")}
                        className={`px-2.5 py-1 rounded-lg text-xs transition ${
                          ofrendaStageFilter === "Infantil"
                            ? "bg-pink-600 text-white font-extrabold"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        }`}
                      >
                        Infantil
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfrendaStageFilter("1-3")}
                        className={`px-2.5 py-1 rounded-lg text-xs transition ${
                          ofrendaStageFilter === "1-3"
                            ? "bg-indigo-600 text-white font-extrabold"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        }`}
                      >
                        1.º a 3.º EP
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfrendaStageFilter("4-6")}
                        className={`px-2.5 py-1 rounded-lg text-xs transition ${
                          ofrendaStageFilter === "4-6"
                            ? "bg-indigo-600 text-white font-extrabold"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        }`}
                      >
                        4.º a 6.º EP
                      </button>
                    </div>
                  </div>

                  {/* Tabla Principal */}
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-slate-900">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                          <th className="p-3 w-40 text-center">Franja Horaria</th>
                          {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov6") && (
                            <th className="p-3 text-center text-rose-700 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20">
                              🌸 6 de noviembre (Viernes)
                            </th>
                          )}
                          {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov10") && (
                            <th className="p-3 text-center text-amber-700 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20">
                              🌸 10 de noviembre (Martes)
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                        {OFRENDA_ALMUDENA_DATA.map((slot, rIdx) => {
                          const nowMins = nowDateObj.getHours() * 60 + nowDateObj.getMinutes();
                          const [sH, sM] = slot.start.split(":").map(Number);
                          const [eH, eM] = slot.end.split(":").map(Number);
                          const isNowActive = (nowDateObj.getMonth() === 10 && (nowDateObj.getDate() === 6 || nowDateObj.getDate() === 10)) &&
                                              nowMins >= (sH * 60 + sM) && nowMins < (eH * 60 + eM);

                          // Filtrado por etapa
                          const matchStageNov6 = !slot.nov6 ? false :
                            ofrendaStageFilter === "all" ? true :
                            ofrendaStageFilter === "Infantil" ? slot.nov6.stage === "Infantil" :
                            ofrendaStageFilter === "1-3" ? (slot.nov6.stage === "Primaria" && /^[123]/.test(slot.nov6.group)) :
                            ofrendaStageFilter === "4-6" ? (slot.nov6.stage === "Primaria" && /^[456]/.test(slot.nov6.group)) : true;

                          const matchStageNov10 = !slot.nov10 ? false :
                            ofrendaStageFilter === "all" ? true :
                            ofrendaStageFilter === "Infantil" ? slot.nov10.stage === "Infantil" :
                            ofrendaStageFilter === "1-3" ? (slot.nov10.stage === "Primaria" && /^[123]/.test(slot.nov10.group)) :
                            ofrendaStageFilter === "4-6" ? (slot.nov10.stage === "Primaria" && /^[456]/.test(slot.nov10.group)) : true;

                          if (ofrendaStageFilter !== "all" && !matchStageNov6 && !matchStageNov10) {
                            return null;
                          }

                          return (
                            <React.Fragment key={slot.id}>
                              {/* Separador de recreo antes de las 11:00 */}
                              {rIdx === 7 && (
                                <tr className="bg-amber-100/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-extrabold text-[11px] text-center border-y-2 border-amber-300 dark:border-amber-700">
                                  <td colSpan={ofrendaDayFilter === "all" ? 3 : 2} className="py-2 px-3 tracking-widest uppercase">
                                    ☕ 10:30 - 11:00 · Recreo Escolar y Patio de Alumnos
                                  </td>
                                </tr>
                              )}

                              <tr className={`transition ${
                                isNowActive
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 font-bold"
                                  : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                              }`}>
                                <td className="p-3 text-center bg-slate-50/70 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                                  <div className="flex items-center justify-center gap-1.5 font-mono text-xs font-black text-slate-800 dark:text-slate-200">
                                    <IconRenderer name="Clock" className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{slot.time}</span>
                                  </div>
                                  {isNowActive && (
                                    <span className="inline-block mt-1 px-2 py-0.2 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-600 text-white animate-pulse">
                                      En curso
                                    </span>
                                  )}
                                </td>

                                {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov6") && (
                                  <td className="p-2.5 align-middle">
                                    {slot.nov6 ? (
                                      <div
                                        className={`p-2.5 rounded-xl border transition ${
                                          slot.nov6.stage === "Infantil"
                                            ? "bg-pink-50/60 dark:bg-pink-950/25 border-pink-200 dark:border-pink-900/40"
                                            : "bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-900/40"
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-1.5 flex-wrap mb-1">
                                          <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                                            {slot.nov6.label}
                                          </span>
                                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase border ${
                                            slot.nov6.stage === "Infantil"
                                              ? "bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300 border-pink-200 dark:border-pink-800"
                                              : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                                          }`}>
                                            {slot.nov6.stage}
                                          </span>
                                        </div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                                          {slot.nov6.tutor ? `Tut: ${slot.nov6.tutor}` : "Grupo de alumnos"}
                                        </p>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400 italic text-center block">—</span>
                                    )}
                                  </td>
                                )}

                                {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov10") && (
                                  <td className="p-2.5 align-middle">
                                    {slot.nov10 ? (
                                      <div
                                        className={`p-2.5 rounded-xl border transition ${
                                          slot.nov10.stage === "Infantil"
                                            ? "bg-pink-50/60 dark:bg-pink-950/25 border-pink-200 dark:border-pink-900/40"
                                            : "bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-900/40"
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-1.5 flex-wrap mb-1">
                                          <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                                            {slot.nov10.label}
                                          </span>
                                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase border ${
                                            slot.nov10.stage === "Infantil"
                                              ? "bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300 border-pink-200 dark:border-pink-800"
                                              : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                                          }`}>
                                            {slot.nov10.stage}
                                          </span>
                                        </div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                                          {slot.nov10.tutor ? `Tut: ${slot.nov10.tutor}` : "Grupo de alumnos"}
                                        </p>
                                      </div>
                                    ) : (
                                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-center text-[11px] italic">
                                        Sin ofrenda (fin de jornada de ofrendas)
                                      </div>
                                    )}
                                  </td>
                                )}
                              </tr>
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Nota organizativa oficial */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                    <span className="text-base leading-none shrink-0 mt-0.5">ℹ️</span>
                    <div>
                      <p className="font-extrabold mb-0.5">Indicaciones de Dirección para el profesorado:</p>
                      <p className="text-[11px] leading-relaxed opacity-90">
                        La ofrenda floral se realiza directamente en el colegio por cursos. Cada grupo acude con su profesor/a o tutor/a a la capilla/altar preparado en la franja asignada de 15 minutos. Rogamos máxima puntualidad en los relevos para mantener la continuidad de la jornada.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: HORARIO DE APOYO · PROFESORADO (PRIMARIA) */}
              {scheduleCenterTab === "support" && (() => {
                const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
                const supportTeachersList = [
                  { id: "all", name: "Todos los Docentes" },
                  { id: "feli", name: "Feli (Isabel)" },
                  { id: "m654", name: "Carmen Ibáñez" },
                  { id: "p740", name: "Pilar Fuentes" },
                  { id: "pgonzalez", name: "Paula González" },
                  { id: "mar1", name: "Pilar Pérez" },
                  { id: "colivares", name: "Casandra Olivares" },
                  { id: "cduerto", name: "Cristina Duerto" }
                ];

                return (
                  <div className="space-y-4">
                    {/* Cabecera y Filtro por Docente */}
                    <div className="bg-amber-50/70 dark:bg-amber-950/25 p-4 rounded-2xl border border-amber-200 dark:border-amber-700/40 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="p-2 rounded-xl bg-amber-500 text-slate-950 font-black text-sm shrink-0">🤝</span>
                          <div>
                            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                              Horario de Apoyo · Profesorado
                            </h3>
                            <p className="text-xs text-amber-900 dark:text-amber-200 font-medium">
                              Distribución semanal por cursos, asignaturas y docentes de apoyo (Primaria)
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                          Filtrar Docente:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {supportTeachersList.map(st => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setSupportFilterTeacher(st.id)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                                supportFilterTeacher === st.id
                                  ? "bg-amber-500 text-slate-950 shadow-xs scale-105"
                                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-amber-400"
                              }`}
                            >
                              {st.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Tabla Oficial Matriz de Apoyo */}
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                      <table className="w-full text-left border-collapse min-w-[760px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                            <th className="p-3 w-40">Hora / Tramo</th>
                            {dayNames.map((dName, idx) => (
                              <th key={dName} className={`p-3 ${currentTime.getDay() - 1 === idx ? "text-amber-700 dark:text-amber-400 bg-amber-50/60 dark:bg-amber-950/30" : ""}`}>
                                {dName} {currentTime.getDay() - 1 === idx && " (Hoy)"}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                          {SCHEDULE_PERIOD_COLUMNS.map((col, rowIdx) => {
                            const pId = col.id;

                            if (rowIdx === 2) {
                              return (
                                <tr key="recreo-support-row" className="bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 font-extrabold text-[11px] text-center">
                                  <td colSpan={6} className="py-2 px-3 tracking-widest uppercase">
                                    ☕ 10:30 - 11:00 · Recreo de Mañana (Patio)
                                  </td>
                                </tr>
                              );
                            }
                            if (rowIdx === 4) {
                              return (
                                <tr key="comedor-support-row" className="bg-orange-50/80 dark:bg-orange-950/30 text-orange-900 dark:text-orange-200 font-extrabold text-[11px] text-center">
                                  <td colSpan={6} className="py-2 px-3 tracking-widest uppercase">
                                    🍽️ 12:30 - 14:15 · Comedor Escolar y Mediodía
                                  </td>
                                </tr>
                              );
                            }

                            return (
                              <tr key={pId} className="bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                                <td className="p-3 font-extrabold text-slate-800 dark:text-slate-200 bg-slate-50/60 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                                  <span className="block text-xs font-black text-amber-700 dark:text-amber-400">{col.label}</span>
                                  <span className="block text-[10px] font-mono text-slate-500 dark:text-slate-400">{col.time}</span>
                                </td>
                                {[0, 1, 2, 3, 4].map(dIdx => {
                                  const rawList = SCHOOL_SUPPORT_ASSIGNMENTS.filter(a => a.day === dIdx && a.period === pId);
                                  const filteredList = supportFilterTeacher === "all"
                                    ? rawList
                                    : rawList.filter(a => {
                                        if (supportFilterTeacher === "feli" || supportFilterTeacher === "ipena") {
                                          return a.teacherId === "ipena" || a.teacherId === "feli";
                                        }
                                        return a.teacherId === supportFilterTeacher;
                                      });

                                  return (
                                    <td key={dIdx} className="p-2 align-top">
                                      {filteredList.length === 0 ? (
                                        <div className="p-2 rounded-xl bg-slate-50/50 dark:bg-slate-950/40 text-slate-400 italic text-[11px]">
                                          —
                                        </div>
                                      ) : (
                                        <div className="space-y-1.5">
                                          {filteredList.map((sup, sIdx) => (
                                            <div
                                              key={sIdx}
                                              className="p-2 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-700/40 text-xs transition hover:shadow-xs"
                                            >
                                              <div className="flex items-center justify-between gap-1 mb-1">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    const firstAula = sup.aulas[0];
                                                    if (firstAula) {
                                                      setSelectedViewClassroom(firstAula);
                                                      setScheduleCenterTab("classroom");
                                                    }
                                                  }}
                                                  className="px-1.5 py-0.5 rounded text-[10px] font-black bg-indigo-600 text-white hover:bg-indigo-500 transition"
                                                  title={`Ver horario del grupo ${sup.aulas.join(" / ")}`}
                                                >
                                                  {formatShortAula(sup.aulas.join(" / "))}
                                                </button>
                                                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                                  {formatShortSubject(sup.materia)}
                                                </span>
                                              </div>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setSelectedViewTeacherId(sup.teacherId === "ipena" ? "feli" : sup.teacherId);
                                                  setScheduleCenterTab("teacher");
                                                }}
                                                className="font-extrabold text-amber-950 dark:text-amber-200 hover:text-amber-600 dark:hover:text-amber-400 text-[11px] block text-left transition"
                                                title={`Ver horario completo de ${(sup.teacherId === "ipena" || sup.teacherId === "feli") ? "Feli (Sustitución Isabel)" : sup.teacherName}`}
                                              >
                                                👩‍🏫 {(sup.teacherId === "ipena" || sup.teacherId === "feli") ? "Feli" : sup.teacherName}
                                                {sup.note && (
                                                  <span className="ml-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                                                    ({sup.note})
                                                  </span>
                                                )}
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
        );
        return isInlineRadar ? createPortal(node, radarSlotEl) : node;
      })()}

      {/* MODAL O ESPACIO INLINE: KIT DE AULA INTERACTIVO */}
      {(isClassroomKitOpen || isInlineAula) && (() => {
        const kitNode = (
        <div
          className={isInlineAula ? "flex-1 min-h-0 flex flex-col w-full h-full overflow-hidden" : "fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md"}
          role={isInlineAula ? "region" : "dialog"}
          aria-modal={isInlineAula ? undefined : "true"}
          aria-label="Kit de Aula Interactivo"
        >
          <div className={isInlineAula ? "w-full h-full flex-1 bg-white dark:bg-[#101013] overflow-hidden flex flex-col transition-all" : `${isKitFullscreen ? "w-full max-w-6xl min-h-[88vh]" : "w-full max-w-2xl"} bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all`}>
            {/* Cabecera del Kit */}
            <div className={`px-4 py-2.5 bg-white dark:bg-[#101013] border-b border-zinc-200/80 dark:border-white/[0.07] ${isInlineAula ? "" : "border-t-[3px] border-t-[#6D4C3D]"} flex items-center justify-between gap-3`}>
              <div className="flex items-center gap-2.5">
                <h3 className="font-semibold text-[13.5px] tracking-[-0.015em] text-zinc-900 dark:text-white leading-tight">
                  Aula, Pizarra Digital y Asistente DUA
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                {!isInlineAula && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsKitFullscreen(prev => !prev)}
                      className={`px-2.5 py-1 rounded-md border font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                        isKitFullscreen
                          ? "bg-zinc-900 text-white border-transparent"
                          : "bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-white/10"
                      }`}
                    >
                      <IconRenderer name={isKitFullscreen ? "Minimize2" : "Maximize2"} className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{isKitFullscreen ? "Compactar" : "Modo Pizarra"}</span>
                    </button>
                    <button
                      onClick={() => { setIsClassroomKitOpen(false); setIsKitFullscreen(false); }}
                      className="px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200 font-semibold text-xs transition cursor-pointer"
                    >
                      ✕ Cerrar
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Pestañas del Kit */}
            <div className="grid grid-cols-5 gap-1 p-2 bg-stone-100/80 dark:bg-slate-950 border-b border-stone-200 dark:border-slate-800 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => setActiveKitTab("timer")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeKitTab === "timer"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <IconRenderer name="Timer" className="w-4 h-4" />
                <span className="truncate">Temporizador</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveKitTab("traffic")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeKitTab === "traffic"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <IconRenderer name="Activity" className="w-4 h-4" />
                <span className="truncate">Semáforo</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveKitTab("random")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeKitTab === "random"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <IconRenderer name="Dices" className="w-4 h-4" />
                <span className="truncate">Sorteo & Grupos</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveKitTab("notes")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeKitTab === "notes"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <IconRenderer name="StickyNote" className="w-4 h-4" />
                <span className="truncate">Notas</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveKitTab("dua")}
                className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeKitTab === "dua"
                    ? "bg-white dark:bg-slate-900 text-tau shadow-2xs border border-tau"
                    : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                }`}
                title="Asistente Pedagógico DUA: Adaptaciones curriculares, rúbricas y dinámicas"
              >
                <IconRenderer name="Sparkles" className="w-4 h-4 text-tau" />
                <span className="truncate">Asistente DUA</span>
              </button>
            </div>

            {/* Contenido de cada herramienta */}
            <div className="p-5 overflow-y-auto space-y-5">
              {/* TAB 1: TEMPORIZADOR DE AULA */}
              {activeKitTab === "timer" && (
                <div className="text-center space-y-5">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {[1, 3, 5, 10, 15, 20, 30].map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => startTimerPreset(m)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 font-extrabold text-xs transition"
                      >
                        {m} min
                      </button>
                    ))}
                  </div>

                  <div className={`${isKitFullscreen ? "p-10 sm:p-16" : "p-6 sm:p-8"} rounded-3xl bg-slate-950 text-white border border-slate-800 shadow-inner relative overflow-hidden transition-all`}>
                    <div className={`${isKitFullscreen ? "text-7xl sm:text-9xl" : "text-5xl sm:text-7xl"} font-mono font-black tracking-wider text-amber-400 tabular-nums`}>
                      {String(Math.floor(timerSecondsLeft / 60)).padStart(2, "0")}:
                      {String(timerSecondsLeft % 60).padStart(2, "0")}
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                      {isTimerRunning ? "⏳ Cuenta atrás en curso (puedes cerrar esta ventana y seguirá en la barra superior)" : "Listo para iniciar"}
                    </p>
                    <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden mt-5">
                      <div
                        className="bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 h-full transition-all duration-1000"
                        style={{ width: `${timerTotalSeconds > 0 ? (timerSecondsLeft / timerTotalSeconds) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsTimerRunning(!isTimerRunning)}
                      className={`px-6 py-2.5 rounded-2xl font-extrabold text-xs text-white flex items-center gap-2 shadow transition ${
                        isTimerRunning ? "bg-amber-600 hover:bg-amber-500" : "bg-emerald-600 hover:bg-emerald-500"
                      }`}
                    >
                      <IconRenderer name={isTimerRunning ? "Pause" : "Play"} className="w-4 h-4" />
                      <span>{isTimerRunning ? "Pausar" : "Iniciar"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsTimerRunning(false);
                        setTimerSecondsLeft(timerTotalSeconds);
                      }}
                      className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition"
                    >
                      <IconRenderer name="RotateCcw" className="w-4 h-4" />
                      <span>Reiniciar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTimerSoundEnabled(!timerSoundEnabled)}
                      className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      title={timerSoundEnabled ? "Sonido final activado" : "Sonido silenciado"}
                    >
                      <IconRenderer name={timerSoundEnabled ? "Volume2" : "VolumeX"} className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: SEMÁFORO DE AMBIENTE DE AULA */}
              {activeKitTab === "traffic" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { id: "silence", label: "🔴 Silencio", desc: "Trabajo individual / Examen", color: "from-rose-600 to-red-700", ring: "ring-rose-500", emoji: "🤫" },
                      { id: "whisper", label: "🟡 Susurro", desc: "Hablamos bajito en parejas", color: "from-amber-500 to-orange-600", ring: "ring-amber-500", emoji: "🗣️" },
                      { id: "work", label: "🟢 Equipo", desc: "Trabajo cooperativo de grupo", color: "from-emerald-500 to-teal-600", ring: "ring-emerald-500", emoji: "🤝" },
                      { id: "tidy", label: "🔵 Recogida", desc: "Recogemos y miramos al frente", color: "from-blue-600 to-indigo-700", ring: "ring-blue-500", emoji: "✨" }
                    ].map(mode => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setTrafficMode(mode.id)}
                        className={`p-3 rounded-2xl border text-left transition ${
                          trafficMode === mode.id
                            ? `bg-slate-900 text-white border-transparent ring-2 ${mode.ring} shadow-md`
                            : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        <div className="font-extrabold text-xs">{mode.label}</div>
                        <div className="text-[10px] opacity-80 mt-0.5">{mode.desc}</div>
                      </button>
                    ))}
                  </div>

                  {(() => {
                    const activeInfo = {
                      silence: { title: "SILENCIO ABSOLUTO", subtitle: "Trabajamos de forma individual y concentrada", bg: "from-rose-600 via-red-600 to-rose-700", emoji: "🤫" },
                      whisper: { title: "MODO SUSURRO / PAREJAS", subtitle: "Hablamos en voz muy suave solo con nuestro compañero", bg: "from-amber-500 via-orange-500 to-amber-600", emoji: "🗣️" },
                      work: { title: "TRABAJO EN EQUIPO", subtitle: "Compartimos ideas respetando el turno de palabra", bg: "from-emerald-600 via-teal-600 to-emerald-700", emoji: "🤝" },
                      tidy: { title: "ATENCIÓN Y RECOGIDA", subtitle: "Guardamos el material, ordenamos la mesa y escuchamos", bg: "from-blue-600 via-indigo-600 to-blue-700", emoji: "✨" }
                    }[trafficMode];

                    return (
                      <div className={`p-8 sm:p-10 rounded-3xl bg-gradient-to-br ${activeInfo.bg} text-white text-center shadow-xl space-y-2`}>
                        <div className="text-5xl sm:text-6xl mb-2">{activeInfo.emoji}</div>
                        <h4 className="font-black text-xl sm:text-3xl tracking-wide uppercase">{activeInfo.title}</h4>
                        <p className="text-xs sm:text-sm text-white/90 font-medium">{activeInfo.subtitle}</p>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* TAB 3: SORTEO ALEATORIO DE ALUMNOS */}
              {activeKitTab === "random" && (
                <div className="text-center space-y-4">
                  <div className="flex items-center justify-center gap-3">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Número total de alumnos en clase:
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={60}
                      value={studentCount}
                      onChange={(e) => setStudentCount(e.target.value)}
                      className="w-20 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-center font-extrabold text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="p-8 rounded-3xl bg-slate-950 text-white border border-slate-800 shadow-inner">
                    <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold block mb-1">
                      Número de Lista Seleccionado
                    </span>
                    <div className={`text-6xl sm:text-7xl font-black font-mono ${isRollingStudent ? "text-slate-400 scale-95" : "text-emerald-400 scale-100"} transition-transform`}>
                      {pickedStudent !== null ? `#${pickedStudent}` : "🎲"}
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handlePickRandomStudent}
                      disabled={isRollingStudent}
                      className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow flex items-center gap-2 transition"
                    >
                      <IconRenderer name="Dices" className="w-4 h-4" />
                      <span>Sacar Alumno al Azar</span>
                    </button>
                    {pickedHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={() => { setPickedHistory([]); setPickedStudent(null); }}
                        className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold"
                      >
                        Reiniciar ronda ({pickedHistory.length}/{studentCount})
                      </button>
                    )}
                  </div>

                  {pickedHistory.length > 0 && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ya han salido en esta ronda: <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{pickedHistory.join(", ")}</span>
                    </div>
                  )}

                  {/* GENERADOR INSTANTÁNEO DE EQUIPOS COOPERATIVOS */}
                  <div className="pt-4 mt-2 border-t border-stone-200 dark:border-slate-800 text-left space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold text-stone-900 dark:text-white">
                          👥 Generador de Equipos Cooperativos
                        </h4>
                        <p className="text-[11px] text-stone-500 dark:text-slate-400">
                          Reparte los {studentCount} números de lista en grupos equilibrados al azar
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={teamSize}
                          onChange={(e) => setTeamSize(Number(e.target.value))}
                          className="px-2.5 py-1.5 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs font-bold text-stone-800 dark:text-slate-200 outline-none"
                        >
                          {[2, 3, 4, 5, 6].map(sz => (
                            <option key={sz} value={sz}>Equipos de {sz}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleGenerateTeams}
                          className="px-3 py-1.5 rounded-xl bg-tau text-white text-xs font-extrabold shadow-2xs transition cursor-pointer"
                        >
                          Formar equipos
                        </button>
                      </div>
                    </div>

                    {generatedTeams.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {generatedTeams.map((team, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-2xl bg-tau-soft border border-tau flex flex-col gap-1"
                          >
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-tau">
                              Equipo {idx + 1}
                            </span>
                            <span className="font-mono font-black text-xs sm:text-sm text-stone-900 dark:text-white">
                              {team.map(n => `#${n}`).join(" · ")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: BLOC DE NOTAS Y TAREAS RÁPIDAS DEL PROFESOR */}
              {activeKitTab === "notes" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                      <span>📝 Post-it Rápido Docente</span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Autoguardado local</span>
                    </label>
                    <textarea
                      rows={6}
                      value={teacherQuickNote}
                      onChange={(e) => setTeacherQuickNote(e.target.value)}
                      placeholder="Escribe aquí cualquier nota rápida del día (tutorías, recados, incidencias, ideas...)"
                      className="w-full p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-amber-500 leading-relaxed resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-slate-800 dark:text-slate-200 block">
                      ✅ Mis Tareas Pendientes ({teacherTodos.filter(t => !t.done).length})
                    </label>
                    <form onSubmit={handleAddTeacherTodo} className="flex gap-1.5">
                      <input
                        type="text"
                        value={newTodoInput}
                        onChange={(e) => setNewTodoInput(e.target.value)}
                        placeholder="Añadir tarea rápida..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-indigo-500"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs"
                      >
                        +
                      </button>
                    </form>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {teacherTodos.map(todo => (
                        <div
                          key={todo.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs"
                        >
                          <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={todo.done}
                              onChange={() =>
                                setTeacherTodos(prev =>
                                  prev.map(t => (t.id === todo.id ? { ...t, done: !t.done } : t))
                                )
                              }
                              className="rounded text-indigo-600"
                            />
                            <span className={`truncate ${todo.done ? "line-through text-slate-400" : "text-slate-800 dark:text-slate-200 font-medium"}`}>
                              {todo.text}
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setTeacherTodos(prev => prev.filter(t => t.id !== todo.id))}
                            className="text-slate-400 hover:text-rose-500 text-xs px-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: ASISTENTE DUA & ADAPTACIONES PEDAGÓGICAS */}
              {activeKitTab === "dua" && (() => {
                const filteredPrompts = duaSelectedCat === "all"
                  ? DUA_PROMPTS
                  : DUA_PROMPTS.filter(p => p.category === duaSelectedCat);

                // Build the prompt text replacing variables
                let finalPromptText = duaActivePrompt.template;
                (duaActivePrompt.variables || []).forEach(v => {
                  const val = duaVariables[v.key] || v.key;
                  finalPromptText = finalPromptText.split(v.key).join(val);
                });

                const handleCopyPrompt = () => {
                  navigator.clipboard.writeText(finalPromptText);
                  setIsDuaCopied(true);
                  setToastMessage("✨ ¡Prompt DUA copiado al portapapeles!");
                  setTimeout(() => setIsDuaCopied(false), 2500);
                  setTimeout(() => setToastMessage(null), 3000);
                };

                return (
                  <div className="space-y-4">
                    {/* Filtro por Categorías DUA */}
                    <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
                      {DUA_CATEGORIES.map(cat => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setDuaSelectedCat(cat.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                            duaSelectedCat === cat.id
                              ? "bg-purple-600 text-white shadow-xs"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          }`}
                        >
                          <IconRenderer name={cat.icon} className="w-3.5 h-3.5" />
                          <span>{cat.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                      {/* Lista de Plantillas DUA Disponibles */}
                      <div className="md:col-span-5 space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
                        {filteredPrompts.map(p => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setDuaActivePrompt(p);
                              setIsDuaCopied(false);
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border transition ${
                              duaActivePrompt.id === p.id
                                ? "bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-600 shadow-xs ring-1 ring-purple-400"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-purple-300"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 mb-0.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/40 px-2 py-0.2 rounded-md">
                                {p.stage}
                              </span>
                            </div>
                            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight">
                              {p.title}
                            </h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                              {p.description}
                            </p>
                          </button>
                        ))}
                      </div>

                      {/* Generador y Personalizador del Prompt */}
                      <div className="md:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
                        <div className="space-y-3">
                          <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
                            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>🪄 {duaActivePrompt.title}</span>
                            </h4>
                            <span className="text-[10px] text-slate-400">Personaliza y copia</span>
                          </div>

                          {/* Campos a rellenar */}
                          <div className="space-y-2">
                            {(duaActivePrompt.variables || []).map(v => (
                              <div key={v.key} className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                  {v.label}:
                                </label>
                                {v.key === "[TEXTO_ORIGINAL]" ? (
                                  <textarea
                                    rows={3}
                                    value={duaVariables[v.key] || ""}
                                    onChange={(e) => setDuaVariables(prev => ({ ...prev, [v.key]: e.target.value }))}
                                    placeholder={v.placeholder}
                                    className="w-full p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500 leading-normal resize-none"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    value={duaVariables[v.key] || ""}
                                    onChange={(e) => setDuaVariables(prev => ({ ...prev, [v.key]: e.target.value }))}
                                    placeholder={v.placeholder}
                                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500"
                                  />
                                )}
                              </div>
                            ))}
                          </div>

                          {/* Vista Previa del Prompt */}
                          <div className="space-y-1">
                            <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                              Prompt listo para Gemini / ChatGPT:
                            </label>
                            <div className="p-2.5 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] leading-relaxed max-h-36 overflow-y-auto border border-slate-800 select-all whitespace-pre-wrap">
                              {finalPromptText}
                            </div>
                          </div>
                        </div>

                        {/* Botones de Acción */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setDuaVariables({})}
                            className="text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          >
                            Limpiar campos
                          </button>
                          <div className="flex items-center gap-2">
                            <a
                              href="https://gemini.google.com/"
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5"
                              title="Abrir Google Gemini para pegar el prompt"
                            >
                              <span>Abrir Gemini ↗</span>
                            </a>
                            <button
                              type="button"
                              onClick={handleCopyPrompt}
                              className={`px-4 py-1.5 rounded-xl text-xs font-extrabold transition shadow-sm flex items-center gap-1.5 ${
                                isDuaCopied
                                  ? "bg-emerald-600 text-white scale-105"
                                  : "bg-purple-600 hover:bg-purple-500 text-white"
                              }`}
                            >
                              <IconRenderer name={isDuaCopied ? "Check" : "Copy"} className="w-3.5 h-3.5" />
                              <span>{isDuaCopied ? "¡Copiado!" : "Copiar Prompt DUA"}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
        );
        return isInlineAula ? createPortal(kitNode, aulaSlotEl) : kitNode;
      })()}

      {/* MODAL PALETA DE COMANDOS / SUPER BUSCADOR CTRL+K */}
      {isCommandPaletteOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-start justify-center pt-14 p-4 bg-slate-950/70 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Buscador de aplicaciones, semanas y herramientas"
          onClick={() => { setIsCommandPaletteOpen(false); setSearchQuery(""); }}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-indigo-500/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            
            <div className="flex items-center gap-3 px-5 py-4 border-b border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950">
              <IconRenderer name="Search" className="w-5 h-5 text-tau shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    e.preventDefault();
                    if (filteredSearchTeachers.length > 0) {
                      setSelectedViewTeacherId(filteredSearchTeachers[0].id);
                      setScheduleCenterTab("teacher");
                      setIsScheduleCenterOpen(true);
                      setIsCommandPaletteOpen(false);
                      setSearchQuery("");
                    } else if (filteredSearchClassrooms.length > 0) {
                      setSelectedViewClassroom(filteredSearchClassrooms[0]);
                      setScheduleCenterTab("classroom");
                      setIsScheduleCenterOpen(true);
                      setIsCommandPaletteOpen(false);
                      setSearchQuery("");
                    } else if (filteredSearchApps.length > 0) {
                      window.open(filteredSearchApps[0].url, "_blank");
                      setIsCommandPaletteOpen(false);
                      setSearchQuery("");
                    } else if (filteredSearchPlans.length > 0) {
                      setSelectedWeekId(filteredSearchPlans[0].id);
                      setIsEmailViewExpanded(true);
                      setIsCommandPaletteOpen(false);
                      setSearchQuery("");
                      setTimeout(() => {
                        document.getElementById("programacion-semanal")?.scrollIntoView({ behavior: "smooth" });
                      }, 100);
                    } else if (quickActionsList.length > 0) {
                      quickActionsList[0].action();
                      setIsCommandPaletteOpen(false);
                      setSearchQuery("");
                    }
                  }
                }}
                placeholder="Busca profesores, las 27 aulas (ej. 4 años B, 5ºEP-A), apps o circulares... (Enter para abrir)"
                className="w-full bg-transparent text-sm text-stone-900 dark:text-white outline-none placeholder-stone-400"
                autoFocus
              />
              <button
                onClick={() => { setIsCommandPaletteOpen(false); setSearchQuery(""); }}
                className="text-xs bg-stone-200 dark:bg-slate-800 text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white px-2 py-1 rounded-lg font-bold"
              >
                ESC
              </button>
            </div>

            <div className="p-4 max-h-[65vh] overflow-y-auto space-y-4">
              {/* ACCIONES RÁPIDAS SPOTLIGHT CUANDO NO HAY BÚSQUEDA */}
              {!searchQuery.trim() && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-tau mb-2 px-2">
                    ⚡ Acciones Rápidas del Claustro
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => { setActiveKitTab("timer"); setIsClassroomKitOpen(true); setIsCommandPaletteOpen(false); }}
                      className="flex items-center gap-2 p-2.5 rounded-2xl bg-stone-50 dark:bg-slate-950 hover:bg-tau-soft border border-stone-200 dark:border-slate-800 text-left transition cursor-pointer"
                    >
                      <span className="text-base">⏱️</span>
                      <span className="text-xs font-extrabold text-stone-800 dark:text-slate-100">Temporizador</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setActiveKitTab("traffic"); setIsClassroomKitOpen(true); setIsCommandPaletteOpen(false); }}
                      className="flex items-center gap-2 p-2.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-200/80 dark:border-emerald-500/30 text-left transition cursor-pointer"
                    >
                      <span className="text-base">🚦</span>
                      <span className="text-xs font-extrabold text-stone-800 dark:text-slate-100">Semáforo Ruido</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setActiveKitTab("dua"); setIsClassroomKitOpen(true); setIsCommandPaletteOpen(false); }}
                      className="flex items-center gap-2 p-2.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 hover:bg-purple-100 dark:hover:bg-purple-900/40 border border-purple-200/80 dark:border-purple-500/30 text-left transition"
                    >
                      <span className="text-base">🧠</span>
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">Asistente DUA</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRadarDay(activeDayForSchedule);
                        setSelectedRadarPeriod(livePeriodIdNow);
                        setScheduleCenterTab("radar");
                        setIsScheduleCenterOpen(true);
                        setIsCommandPaletteOpen(false);
                      }}
                      className="flex items-center gap-2 p-2.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200/80 dark:border-amber-500/30 text-left transition"
                    >
                      <span className="text-base">📡</span>
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">Radar en Vivo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRadarDay(activeDayForSchedule);
                        setScheduleCenterTab("substitutions");
                        setIsScheduleCenterOpen(true);
                        setIsCommandPaletteOpen(false);
                      }}
                      className="flex items-center gap-2 p-2.5 rounded-2xl bg-tau-soft hover:opacity-90 border border-tau text-left transition cursor-pointer"
                    >
                      <span className="text-base">🔄</span>
                      <span className="text-xs font-extrabold text-tau">Sustituciones</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const activePlan = weeklyPlans.find(p => p.isCurrent) || weeklyPlans[0];
                        if (activePlan) setSelectedWeekId(activePlan.id);
                        setIsEmailViewExpanded(true);
                        setIsCommandPaletteOpen(false);
                        setTimeout(() => {
                          document.getElementById("programacion-semanal")?.scrollIntoView({ behavior: "smooth" });
                        }, 100);
                      }}
                      className="flex items-center gap-2 p-2.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 border border-rose-200/80 dark:border-rose-500/30 text-left transition cursor-pointer"
                    >
                      <span className="text-base">✉️</span>
                      <span className="text-xs font-extrabold text-stone-800 dark:text-slate-100">Circular Semanal</span>
                    </button>
                  </div>
                </div>
              )}

              {/* RESULTADOS EN HORARIOS DE PROFESORES Y AULAS */}
              {(filteredSearchTeachers.length > 0 || filteredSearchClassrooms.length > 0) && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2 px-2">
                    🕒 Horarios Oficiales de Profesores y Cursos (con estado en vivo)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {filteredSearchTeachers.map((t) => {
                      const liveSt = getTeacherLiveStatus(t);
                      const livePillCls =
                        liveSt.state === "class"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : liveSt.state === "break" || liveSt.state === "lunch"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                          : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
                      return (
                      <button
                        key={`t-${t.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedViewTeacherId(t.id);
                          setScheduleCenterTab("teacher");
                          setIsScheduleCenterOpen(true);
                          setIsCommandPaletteOpen(false);
                          setSearchQuery("");
                        }}
                        className="text-left p-2.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-500/30 transition flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-extrabold text-xs text-slate-900 dark:text-white block truncate">
                            👨‍🏫 {t.name}
                          </span>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block truncate">
                            {t.dept}
                          </span>
                          {liveSt.label && (
                            <span className={`mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate max-w-full ${livePillCls}`}>
                              <span>{liveSt.state === "class" ? "🟢" : liveSt.state === "break" || liveSt.state === "lunch" ? "🟡" : "⚪"}</span>
                              <span className="truncate">{liveSt.label}</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 shrink-0">
                          Horario →
                        </span>
                      </button>
                      );
                    })}
                    {filteredSearchClassrooms.map((aula) => (
                      <button
                        key={`c-${aula}`}
                        type="button"
                        onClick={() => {
                          setSelectedViewClassroom(aula);
                          setScheduleCenterTab("classroom");
                          setIsScheduleCenterOpen(true);
                          setIsCommandPaletteOpen(false);
                          setSearchQuery("");
                        }}
                        className="text-left p-2.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-500/30 transition flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-extrabold text-xs text-slate-900 dark:text-white block">
                            🏫 Curso / Aula {aula}
                          </span>
                          <span className="text-[10px] text-amber-700 dark:text-amber-400 block">
                            Ver cuadrante de asignaturas y profesores
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 shrink-0">
                          Aula →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* RESULTADOS EN PROGRAMACIONES SEMANALES */}
              {filteredSearchPlans.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2 px-2">
                    📅 En Programaciones y Correos del Claustro ({filteredSearchPlans.length})
                  </h4>
                  <div className="space-y-1.5">
                    {filteredSearchPlans.map(wp => (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => {
                          setSelectedWeekId(wp.id);
                          setIsEmailViewExpanded(true);
                          setIsCommandPaletteOpen(false);
                          setSearchQuery("");
                          setTimeout(() => {
                            document.getElementById('programacion-semanal')?.scrollIntoView({ behavior: 'smooth' });
                          }, 100);
                        }}
                        className="w-full text-left p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-500/30 transition flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="font-extrabold text-xs text-slate-900 dark:text-white block truncate">{wp.weekTitle}</span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">{wp.summary}</span>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">Ver semana →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* APLICACIONES ESCOLARES */}
              {filteredSearchApps.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2 px-2">
                    Aplicaciones & Documentación
                  </h4>
                  <div className="space-y-1">
                    {filteredSearchApps.map(app => (
                      <a
                        key={app.id}
                        href={app.url}
                        target={app.pendingUrl ? "_self" : "_blank"}
                        rel="noreferrer"
                        onClick={() => setIsCommandPaletteOpen(false)}
                        className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50 dark:hover:bg-indigo-600/20 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white transition group"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center border text-xs ${app.color}`}>
                            <IconRenderer name={app.icon} className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-xs block group-hover:text-indigo-600 dark:group-hover:text-indigo-200">{app.title}</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{app.subtitle}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {app.shortcut && (
                            <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">
                              {app.shortcut}
                            </span>
                          )}
                          <IconRenderer name="ExternalLink" className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300" />
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* ACCIONES Y HERRAMIENTAS RÁPIDAS */}
              {quickActionsList.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-violet-600 dark:text-violet-400 mb-2 px-2">
                    ⚡ Herramientas de Aula y Acciones Rápidas
                  </h4>
                  <div className="space-y-1">
                    {quickActionsList.map(qa => (
                      <button
                        key={qa.id}
                        type="button"
                        onClick={() => {
                          setIsCommandPaletteOpen(false);
                          setSearchQuery("");
                          qa.action();
                        }}
                        className="w-full text-left flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 hover:bg-violet-50 dark:hover:bg-violet-500/15 border border-slate-200 dark:border-slate-800 transition"
                      >
                        <div>
                          <span className="font-bold text-xs text-slate-900 dark:text-white block">{qa.title}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{qa.subtitle}</span>
                        </div>
                        <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">Ejecutar →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* MARCADORES PERSONALES */}
              {filteredSearchBookmarks.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-2 px-2">
                    Mis Marcadores Personales
                  </h4>
                  <div className="space-y-1">
                    {filteredSearchBookmarks.map(bm => (
                      <a
                        key={bm.id}
                        href={bm.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setIsCommandPaletteOpen(false)}
                        className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/50 dark:bg-slate-950 hover:bg-amber-100 dark:hover:bg-amber-500/10 border border-amber-200 dark:border-slate-800 text-amber-900 dark:text-amber-200 transition"
                      >
                        <div className="flex items-center gap-3">
                          <IconRenderer name="Bookmark" className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <span className="font-bold text-xs">{bm.title}</span>
                        </div>
                        <IconRenderer name="ExternalLink" className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* MODAL ENLACE PENDIENTE */}
      {pendingAppModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Enlace en preparación"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/30 rounded-3xl shadow-2xl overflow-hidden text-center p-6 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center mx-auto">
              <IconRenderer name={pendingAppModal.icon} className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-200 dark:border-indigo-500/20">
                Aplicación Preparada en el Portal
              </span>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg mt-2">{pendingAppModal.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{pendingAppModal.subtitle}</p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-left text-xs text-slate-700 dark:text-slate-300 space-y-2">
              <p className="flex items-center gap-2 text-indigo-600 dark:text-indigo-300 font-semibold">
                <IconRenderer name="CheckCircle2" className="w-4 h-4 text-indigo-500" />
                <span>Estructura integrada en la barra lateral</span>
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                Cuando tengas listo el enlace (ej: Vercel, Google Site o Vercel App), dímelo por el chat y lo conectamos en 1 segundo.
              </p>
            </div>

            <button
              onClick={() => setPendingAppModal(null)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition"
            >
              Entendido, conectar cuando tenga el enlace
            </button>
          </div>
        </div>
      )}

      {/* MODAL INSTALAR APP PWA */}
      {isPwaModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Instalación de la aplicación San Buenaventura"
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/30 rounded-3xl shadow-2xl overflow-hidden p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center">
                  <IconRenderer name="Download" className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">📲 Instalar Portal San Buenaventura</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Acceso directo rápido en tu ordenador o móvil</p>
                </div>
              </div>
              <button onClick={() => setIsPwaModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold text-sm">✕</button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-500/10 rounded-2xl border border-indigo-200 dark:border-indigo-500/20 flex items-start gap-3">
                <span className="text-lg">💻</span>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block mb-0.5">En Chromebook / Windows / Mac (Google Chrome / Edge):</span>
                  <span>Haz clic en el icono de instalación <strong>"📥 Instalar"</strong> en el lado derecho de la barra de direcciones de tu navegador, o ve al menú de Chrome (⋮) &gt; <em>"Guardar y compartir"</em> &gt; <em>"Instalar aplicación"</em>.</span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-start gap-3">
                <span className="text-lg">📱</span>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block mb-0.5">En iPhone / iPad (Safari) o Android (Chrome):</span>
                  <span>En Safari, toca el botón <strong>Compartir (↑)</strong> y selecciona <strong>"Añadir a la pantalla de inicio"</strong>. En Android, toca (⋮) y selecciona <em>"Añadir a pantalla de inicio"</em>.</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsPwaModalOpen(false)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition"
            >
              Entendido, instalar en mi dispositivo
            </button>
          </div>
        </div>
      )}

      {/* MODAL AÑADIR MIS MARCADORES */}
      {isAddBookmarkOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Añadir marcador personal"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">📌 Añadir Marcador Personal</h3>
              <button onClick={() => setIsAddBookmarkOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddBookmark} className="p-6 space-y-4">
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Nombre del Enlace</label>
                <input
                  type="text"
                  value={bmTitle}
                  onChange={(e) => setBmTitle(e.target.value)}
                  placeholder="Ej. Mi Programación Didáctica 4º ESO"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">URL / Dirección Web</label>
                <input
                  type="text"
                  value={bmUrl}
                  onChange={(e) => setBmUrl(e.target.value)}
                  placeholder="Ej. drive.google.com o classroom.google.com"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition"
              >
                Guardar en Mis Marcadores
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PANEL ADMIN AVISOS */}
      {isAdminOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Panel de administración de avisos de dirección"
        >
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <IconRenderer name="ShieldCheck" className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight">Panel de Administración de Avisos</h3>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                    <span className={`w-2 h-2 rounded-full ${cloudStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : (cloudStatus === 'unauthorized' ? 'bg-amber-500' : 'bg-slate-400')}`}></span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      {cloudStatus === 'connected' 
                        ? 'Sincronizado en la nube (Firebase)' 
                        : (cloudStatus === 'unauthorized' ? 'Modo local (Pendiente configurar reglas en Firebase)' : 'Verificando nube...')}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => { setIsAdminOpen(false); setIsPinAuthenticated(false); setPinInput(""); }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            {!isPinAuthenticated ? (
              <form onSubmit={handlePinSubmit} className="p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center mx-auto">
                  <IconRenderer name="Lock" className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-base">Acceso Restringido para Dirección</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Introduce la clave de administración para publicar avisos.</p>
                </div>

                <div className="max-w-xs mx-auto">
                  <div className="relative flex items-center">
                    <input
                      type={showPinPassword ? "text" : "password"}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Introduce la clave de acceso"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-center text-sm font-mono text-slate-900 dark:text-white outline-none focus:border-amber-500 pr-10"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPinPassword(!showPinPassword)}
                      className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                      title={showPinPassword ? "Ocultar clave" : "Mostrar clave"}
                      tabIndex={-1}
                    >
                      <IconRenderer name={showPinPassword ? "EyeOff" : "Eye"} className="w-4 h-4" />
                    </button>
                  </div>
                  {pinError && <p className="text-xs text-rose-500 dark:text-rose-400 mt-2 font-medium">{pinError}</p>}
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition shadow"
                >
                  Desbloquear Panel Admin
                </button>
              </form>
            ) : (
              <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
                
                <form onSubmit={handleAddNotice} className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold text-xs text-amber-600 dark:text-amber-400 uppercase tracking-wider">+ Publicar Nuevo Aviso del Día</h4>
                  
                  {formError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300 text-xs font-semibold">
                      ⚠️ {formError}
                    </div>
                  )}

                  <div>
                    <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Título del Aviso *</label>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Ej. Cambio de aula para 3º Primaria hoy..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Contenido / Detalle *</label>
                    <textarea
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      placeholder="Escribe el mensaje explicativo para el equipo docente..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500 h-20"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Prioridad</label>
                      <select
                        value={newPriority}
                        onChange={(e) => setNewPriority(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
                      >
                        <option value="urgent">🔴 Urgente (Banner superior)</option>
                        <option value="important">🟡 Importante</option>
                        <option value="info">🔵 Informativo</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Firma</label>
                      <input
                        type="text"
                        value={newAuthor}
                        onChange={(e) => setNewAuthor(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">⏳ Caducidad</label>
                      <select
                        value={newExpiryDays}
                        onChange={(e) => setNewExpiryDays(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
                      >
                        <option value="never">Sin caducidad</option>
                        <option value="today">Hoy a las 23:59h</option>
                        <option value="3days">En 3 días</option>
                        <option value="7days">En 1 semana</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">🔗 Enlace / Documento Adjunto (Opcional)</label>
                      <input
                        type="url"
                        value={newLinkUrl}
                        onChange={(e) => setNewLinkUrl(e.target.value)}
                        placeholder="https://docs.google.com/..."
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Texto del Botón (Opcional)</label>
                      <input
                        type="text"
                        value={newLinkText}
                        onChange={(e) => setNewLinkText(e.target.value)}
                        placeholder="Ej: Abrir Hoja de Cálculo en Google Sheets"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition shadow"
                  >
                    Publicar Aviso en el Portal
                  </button>
                </form>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">Avisos Publicados Actualmente ({notices.length})</h4>
                    {notices.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearAllNotices}
                        className="text-[11px] text-rose-600 hover:text-rose-800 dark:text-rose-400 font-bold hover:underline"
                      >
                        🗑️ Limpiar todos
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {notices.map(n => (
                      <div key={n.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white block">{n.title}</span>
                            {n.expiresAt && <span className="text-[9px] bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 px-1.5 py-0.2 rounded border border-amber-200 dark:border-amber-500/30">⏳ Caduca automáticamente</span>}
                          </div>
                          <span className="text-[10px] text-slate-500">{n.author} · {n.date}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteNotice(n.id)}
                          className="px-2 py-1 bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 rounded-lg text-[11px] hover:bg-rose-200"
                        >
                          Eliminar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>
      )}

      {/* MODAL ACERTIJO / ENIGMA FRANCISCANO (2 FASES) */}
      {isRiddleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-lg bg-slate-900 border border-amber-500/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-white animate-slide-up">
            
            <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-amber-500/30">
              <div className="flex items-center gap-2">
                <span className="text-xl">📜</span>
                <h3 className="font-extrabold text-amber-400 text-sm tracking-wide">
                  El Enigma del Claustro Franciscano
                </h3>
              </div>
              <button
                onClick={() => { setIsRiddleOpen(false); setRiddle1Answer(""); setRiddle1Solved(false); setRiddle1Error(""); setRiddle2Answer(""); setRiddle2Solved(false); setRiddle2Error(""); }}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {!riddle1Solved ? (
                <form onSubmit={handleRiddle1Submit} className="space-y-4">
                  <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full w-fit">
                    <span>Fase 1</span> · <span>Desbloqueo del Manuscrito</span>
                  </div>
                  
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs leading-relaxed italic text-center">
                    "No busca la fama ni el aplauso vano, pero guía con paso firme y visión clara el destino del centro.<br/>
                    <span className="font-bold text-amber-300 not-italic block mt-2">¿Quién es aquel que sostiene el timón del colegio?</span>"
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1 font-semibold">Introduce la primera respuesta:</label>
                    <input
                      type="text"
                      value={riddle1Answer}
                      onChange={(e) => setRiddle1Answer(e.target.value)}
                      placeholder="Tu respuesta..."
                      className="w-full bg-slate-950 border border-amber-500/30 rounded-xl px-4 py-2.5 text-center text-sm font-semibold text-amber-300 outline-none focus:border-amber-400"
                      autoFocus
                      required
                    />
                    {riddle1Error && <p className="text-xs text-rose-400 mt-2 text-center font-medium">{riddle1Error}</p>}
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-lg transition"
                  >
                    Abrir Manuscrito Cifrado
                  </button>
                </form>
              ) : (
                <div className="space-y-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto text-2xl animate-pulse">
                    👑
                  </div>

                  <div>
                    <h4 className="font-extrabold text-amber-400 text-sm uppercase tracking-wider">
                      Manuscrito Arcano Sellado
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">El mensaje está encriptado en código criptográfico y glifos antiguos:</p>
                  </div>

                  {/* MENSAJE CIFRADO EN CÓDIGO CRIPTOGRÁFICO */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/40 space-y-3 font-mono text-left">
                    <div>
                      <span className="text-[9px] uppercase tracking-widest text-slate-500 block">Cifrado Criptográfico (Hex):</span>
                      <p className="text-[11px] text-amber-400/90 break-all leading-relaxed">
                        45 6C 20 6C 69 64 65 72 20 66 75 65 2C 20 65 73 20 79 20 73 65 72 C3 A1 20 70 6F 72 20 73 69 65 6D 70 72 65
                      </p>
                    </div>

                    <div>
                      <span className="text-[9px] uppercase tracking-widest text-slate-500 block">Glifos Arcanos:</span>
                      <p className="text-xs text-amber-300/80 tracking-widest">
                        ᛖᛚ ᛚᛁᛞᛖᚱ ᚠᚢᛖ, ᛖᛋ ᚤ ᛋᛖᚱᚨ ᛈᛟᚱ ᛋᛁᛖᛗᛈᚱᛖ
                      </p>
                    </div>

                    {riddle2Solved && (
                      <div className="pt-3 border-t border-amber-500/40 text-center animate-slide-up bg-amber-500/10 p-3 rounded-xl">
                        <span className="text-[9px] uppercase tracking-widest text-emerald-400 block font-sans font-bold">✨ Mensaje Revelado y Traducido:</span>
                        <p className="text-lg font-black text-amber-300 font-sans tracking-wide mt-1 drop-shadow-md">
                          "El lider fue, es y será por siempre"
                        </p>
                      </div>
                    )}
                  </div>

                  {/* SEGUNDA PREGUNTA PARA DESCIFRAR */}
                  {!riddle2Solved ? (
                    <form onSubmit={handleRiddle2Submit} className="bg-slate-950 p-4 rounded-2xl border border-amber-500/30 space-y-3 text-left">
                      <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider text-amber-400">
                        <span>Fase 2</span> · <span>Llave de Descifrado</span>
                      </div>

                      <p className="text-xs text-amber-200/90 italic leading-relaxed">
                        "En el pasado dejó su huella, en el presente marca el rumbo y en el futuro jamás se borrará. <span className="font-bold not-italic text-amber-300">¿Por cuánto tiempo perdura su legado?</span>"
                      </p>

                      <div>
                        <input
                          type="text"
                          value={riddle2Answer}
                          onChange={(e) => setRiddle2Answer(e.target.value)}
                          placeholder="Introduce la respuesta para descifrar..."
                          className="w-full bg-slate-900 border border-amber-500/40 rounded-xl px-3 py-2 text-center text-xs font-semibold text-amber-300 outline-none focus:border-amber-400"
                          autoFocus
                          required
                        />
                        {riddle2Error && <p className="text-[11px] text-rose-400 mt-1.5 text-center font-medium">{riddle2Error}</p>}
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow transition"
                      >
                        🗝️ Validar Llave y Descifrar Código
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => { setRiddle2Solved(false); setRiddle2Answer(""); }}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-semibold transition"
                    >
                      🔒 Volver a Cifrar Manuscrito
                    </button>
                  )}

                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* MODAL PUBLICAR / EDITAR PROGRAMACIÓN SEMANAL */}
      {isWeeklyPlanModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Editor de programación semanal"
        >
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center">
                  <IconRenderer name={isPinAuthenticated ? "CalendarPlus" : "Lock"} className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight">
                    {isPinAuthenticated 
                      ? (editingPlanId ? "Editar Programación Semanal" : "Publicar Programación de la Semana")
                      : "Acceso de Dirección · Programación Semanal"}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isPinAuthenticated ? "Guarda y archiva la planificación del claustro por semanas" : "Introduce la clave de Dirección para gestionar la programación"}
                  </p>
                </div>
              </div>
              <button onClick={() => setIsWeeklyPlanModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold text-sm">✕</button>
            </div>

            {!isPinAuthenticated ? (
              <div className="p-6 sm:p-8 text-center space-y-4 max-w-md mx-auto my-auto w-full">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center mx-auto">
                  <IconRenderer name="Lock" className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Identificación de Dirección</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Introduce la clave de Dirección para redactar o editar la programación semanal</p>
                </div>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  const isValid = await verifyAdminPin(pinInput);
                  if (isValid) {
                    setIsPinAuthenticated(true);
                    setPinError("");
                    setPinInput("");
                    setToastMessage("🔓 Acceso de Dirección concedido");
                    setTimeout(() => setToastMessage(null), 2500);
                  } else {
                    setPinError("Contraseña incorrecta. Introduce la clave de Dirección.");
                  }
                }} className="space-y-3 pt-2">
                  <div className="relative flex items-center">
                    <input
                      type={showPinPassword ? "text" : "password"}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Introduce la clave de Dirección..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-center text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-indigo-500 pr-10"
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPinPassword(!showPinPassword)}
                      className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                      title={showPinPassword ? "Ocultar clave" : "Mostrar clave"}
                      tabIndex={-1}
                    >
                      <IconRenderer name={showPinPassword ? "EyeOff" : "Eye"} className="w-4 h-4" />
                    </button>
                  </div>
                  {pinError && <p className="text-[11px] text-rose-500 font-semibold">{pinError}</p>}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsWeeklyPlanModalOpen(false)}
                      className="w-1/2 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="w-1/2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition"
                    >
                      Desbloquear
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <form onSubmit={handleSaveWeeklyPlan} className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">
                      Título de la Semana *
                    </label>
                    <input
                      type="text"
                      value={planWeekTitle}
                      onChange={(e) => setPlanWeekTitle(e.target.value)}
                      placeholder="Ej. Semana del 22 al 26 de Septiembre"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">
                      Autor / Emisor
                    </label>
                    <input
                      type="text"
                      value={planAuthor}
                      onChange={(e) => setPlanAuthor(e.target.value)}
                      placeholder="Ej. Dirección / Jefatura de Estudios"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">
                    Resumen / Frase Clave de la Semana (Opcional)
                  </label>
                  <input
                    type="text"
                    value={planSummary}
                    onChange={(e) => setPlanSummary(e.target.value)}
                    placeholder="Ej. Inicio de curso, reuniones de ciclo y puesta en marcha de comisiones."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">
                    📅 Planificación por Días (Escribe un evento por línea):
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                    <div>
                      <span className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400 block mb-1">Lunes</span>
                      <textarea
                        rows={3}
                        value={planLunes}
                        onChange={(e) => setPlanLunes(e.target.value)}
                        placeholder="08:30 Oración&#10;14:15 Reunión"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500 resize-none"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 block mb-1">Martes</span>
                      <textarea
                        rows={3}
                        value={planMartes}
                        onChange={(e) => setPlanMartes(e.target.value)}
                        placeholder="Revisión DUA&#10;Comedor"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500 resize-none"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 block mb-1">Miércoles</span>
                      <textarea
                        rows={3}
                        value={planMiercoles}
                        onChange={(e) => setPlanMiercoles(e.target.value)}
                        placeholder="Comisión Pastoral&#10;Chromebooks"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500 resize-none"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] font-extrabold text-purple-600 dark:text-purple-400 block mb-1">Jueves</span>
                      <textarea
                        rows={3}
                        value={planJueves}
                        onChange={(e) => setPlanJueves(e.target.value)}
                        placeholder="Pruebas de nivel&#10;Extraescolares"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500 resize-none"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400 block mb-1">Viernes</span>
                      <textarea
                        rows={3}
                        value={planViernes}
                        onChange={(e) => setPlanViernes(e.target.value)}
                        placeholder="13:30 Cierre Educamos&#10;Circulares"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white outline-none focus:border-rose-500 resize-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">
                    ⚠️ Notas y Avisos Generales del Claustro
                  </label>
                  <textarea
                    rows={2}
                    value={planGeneralNotes}
                    onChange={(e) => setPlanGeneralNotes(e.target.value)}
                    placeholder="Ej. Recordar que las autorizaciones deben estar firmadas..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500 resize-none"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="text-slate-700 dark:text-slate-300 font-bold block">
                      ✉️ Texto Completo del Correo Semanal para el Claustro
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleSmartParseEmail}
                        className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-500/40 transition shadow-2xs"
                        title="Pega el correo semanal abajo y pulsa aquí para rellenar automáticamente Lunes a Viernes y Notas"
                      >
                        <IconRenderer name="Zap" className="w-3 h-3 text-emerald-500" />
                        <span>🪄 Extraer Días desde este Correo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleAutoGenerateEmail}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-500/30 transition"
                        title="Generar automáticamente el texto del correo con la información de los días"
                      >
                        <IconRenderer name="Sparkles" className="w-3 h-3 text-amber-500" />
                        <span>✨ Auto-generar Borrador de Mail</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={6}
                    value={planFullEmail}
                    onChange={(e) => setPlanFullEmail(e.target.value)}
                    placeholder="Pega aquí el correo semanal del claustro y pulsa '🪄 Extraer Días desde este Correo', o escribe los días arriba y pulsa '✨ Auto-generar Borrador'..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white font-mono leading-relaxed outline-none focus:border-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    💡 Truco: Pega el texto de tu correo semanal aquí y pulsa <strong>"🪄 Extraer Días desde este Correo"</strong> para repartir automáticamente los eventos de Lunes a Viernes sin saturar el calendario.
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="planIsCurrentCheckboxApp"
                    checked={planIsCurrent}
                    onChange={(e) => setPlanIsCurrent(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="planIsCurrentCheckboxApp" className="text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                    🌟 Marcar como "Semana en Curso / Actual" (Se mostrará destacada para el profesorado)
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsWeeklyPlanModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition"
                  >
                    {editingPlanId ? "Guardar Cambios" : "Guardar y Publicar Programación"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL DEDICADO: PROTOCOLO DE LLUVIA (PATIOS Y RECOGIDAS) */}
      {showRainProtocolModal && (
        <ErrorBoundary compact onReset={() => setShowRainProtocolModal(false)}>
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowRainProtocolModal(false)}
        >
          <div
            className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera del Modal */}
            <div className="px-5 py-4 bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-700 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🌧️</span>
                <div>
                  <h3 className="font-black text-base sm:text-lg leading-tight">
                    Protocolo Oficial en Días de Lluvia
                  </h3>
                  <p className="text-[11px] sm:text-xs text-sky-100 font-medium">
                    Distribución de Patios de Recreo Cubiertos y Recogidas de Familias · Colegio San Buenaventura
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRainProtocolModal(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center font-bold text-sm transition cursor-pointer"
                title="Cerrar modal (Esc)"
              >
                ✕
              </button>
            </div>

            {/* Contenido del Protocolo */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {/* Bloque 1: Patios de Recreo Cubiertos */}
              <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🛝</span>
                  <h4 className="font-extrabold text-sm text-sky-950 dark:text-sky-200">
                    Patios de Recreo Cubiertos (10:30 – 11:00)
                  </h4>
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                  Cuando llueva, los recreos de Educación Primaria se realizarán en los patios cubiertos con la siguiente distribución:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-800/80 shadow-2xs flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        Primer patio cubierto (comedor)
                      </span>
                      <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                        1.º y 2.º de Primaria
                      </span>
                    </div>
                    <span className="text-lg">🍽️</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-800/80 shadow-2xs flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        Segundo patio cubierto
                      </span>
                      <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                        3.º y 4.º de Primaria
                      </span>
                    </div>
                    <span className="text-lg">🎒</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-800/80 shadow-2xs flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        Tercer patio cubierto
                      </span>
                      <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                        5.º de Primaria
                      </span>
                    </div>
                    <span className="text-lg">⚽</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-800/80 shadow-2xs flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        Último patio cubierto (portería)
                      </span>
                      <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                        6.º de Primaria
                      </span>
                    </div>
                    <span className="text-lg">🚪</span>
                  </div>
                </div>
              </div>

              {/* Bloque 2: Recogidas de Familias en Zonas Cubiertas */}
              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🚶</span>
                  <h4 className="font-extrabold text-sm text-indigo-950 dark:text-indigo-200">
                    Recogidas de las Familias en Zonas Cubiertas
                  </h4>
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                  Distribución organizada para evitar movimientos innecesarios y agilizar las salidas de manera cómoda y segura, comenzando desde el pabellón más bajo:
                </p>
                <div className="space-y-2">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300 flex items-center justify-center font-mono font-bold text-xs">
                        1
                      </span>
                      <div>
                        <span className="font-black text-xs text-slate-900 dark:text-white">
                          Pabellón de Portería
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block sm:inline sm:ml-1.5">
                          (Pabellón más bajo)
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-indigo-600 text-white shadow-2xs">
                      5.º y 6.º de Primaria
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300 flex items-center justify-center font-mono font-bold text-xs">
                        2
                      </span>
                      <span className="font-black text-xs text-slate-900 dark:text-white">
                        Pabellón de 3.º y 4.º de ESO
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-indigo-600 text-white shadow-2xs">
                      3.º y 4.º de Primaria
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300 flex items-center justify-center font-mono font-bold text-xs">
                        3
                      </span>
                      <span className="font-black text-xs text-slate-900 dark:text-white">
                        Pabellón de 1.º y 2.º de ESO
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-indigo-600 text-white shadow-2xs">
                      2.º de Primaria
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300 flex items-center justify-center font-mono font-bold text-xs">
                        4
                      </span>
                      <span className="font-black text-xs text-slate-900 dark:text-white">
                        Pabellón del Comedor
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-indigo-600 text-white shadow-2xs">
                      1.º de Primaria
                    </span>
                  </div>
                </div>
              </div>

              {/* Indicación de Dirección */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <span>⚠️</span>
                <span>
                  Rogamos puntualidad y máximo acompañamiento en las filas para asegurar que las familias y alumnos evacúen de forma ordenada y protegida del agua.
                </span>
              </div>
            </div>

            {/* Pie del Modal */}
            <div className="px-5 py-3 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleRainModeToday}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition border cursor-pointer ${
                  rainModeToday
                    ? "bg-sky-600 text-white border-sky-500 shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-sky-950/30"
                }`}
              >
                <span>🌧️</span>
                <span>{rainModeToday ? "Modo Lluvia hoy: ACTIVO" : "Activar Modo Lluvia hoy"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRainProtocolModal(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
        </ErrorBoundary>
      )}

      {/* MODAL DEDICADO: HORARIOS OFRENDA A LA ALMUDENA 2026 */}
      {showOfrendaModal && (
        <ErrorBoundary compact onReset={() => setShowOfrendaModal(false)}>
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowOfrendaModal(false)}
        >
          <div
            className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera del Modal */}
            <div className="px-5 py-4 bg-gradient-to-r from-amber-500 via-rose-500 to-pink-600 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl sm:text-3xl">💐</span>
                <div>
                  <h3 className="font-black text-base sm:text-lg leading-tight">
                    Horarios de la Ofrenda a Santa María de la Almudena 2026
                  </h3>
                  <p className="text-[11px] sm:text-xs text-amber-100 font-medium">
                    Colegio San Buenaventura · Viernes 6 y Martes 10 de noviembre
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOfrendaModal(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center font-bold text-sm transition cursor-pointer"
                title="Cerrar modal (Esc)"
              >
                ✕
              </button>
            </div>

            {/* Controles de Vista Rápida */}
            <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOfrendaDayFilter("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    ofrendaDayFilter === "all"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                  }`}
                >
                  🗓️ Ambos Días
                </button>
                <button
                  type="button"
                  onClick={() => setOfrendaDayFilter("nov6")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    ofrendaDayFilter === "nov6"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                  }`}
                >
                  🌸 Viernes 6 Nov
                </button>
                <button
                  type="button"
                  onClick={() => setOfrendaDayFilter("nov10")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    ofrendaDayFilter === "nov10"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                  }`}
                >
                  🌸 Martes 10 Nov
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOfrendaStageFilter("all")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    ofrendaStageFilter === "all"
                      ? "bg-slate-800 text-white dark:bg-white dark:text-slate-900"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  Todas las etapas
                </button>
                <button
                  type="button"
                  onClick={() => setOfrendaStageFilter("Infantil")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    ofrendaStageFilter === "Infantil"
                      ? "bg-pink-600 text-white"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  👶 Infantil
                </button>
                <button
                  type="button"
                  onClick={() => setOfrendaStageFilter("1-3")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    ofrendaStageFilter === "1-3"
                      ? "bg-indigo-600 text-white"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  🎒 1.º a 3.º EP
                </button>
                <button
                  type="button"
                  onClick={() => setOfrendaStageFilter("4-6")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    ofrendaStageFilter === "4-6"
                      ? "bg-indigo-600 text-white"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  🎒 4.º a 6.º EP
                </button>
              </div>
            </div>

            {/* Contenido Desplazable del Modal */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-slate-900">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <th className="p-3 w-36 text-center">Horario</th>
                      {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov6") && (
                        <th className="p-3 text-center text-rose-700 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20">
                          🌸 6 de noviembre (Viernes)
                        </th>
                      )}
                      {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov10") && (
                        <th className="p-3 text-center text-amber-700 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20">
                          🌸 10 de noviembre (Martes)
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {OFRENDA_ALMUDENA_DATA.map((slot, rIdx) => {
                      const nowMins = nowDateObj.getHours() * 60 + nowDateObj.getMinutes();
                      const [sH, sM] = slot.start.split(":").map(Number);
                      const [eH, eM] = slot.end.split(":").map(Number);
                      const isNowActive = (nowDateObj.getMonth() === 10 && (nowDateObj.getDate() === 6 || nowDateObj.getDate() === 10)) &&
                                          nowMins >= (sH * 60 + sM) && nowMins < (eH * 60 + eM);

                      // Filtrado por etapa
                      const matchStageNov6 = !slot.nov6 ? false :
                        ofrendaStageFilter === "all" ? true :
                        ofrendaStageFilter === "Infantil" ? slot.nov6.stage === "Infantil" :
                        ofrendaStageFilter === "1-3" ? (slot.nov6.stage === "Primaria" && /^[123]/.test(slot.nov6.group)) :
                        ofrendaStageFilter === "4-6" ? (slot.nov6.stage === "Primaria" && /^[456]/.test(slot.nov6.group)) : true;

                      const matchStageNov10 = !slot.nov10 ? false :
                        ofrendaStageFilter === "all" ? true :
                        ofrendaStageFilter === "Infantil" ? slot.nov10.stage === "Infantil" :
                        ofrendaStageFilter === "1-3" ? (slot.nov10.stage === "Primaria" && /^[123]/.test(slot.nov10.group)) :
                        ofrendaStageFilter === "4-6" ? (slot.nov10.stage === "Primaria" && /^[456]/.test(slot.nov10.group)) : true;

                      if (ofrendaStageFilter !== "all" && !matchStageNov6 && !matchStageNov10) {
                        return null;
                      }

                      return (
                        <React.Fragment key={slot.id}>
                          {/* Separador de recreo antes de las 11:00 */}
                          {rIdx === 7 && (
                            <tr className="bg-amber-100/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-extrabold text-[11px] text-center border-y-2 border-amber-300 dark:border-amber-700">
                              <td colSpan={ofrendaDayFilter === "all" ? 3 : 2} className="py-2 px-3 tracking-widest uppercase">
                                ☕ 10:30 - 11:00 · Recreo Escolar y Patio
                              </td>
                            </tr>
                          )}

                          <tr className={`transition ${
                            isNowActive
                              ? "bg-emerald-50 dark:bg-emerald-950/40 font-bold"
                              : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          }`}>
                            <td className="p-3 text-center bg-slate-50/70 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                              <div className="flex items-center justify-center gap-1.5 font-mono text-xs font-black text-slate-800 dark:text-slate-200">
                                <IconRenderer name="Clock" className="w-3.5 h-3.5 text-slate-400" />
                                <span>{slot.time}</span>
                              </div>
                              {isNowActive && (
                                <span className="inline-block mt-1 px-2 py-0.2 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-600 text-white animate-pulse">
                                  En curso
                                </span>
                              )}
                            </td>

                            {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov6") && (
                              <td className="p-2.5 align-middle">
                                {slot.nov6 ? (
                                  <div
                                    className={`p-2.5 rounded-xl border transition ${
                                      slot.nov6.stage === "Infantil"
                                        ? "bg-pink-50/60 dark:bg-pink-950/25 border-pink-200 dark:border-pink-900/40"
                                        : "bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-900/40"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1.5 flex-wrap mb-1">
                                      <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                                        {slot.nov6.label}
                                      </span>
                                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase border ${
                                        slot.nov6.stage === "Infantil"
                                          ? "bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300 border-pink-200 dark:border-pink-800"
                                          : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                                      }`}>
                                        {slot.nov6.stage}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                                      {slot.nov6.tutor ? `Tut: ${slot.nov6.tutor}` : "Grupo de alumnos"}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 italic text-center block">—</span>
                                )}
                              </td>
                            )}

                            {(ofrendaDayFilter === "all" || ofrendaDayFilter === "nov10") && (
                              <td className="p-2.5 align-middle">
                                {slot.nov10 ? (
                                  <div
                                    className={`p-2.5 rounded-xl border transition ${
                                      slot.nov10.stage === "Infantil"
                                        ? "bg-pink-50/60 dark:bg-pink-950/25 border-pink-200 dark:border-pink-900/40"
                                        : "bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-900/40"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1.5 flex-wrap mb-1">
                                      <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                                        {slot.nov10.label}
                                      </span>
                                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase border ${
                                        slot.nov10.stage === "Infantil"
                                          ? "bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300 border-pink-200 dark:border-pink-800"
                                          : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                                      }`}>
                                        {slot.nov10.stage}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                                      {slot.nov10.tutor ? `Tut: ${slot.nov10.tutor}` : "Grupo de alumnos"}
                                    </p>
                                  </div>
                                ) : (
                                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-center text-[11px] italic">
                                    Sin ofrenda (fin de jornada de ofrendas)
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Indicación Logística */}
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <span className="text-base leading-none shrink-0 mt-0.5">ℹ️</span>
                <div>
                  <p className="font-extrabold mb-0.5">Organización de la Celebración:</p>
                  <p className="text-[11px] leading-relaxed opacity-90">
                    Las ofrendas florales se realizan íntegramente en el centro escolar por cursos. Se ruega acudir con puntualidad respetando el turno de 15 minutos para que todos los grupos de Infantil y Primaria puedan realizar su ofrenda y oración con serenidad.
                  </p>
                </div>
              </div>
            </div>

            {/* Pie del Modal */}
            <div className="px-5 py-3 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-medium">
                Colegio San Buenaventura · Pastoral Escolar
              </span>
              <button
                type="button"
                onClick={() => setShowOfrendaModal(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
        </ErrorBoundary>
      )}

      {/* MODAL: CUADRANTE COMPLETO PATIOS INFANTIL (NAVEGADOR MENSUAL CURSO 2026/2027) */}
      {showInfantilPatioMonthGrid && (() => {
        const viewDate = new Date(nowDateObj.getFullYear(), nowDateObj.getMonth() + patioModalMonthOffset, 1);
        const viewYear = viewDate.getFullYear();
        const viewMonth = viewDate.getMonth();
        const currentMonthTitle = [
          "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
          "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
        ][viewMonth] || "Diciembre";
        const dynamicWeeks = getInfantilPatioWeeksForMonth(viewYear, viewMonth);

        return (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowInfantilPatioMonthGrid(false)}
        >
          <div
            className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 border-t-[3px] border-t-[#6D4C3D] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🛝</span>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-stone-900 dark:text-white leading-tight">
                    Cuadrante Oficial · Turnos de Patio Infantil ({currentMonthTitle} {viewYear})
                  </h3>
                  <p className="text-[11px] text-stone-500 dark:text-slate-400 font-medium">
                    Letra A: 3A, 4A, 5A · Letra B: 3B, 4B, 5B · Letra C: 3C, 4C, 5C
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPatioModalMonthOffset(prev => prev - 1)}
                  className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 font-extrabold text-xs transition cursor-pointer"
                  title="Ver mes anterior"
                >
                  ◀
                </button>
                {patioModalMonthOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => setPatioModalMonthOffset(0)}
                    className="px-2.5 py-1.5 rounded-xl bg-tau-soft text-tau border border-tau font-extrabold text-xs transition cursor-pointer"
                  >
                    Mes actual
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPatioModalMonthOffset(prev => prev + 1)}
                  className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 font-extrabold text-xs transition cursor-pointer"
                  title="Ver mes siguiente (ej. Enero 2027)"
                >
                  ▶
                </button>
                <button
                  type="button"
                  onClick={() => setShowInfantilPatioMonthGrid(false)}
                  className="ml-1 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                >
                  ✕ Cerrar
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              <div className="overflow-x-auto rounded-2xl border border-stone-300 dark:border-slate-700 shadow-sm">
                <table className="w-full text-center border-collapse text-xs font-black">
                  <thead>
                    <tr className="bg-stone-200 dark:bg-slate-800 text-stone-900 dark:text-white border-b border-stone-300 dark:border-slate-700">
                      <th colSpan={5} className="py-2 tracking-wide text-sm font-extrabold bg-stone-200/90 dark:bg-slate-700">
                        Mes {currentMonthTitle} {viewYear}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                    {dynamicWeeks.map(w => (
                      <React.Fragment key={w.id}>
                        <tr className="bg-white dark:bg-slate-950/80 text-stone-800 dark:text-slate-200 text-[11px] font-bold border-t border-stone-300 dark:border-slate-700">
                          {w.days.map((d, dIdx) => (
                            <td key={dIdx} className="py-1.5 px-2 border-r border-stone-300 dark:border-slate-800 last:border-r-0">
                              {d.date ? `${d.dayName} ${d.date}` : d.dayName}
                            </td>
                          ))}
                        </tr>
                        <tr className="border-b border-stone-300 dark:border-slate-700">
                          {w.days.map((d, dIdx) => {
                            if (d.festivo || d.prevMonthPad) {
                              return (
                                <td key={dIdx} className="py-2.5 px-2 bg-rose-200/90 dark:bg-rose-950/70 text-rose-900 dark:text-rose-200 font-extrabold border-r border-stone-300 dark:border-slate-800 last:border-r-0">
                                  &nbsp;
                                </td>
                              );
                            }
                            if (!d.date) {
                              return (
                                <td key={dIdx} className="py-2.5 px-2 bg-white dark:bg-slate-950/40 text-stone-400 border-r border-stone-300 dark:border-slate-800 last:border-r-0">
                                  &nbsp;
                                </td>
                              );
                            }
                            const teacherLetter = INFANTIL_TUTOR_LETTERS[selectedViewTeacherId] || INFANTIL_TUTOR_LETTERS[myTeacherId] || null;
                            const isTeacherTurn = teacherLetter && d.turno === teacherLetter;
                            const bgClass = d.turno === "A"
                              ? "bg-blue-500 text-white"
                              : d.turno === "B"
                              ? "bg-yellow-300 text-slate-950"
                              : "bg-emerald-500 text-white";

                            return (
                              <td key={dIdx} className={`py-2.5 px-2 border-r border-stone-300 dark:border-slate-800 last:border-r-0 font-black ${bgClass} ${isTeacherTurn ? "ring-2 ring-inset ring-stone-900/40 relative" : ""}`}>
                                <div className="flex items-center justify-center gap-1">
                                  <span>{d.turno}</span>
                                  {isTeacherTurn && <span title="¡Tu turno de patio!">⭐</span>}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-5 py-3 bg-stone-50 dark:bg-slate-800/60 border-t border-stone-200 dark:border-slate-700/60 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInfantilPatioMonthGrid(false)}
                className="px-4 py-2 rounded-xl bg-stone-200 dark:bg-slate-700 text-stone-800 dark:text-slate-200 text-xs font-bold hover:bg-stone-300 dark:hover:bg-slate-600 transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* MODAL: CUADRANTE COMPLETO PATIOS Y FILAS PRIMARIA */}
      {showPrimariaPatioGrid && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowPrimariaPatioGrid(false)}
        >
          <div
            className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🛝</span>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg leading-tight">
                    Cuadrante Oficial · Fila y Patio de Primaria (10:30 - 11:00)
                  </h3>
                  <p className="text-[11px] text-emerald-100 font-medium">
                    4 Espacios de vigilancia · Lunes a Viernes (Supervisión de patio y subida de filas)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPrimariaPatioGrid(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center font-bold text-sm transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              <div className="overflow-x-auto rounded-2xl border border-slate-300 dark:border-slate-700 shadow-sm">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700">
                      <th className="py-2.5 px-3 text-left font-black uppercase text-[11px] bg-slate-300 dark:bg-slate-700 text-slate-900 dark:text-white">
                        Espacio
                      </th>
                      {PRIMARIA_PATIO_GRID.days.map((d, dIdx) => (
                        <th key={dIdx} className="py-2.5 px-3 font-black uppercase text-[11px]">
                          {d}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                    {PRIMARIA_PATIO_GRID.rows.map((row, rIdx) => {
                      const primPatio = getPrimariaPatioInfo(selectedViewTeacherId, nowDateObj);
                      return (
                        <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 px-3 text-left font-black text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-950/60 border-r border-slate-200 dark:border-slate-800">
                            {row.space}
                          </td>
                          {row.teachers.map((tName, cIdx) => {
                            const isCurrentTeacherAssigned = 
                              primPatio?.assignment?.space === row.space && primPatio?.assignment?.dayIdx === cIdx;
                            return (
                              <td
                                key={cIdx}
                                className={`py-2.5 px-3 border-r border-slate-200 dark:border-slate-800 last:border-r-0 font-bold ${
                                  isCurrentTeacherAssigned
                                    ? "bg-emerald-500 text-white font-black ring-2 ring-inset ring-emerald-300 shadow-inner"
                                    : "text-slate-700 dark:text-slate-300"
                                }`}
                              >
                                <div className="flex items-center justify-center gap-1">
                                  <span>{tName}</span>
                                  {isCurrentTeacherAssigned && <span>⭐</span>}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-100 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700/60 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPrimariaPatioGrid(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-600 transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICACIONES */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-slide-up text-xs font-semibold">
          <span className="text-emerald-400 text-base font-bold">✓</span>
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-white ml-2 text-xs">✕</button>
        </div>
      )}

      {/* FOOTER (solo modo clásico) */}
      {osViewMode !== 'os' && (
        <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800/80 py-3 px-6 pb-24 md:pb-3 text-center text-xs text-slate-500 transition-colors">
          <span>Colegio San Buenaventura © 2026 · Portal Central de Acceso & Agenda Escolar</span>
        </footer>
      )}

    </div>
  );
}

export default App;
