import { supabase } from './supabaseClient';
import { SCHOOL_TEACHERS } from '../data/schoolSchedules';

export const SCHOOL_DOMAIN = 'sanbuenaventura.org';

export const WORKSPACE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/classroom.courses.readonly',
].join(' ');

export const ROLE_LABELS = {
  direccion: 'Dirección EI y EP',
  coordinacion_ei: 'Coordinación Infantil',
  coordinacion_ep: 'Coordinación Primaria',
  orientacion: 'Orientación Escolar',
  secretaria: 'Secretaría',
  docente: 'Claustro Docente',
};

export function matchTeacherByEmail(email) {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  return (
    SCHOOL_TEACHERS.find((t) => (t.email || '').trim().toLowerCase() === normalized) || null
  );
}

export function consumeOAuthErrorFromUrl() {
  if (typeof window === 'undefined') return null;
  const url = new URL(window.location.href);
  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
  const err = url.searchParams.get('error') || hashParams.get('error');
  const desc =
    url.searchParams.get('error_description') || hashParams.get('error_description');

  if (!err && !desc) return null;

  url.searchParams.delete('error');
  url.searchParams.delete('error_code');
  url.searchParams.delete('error_description');
  if (hashParams.has('error') || hashParams.has('error_description')) {
    url.hash = '';
  }
  window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);

  const decoded = decodeURIComponent((desc || err || '').replace(/\+/g, ' '));
  if (/invalid_client|Unable to exchange external code/i.test(decoded)) {
    return 'Google rechazó el Client Secret configurado en Supabase (invalid_client). Genera un secreto nuevo en Google Cloud → Credenciales y pégalo completo en Supabase → Auth → Providers → Google.';
  }
  return `Error de autenticación OAuth: ${decoded}`;
}

export async function signInWithSchoolGoogle() {
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      scopes: WORKSPACE_SCOPES,
      queryParams: {
        hd: SCHOOL_DOMAIN,
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signOutSchool() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function resolveOsUser(session) {
  if (!session?.user) return null;
  const email = (session.user.email || '').trim().toLowerCase();

  if (!email.endsWith(`@${SCHOOL_DOMAIN}`)) {
    await supabase.auth.signOut();
    throw new Error(`Solo se permite el acceso con cuentas @${SCHOOL_DOMAIN}.`);
  }

  const matchedTeacher = matchTeacherByEmail(email);

  let roleRow = null;
  try {
    const { data } = await supabase
      .from('os_role_assignments')
      .select('role, teacher_id, stage')
      .ilike('email', email)
      .maybeSingle();
    roleRow = data;
  } catch {
    // Fallback to docente if table is unavailable
  }

  const role = roleRow?.role || 'docente';
  const teacherId = roleRow?.teacher_id || matchedTeacher?.id || null;
  const stage = roleRow?.stage || matchedTeacher?.stage || 'Primaria';
  const fullName =
    matchedTeacher?.name ||
    session.user.user_metadata?.full_name ||
    session.user.user_metadata?.name ||
    email.split('@')[0];
  const avatarUrl = session.user.user_metadata?.avatar_url || '';

  // Sync profile in background (non-blocking)
  supabase
    .from('os_profiles')
    .upsert(
      {
        id: session.user.id,
        email,
        teacher_id: teacherId,
        full_name: fullName,
        stage: ['Infantil', 'Primaria', 'Direccion', 'Orientacion', 'Secretaria'].includes(stage)
          ? stage
          : 'Primaria',
        dept: matchedTeacher?.dept || ROLE_LABELS[role] || 'Docente',
        avatar_url: avatarUrl,
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .then(() => {})
    .catch(() => {});

  return {
    id: session.user.id,
    email,
    name: fullName,
    role,
    roleLabel: ROLE_LABELS[role] || 'Claustro Docente',
    teacherId,
    stage,
    dept: matchedTeacher?.dept || ROLE_LABELS[role] || '',
    avatarUrl,
    isAdmin: role === 'direccion',
    isCoordinator: role === 'direccion' || role === 'coordinacion_ei' || role === 'coordinacion_ep',
    accessToken: session.access_token,
    providerToken: session.provider_token || null,
  };
}

export async function getSsoLaunchUrl(app, osUser) {
  if (!app?.url) return { url: '', mode: 'none' };

  if (!app.ssoAppId || !osUser?.accessToken) {
    return { url: app.url, mode: 'direct' };
  }

  try {
    const res = await fetch('/api/sso/issue', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${osUser.accessToken}`,
      },
      body: JSON.stringify({
        targetApp: app.ssoAppId,
        teacherId: osUser.teacherId,
        stage: osUser.stage,
        displayName: osUser.name,
      }),
    });

    if (!res.ok) return { url: app.url, mode: 'fallback' };
    const data = await res.json();
    if (!data?.ticket) return { url: app.url, mode: 'fallback' };

    const targetUrl = new URL(app.url);
    targetUrl.searchParams.set('os_ticket', data.ticket);
    return { url: targetUrl.toString(), mode: 'sso' };
  } catch {
    return { url: app.url, mode: 'fallback' };
  }
}

export async function launchSsoApp(app, osUser) {
  const result = await getSsoLaunchUrl(app, osUser);
  if (result.url) {
    window.open(result.url, '_blank', 'noopener,noreferrer');
  }
  return result;
}

export async function fetchWorkspaceDay(osUser) {
  if (!osUser?.providerToken) {
    return null;
  }
  const res = await fetch('/api/workspace/day', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${osUser.accessToken}`,
      'X-Google-Access-Token': osUser.providerToken,
    },
    body: JSON.stringify({ stage: osUser.stage || 'Primaria' }),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchOsNotices() {
  const { data, error } = await supabase
    .from('os_notices')
    .select('*')
    .order('pinned', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(12);
  if (error) return [];
  return data || [];
}

export async function publishOsNotice({ title, body, stage = 'all', pinned = false }, osUser) {
  const { data, error } = await supabase
    .from('os_notices')
    .insert({
      title: title.trim(),
      body: body.trim(),
      stage,
      pinned,
      author_email: osUser.email,
      author_name: osUser.name,
    })
    .select()
    .single();
  if (error) throw error;

  // Emit event to OS event bus
  supabase
    .from('os_events')
    .insert({
      event_type: 'notice.published',
      source_app: 'sanbuenaventura-os',
      actor_email: osUser.email,
      payload: { noticeId: data.id, title: data.title, stage },
    })
    .then(() => {})
    .catch(() => {});

  return data;
}
