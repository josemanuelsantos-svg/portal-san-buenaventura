import { applyCors, signSsoTicket, hashTicket } from '../_lib/ssoCrypto.js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://cgajwtaxrbmbkrzkpqol.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_K2vAU0t_e79vou6NqgcwOg_QstqHlBz';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const ALLOWED_TARGET_APPS = new Set([
  'orientacion',
  'sanbuenactas',
  'comedor',
  'incidencias-comedor',
  'recogida-infantil',
  'sustituciones',
  'incidencias-tic',
  'dispositivos',
  'autoevaluacion',
  'evaluacion-direccion-auditor',
  'seleccion',
  'visitas-colegio',
  'libros',
  'uniformes',
  'extraescolares',
  'orbita',
  'pokequiz',
]);

async function fetchSupabaseUser(accessToken) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) return null;
  return res.json();
}

async function fetchAuthoritativeRole(email, accessToken) {
  const url = `${SUPABASE_URL}/rest/v1/os_role_assignments?email=ilike.${encodeURIComponent(email)}&select=role,teacher_id,stage`;
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY || accessToken}`,
    },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const authHeader = req.headers.authorization || '';
    const accessToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!accessToken) {
      return res.status(401).json({ error: 'Missing Authorization Bearer token' });
    }

    const { targetApp, teacherId, stage, displayName } = req.body || {};
    if (!targetApp || !ALLOWED_TARGET_APPS.has(targetApp)) {
      return res.status(400).json({ error: 'Invalid or unsupported targetApp' });
    }

    const user = await fetchSupabaseUser(accessToken);
    const email = (user?.email || '').toLowerCase();
    if (!user || !email.endsWith('@sanbuenaventura.org')) {
      return res.status(403).json({ error: 'Solo cuentas @sanbuenaventura.org pueden emitir pases SSO.' });
    }

    const roleRow = await fetchAuthoritativeRole(email, accessToken);
    const role = roleRow?.role || 'docente';
    const resolvedTeacherId = roleRow?.teacher_id || teacherId || null;
    const resolvedStage = roleRow?.stage || stage || 'Primaria';
    const name =
      displayName ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      email.split('@')[0];

    const { ticket, payload } = signSsoTicket(
      {
        sub: user.id,
        email,
        name,
        role,
        teacherId: resolvedTeacherId,
        stage: resolvedStage,
        aud: targetApp,
      },
      60
    );

    if (SUPABASE_SERVICE_ROLE_KEY) {
      const ticketHash = hashTicket(ticket);
      const expiresIso = new Date(payload.exp * 1000).toISOString();
      await Promise.allSettled([
        fetch(`${SUPABASE_URL}/rest/v1/os_sso_tickets`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            ticket_hash: ticketHash,
            target_app: targetApp,
            user_email: email,
            user_name: name,
            user_role: role,
            teacher_id: resolvedTeacherId,
            stage: resolvedStage,
            expires_at: expiresIso,
          }),
        }),
        fetch(`${SUPABASE_URL}/rest/v1/os_events`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            event_type: 'sso.issued',
            source_app: 'sanbuenaventura-os',
            actor_email: email,
            payload: { targetApp, role },
          }),
        }),
      ]);
    }

    return res.status(200).json({
      ticket,
      expiresIn: 60,
      user: { email, name, role, teacherId: resolvedTeacherId, stage: resolvedStage },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Error issuing SSO ticket' });
  }
}
