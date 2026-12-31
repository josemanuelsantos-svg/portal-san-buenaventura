import { applyCors, verifySsoTicket, hashTicket } from '../_lib/ssoCrypto.js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://cgajwtaxrbmbkrzkpqol.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { ticket, targetApp } = req.body || {};
    const verification = verifySsoTicket(ticket, targetApp);
    if (!verification.valid) {
      return res.status(401).json({ valid: false, error: verification.error });
    }

    // Optional strict single-use replay protection via Supabase os_sso_tickets
    if (SUPABASE_SERVICE_ROLE_KEY) {
      const ticketHash = hashTicket(ticket);
      const consumeUrl =
        `${SUPABASE_URL}/rest/v1/os_sso_tickets` +
        `?ticket_hash=eq.${encodeURIComponent(ticketHash)}` +
        `&consumed_at=is.null` +
        `&expires_at=gt.${encodeURIComponent(new Date().toISOString())}`;

      const consumeRes = await fetch(consumeUrl, {
        method: 'PATCH',
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({ consumed_at: new Date().toISOString() }),
      });

      if (consumeRes.ok) {
        const updated = await consumeRes.json();
        if (!Array.isArray(updated) || updated.length === 0) {
          return res.status(401).json({ valid: false, error: 'Ticket already used or expired' });
        }
      }
    }

    const { email, name, role, teacherId, stage, aud } = verification.payload;
    return res.status(200).json({
      valid: true,
      targetApp: aud,
      user: {
        email,
        name,
        role,
        teacherId: teacherId || null,
        stage: stage || 'Primaria',
      },
    });
  } catch (err) {
    return res.status(500).json({ valid: false, error: err.message || 'Error verifying SSO ticket' });
  }
}
