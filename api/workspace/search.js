import { applyCors } from '../_lib/ssoCrypto.js';
import { verifySchoolJwt } from '../_lib/supabaseVerify.js';

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const verified = await verifySchoolJwt(req);
  if (!verified) {
    return res.status(401).json({ error: 'Sesión institucional requerida.' });
  }

  const googleToken = (req.headers['x-google-access-token'] || '').toString().trim();
  if (!googleToken) {
    return res.status(200).json({ files: [], authorized: false });
  }

  const rawQuery = ((req.body?.query || '').toString().trim()).slice(0, 80);
  if (rawQuery.length < 2) {
    return res.status(200).json({ files: [], authorized: true });
  }

  const safeQuery = rawQuery.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const driveSearchUrl =
    `https://www.googleapis.com/drive/v3/files` +
    `?q=${encodeURIComponent(`trashed = false and name contains '${safeQuery}'`)}` +
    `&orderBy=modifiedTime desc&pageSize=8` +
    `&fields=files(id,name,mimeType,webViewLink,modifiedTime,iconLink)`;

  try {
    const r = await fetch(driveSearchUrl, {
      headers: { Authorization: `Bearer ${googleToken}` },
    });
    if (!r.ok) return res.status(200).json({ files: [], authorized: false });
    const data = await r.json();
    const files = (data.files || []).map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      link: f.webViewLink,
      modifiedTime: f.modifiedTime,
    }));
    return res.status(200).json({ files, authorized: true });
  } catch {
    return res.status(200).json({ files: [], authorized: false });
  }
}
