const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || 'https://cgajwtaxrbmbkrzkpqol.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_K2vAU0t_e79vou6NqgcwOg_QstqHlBz';

export async function verifySchoolJwt(req) {
  const authHeader = req.headers?.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;

  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const user = await res.json();
    const email = (user?.email || '').trim().toLowerCase();
    if (!email.endsWith('@sanbuenaventura.org')) return null;
    return { id: user.id, email, user };
  } catch {
    return null;
  }
}
