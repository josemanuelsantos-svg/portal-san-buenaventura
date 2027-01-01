import { applyCors } from '../_lib/ssoCrypto.js';
import { verifySchoolJwt } from '../_lib/supabaseVerify.js';

const FOLDER_10_MIN_EI_12 = '15qGrFAKvoaryKB-G4IAt-Cszpz4A_ZBm';
const FOLDER_10_MIN_36 = '1_CfO0u-CuZOS6ruUUL0HHl9omeWhvYhF';

async function fetchJsonSafe(url, token) {
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { ok: false, status: res.status, data: null };
    const data = await res.json();
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const verified = await verifySchoolJwt(req);
  if (!verified) {
    return res.status(401).json({ error: 'Sesión institucional @sanbuenaventura.org requerida.' });
  }

  const googleToken = (req.headers['x-google-access-token'] || '').toString().trim();
  if (!googleToken) {
    return res.status(401).json({ error: 'Missing X-Google-Access-Token' });
  }

  const { stage = 'Primaria' } = req.body || {};
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endWindow = new Date(startOfDay);
  endWindow.setDate(endWindow.getDate() + 7);

  const calendarUrl =
    `https://www.googleapis.com/calendar/v3/calendars/primary/events` +
    `?timeMin=${encodeURIComponent(startOfDay.toISOString())}` +
    `&timeMax=${encodeURIComponent(endWindow.toISOString())}` +
    `&singleEvents=true&orderBy=startTime&maxResults=8`;

  const classroomUrl =
    `https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE&teacherId=me&pageSize=8`;

  const folderId = stage === 'Infantil' ? FOLDER_10_MIN_EI_12 : FOLDER_10_MIN_36;
  const drive10MinUrl =
    `https://www.googleapis.com/drive/v3/files` +
    `?q=${encodeURIComponent(`'${folderId}' in parents and trashed = false`)}` +
    `&orderBy=modifiedTime desc&pageSize=6` +
    `&fields=files(id,name,mimeType,webViewLink,modifiedTime)`;

  const driveRecentUrl =
    `https://www.googleapis.com/drive/v3/files` +
    `?q=${encodeURIComponent(`trashed = false and mimeType != 'application/vnd.google-apps.folder'`)}` +
    `&orderBy=viewedByMeTime desc&pageSize=8` +
    `&fields=files(id,name,mimeType,webViewLink,modifiedTime)`;

  const [calRes, clsRes, d10Res, dRecRes] = await Promise.all([
    fetchJsonSafe(calendarUrl, googleToken),
    fetchJsonSafe(classroomUrl, googleToken),
    fetchJsonSafe(drive10MinUrl, googleToken),
    fetchJsonSafe(driveRecentUrl, googleToken),
  ]);

  const calendarEvents = (calRes.data?.items || []).map((ev) => ({
    id: ev.id,
    title: ev.summary || '(Sin título)',
    start: ev.start?.dateTime || ev.start?.date || '',
    end: ev.end?.dateTime || ev.end?.date || '',
    location: ev.location || '',
    link: ev.htmlLink || '',
  }));

  const classroomCourses = (clsRes.data?.courses || []).map((c) => ({
    id: c.id,
    name: c.name,
    section: c.section || '',
    link: c.alternateLink || 'https://classroom.google.com/',
  }));

  const pastoralFiles = (d10Res.data?.files || []).map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    link: f.webViewLink,
    modifiedTime: f.modifiedTime,
  }));

  const recentDriveFiles = (dRecRes.data?.files || []).map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    link: f.webViewLink,
    modifiedTime: f.modifiedTime,
  }));

  return res.status(200).json({
    scopes: {
      calendar: calRes.ok,
      classroom: clsRes.ok,
      drive: d10Res.ok || dRecRes.ok,
    },
    calendarEvents,
    classroomCourses,
    pastoralFiles,
    recentDriveFiles,
  });
}
