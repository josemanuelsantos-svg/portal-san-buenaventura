import { applyCors } from '../_lib/ssoCrypto.js';
import { verifySchoolJwt } from '../_lib/supabaseVerify.js';

const CALENDAR_ACTIVIDADES_ID =
  'sanbuenaventura.org_ov4v5dqkv5cn5gvh8sqkv8ljbk@group.calendar.google.com';
const CALENDAR_SUSTITUCIONES_ID =
  'sanbuenaventura.org_a3l1eg1rpu9a4si7ihp48gqjns@group.calendar.google.com';

function unescapeIcsText(val = '') {
  return val
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function formatMadridDateParts(dateObj) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dateObj);

  const map = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    time: `${hour}:${map.minute}`,
  };
}

function parseIcsDate(rawKey, rawVal) {
  const isDateOnly = rawKey.includes('VALUE=DATE') || /^\d{8}$/.test(rawVal);
  if (isDateOnly) {
    const y = rawVal.slice(0, 4);
    const m = rawVal.slice(4, 6);
    const d = rawVal.slice(6, 8);
    const ts = new Date(`${y}-${m}-${d}T00:00:00Z`).getTime();
    return { allDay: true, dateKey: `${y}-${m}-${d}`, time: '', ts };
  }

  // Match YYYYMMDDTHHMMSS(Z)?
  const match = rawVal.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!match) return null;
  const [, y, mo, d, h, mi, s, isUtc] = match;

  if (isUtc) {
    const dt = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`);
    const madrid = formatMadridDateParts(dt);
    return { allDay: false, dateKey: madrid.dateKey, time: madrid.time, ts: dt.getTime() };
  }

  // Already in local/TZID Europe/Madrid
  const dt = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}`);
  return {
    allDay: false,
    dateKey: `${y}-${mo}-${d}`,
    time: `${h}:${mi}`,
    ts: dt.getTime(),
  };
}

export function parseIcsEvents(icsText, minTs, maxTs) {
  if (!icsText || !icsText.includes('BEGIN:VCALENDAR')) return [];

  // Unfold RFC 5545 folded lines
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const results = [];

  for (const rawBlock of blocks) {
    const body = rawBlock.split('END:VEVENT')[0] || '';
    const lines = body.split(/\r?\n/);
    const fields = {};

    for (const line of lines) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim();
      const baseKey = key.split(';')[0].toUpperCase();
      fields[baseKey] = { key: key.toUpperCase(), val };
    }

    if (fields.STATUS?.val === 'CANCELLED') continue;
    if (!fields.DTSTART) continue;

    const start = parseIcsDate(fields.DTSTART.key, fields.DTSTART.val);
    if (!start) continue;
    if (start.ts < minTs || start.ts > maxTs) continue;

    const end = fields.DTEND ? parseIcsDate(fields.DTEND.key, fields.DTEND.val) : null;
    const summary = unescapeIcsText(fields.SUMMARY?.val || '');
    if (!summary) continue;

    const description = unescapeIcsText(fields.DESCRIPTION?.val || '');
    const location = unescapeIcsText(fields.LOCATION?.val || '');
    const uid = fields.UID?.val || `${start.dateKey}-${summary}`;

    results.push({
      id: `${uid}-${start.dateKey}-${start.time}`,
      title: summary,
      dateKey: start.dateKey,
      endDateKey: end?.dateKey || start.dateKey,
      time: start.time,
      endTime: end?.time || '',
      allDay: start.allDay,
      location,
      description,
      ts: start.ts,
    });
  }

  results.sort((a, b) => a.ts - b.ts);
  return results;
}

function classifyActivityDot(title = '') {
  const t = title.toLowerCase();
  if (/salida|excursi|museo|visita|teatro|retiro|granja|campamento/.test(t)) {
    return 'salida'; // Sky blue dot
  }
  if (/claustro|reuni|junta|evaluaci|familias/.test(t)) {
    return 'reunion'; // Indigo/slate dot
  }
  if (/fiesta|festival|navidad|vacaciones|no lectivo|puente/.test(t)) {
    return 'especial'; // Emerald/teal dot
  }
  return 'actividad'; // Primary blue dot
}

function parseSubstitutionMeta(ev) {
  const desc = ev.description || '';
  const subMatch = desc.match(/Profesor sustituto:\s*([^\n]+)/i);
  const absMatch = desc.match(/Profesor ausente:\s*([^\n]+)/i);
  const roomMatch = desc.match(/(?:Curso|Aula|Grupo):\s*([^\n]+)/i);

  return {
    id: ev.id,
    title: ev.title,
    dateKey: ev.dateKey,
    time: ev.time,
    endTime: ev.endTime,
    allDay: ev.allDay,
    substituteTeacher: subMatch ? subMatch[1].trim() : '',
    absentTeacher: absMatch ? absMatch[1].trim() : '',
    classroom: roomMatch ? roomMatch[1].trim() : ev.location || '',
    ts: ev.ts,
  };
}

function buildDemoCalendarPayload() {
  const base = new Date();
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const todayD = String(base.getDate()).padStart(2, '0');
  const d1 = String(Math.min(28, base.getDate() + 2)).padStart(2, '0');
  const d2 = String(Math.min(28, Math.max(2, base.getDate() - 3))).padStart(2, '0');

  return {
    mode: 'demo',
    updatedAt: new Date().toISOString(),
    activities: [
      {
        id: 'demo-act-1',
        title: ' Reunión de coordinación pedagógica (Demo)',
        dateKey: `${y}-${m}-${todayD}`,
        time: '09:30',
        endTime: '10:30',
        allDay: false,
        location: 'Sala de profesores',
        kind: 'reunion',
        official: true,
      },
      {
        id: 'demo-act-2',
        title: 'Salida cultural de etapa · Museo (Demo)',
        dateKey: `${y}-${m}-${d1}`,
        time: '10:00',
        endTime: '13:00',
        allDay: false,
        location: 'Madrid',
        kind: 'salida',
        official: true,
      },
      {
        id: 'demo-act-3',
        title: 'Celebración institucional del centro (Demo)',
        dateKey: `${y}-${m}-${d2}`,
        time: '',
        endTime: '',
        allDay: true,
        location: 'Colegio',
        kind: 'especial',
        official: true,
      },
    ],
    substitutions: [
      {
        id: 'demo-sub-1',
        title: 'Guardia de ejemplo · Aula 3º EP (Demo)',
        dateKey: `${y}-${m}-${todayD}`,
        time: '11:00',
        endTime: '11:45',
        allDay: false,
        substituteTeacher: 'Docente Demo B',
        absentTeacher: 'Docente Demo A',
        classroom: '3º EP',
        ts: Date.now(),
      },
    ],
  };
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const verified = await verifySchoolJwt(req);
    if (!verified) {
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).json(buildDemoCalendarPayload());
    }

    const now = Date.now();
    const minTs = now - 75 * 24 * 60 * 60 * 1000;
    const maxTs = now + 260 * 24 * 60 * 60 * 1000;

    const actUrl = `https://calendar.google.com/calendar/ical/${encodeURIComponent(
      CALENDAR_ACTIVIDADES_ID
    )}/public/basic.ics`;
    const subUrl = `https://calendar.google.com/calendar/ical/${encodeURIComponent(
      CALENDAR_SUSTITUCIONES_ID
    )}/public/basic.ics`;

    const [actRes, subRes] = await Promise.allSettled([fetch(actUrl), fetch(subUrl)]);

    const actText =
      actRes.status === 'fulfilled' && actRes.value.ok ? await actRes.value.text() : '';
    const subText =
      subRes.status === 'fulfilled' && subRes.value.ok ? await subRes.value.text() : '';

    const activities = parseIcsEvents(actText, minTs, maxTs).map((ev) => ({
      id: ev.id,
      title: ev.title,
      dateKey: ev.dateKey,
      time: ev.time,
      endTime: ev.endTime,
      allDay: ev.allDay,
      location: ev.location,
      kind: classifyActivityDot(ev.title),
      official: true,
    }));

    const substitutions = parseIcsEvents(subText, minTs, maxTs).map(parseSubstitutionMeta);

    res.setHeader('Cache-Control', 'private, max-age=120');
    res.setHeader('Vary', 'Authorization');
    return res.status(200).json({
      mode: 'institutional',
      updatedAt: new Date().toISOString(),
      activities,
      substitutions,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Calendar feed error' });
  }
}
