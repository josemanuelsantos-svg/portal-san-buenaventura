import crypto from 'node:crypto';

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^https:\/\/[a-z0-9-]+\.onrender\.com$/i,
  /^https:\/\/([a-z0-9-]+\.)?sanbuenaventura\.org$/i,
  /^http:\/\/localhost:\d+$/i,
  /^http:\/\/127\.0\.0\.1:\d+$/i,
];

export function applyCors(req, res) {
  const origin = req.headers.origin || '';
  const isAllowed = ALLOWED_ORIGIN_PATTERNS.some((rx) => rx.test(origin));
  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Google-Access-Token');
  res.setHeader('Access-Control-Max-Age', '600');
  return isAllowed;
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function getSsoSecret() {
  const secret = process.env.OS_SSO_SECRET;
  if (!secret || secret.length < 24) {
    throw new Error('OS_SSO_SECRET is not configured (minimum 24 characters required).');
  }
  return secret;
}

export function signSsoTicket(payload, ttlSeconds = 60) {
  const secret = getSsoSecret();
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + ttlSeconds,
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
  const data = `${headerB64}.${payloadB64}`;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return {
    ticket: `${data}.${sig}`,
    payload: fullPayload,
  };
}

export function verifySsoTicket(ticket, expectedApp) {
  if (!ticket || typeof ticket !== 'string') {
    return { valid: false, error: 'Missing ticket' };
  }
  const parts = ticket.split('.');
  if (parts.length !== 3) {
    return { valid: false, error: 'Malformed ticket' };
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const secret = getSsoSecret();
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, error: 'Invalid signature' };
  }

  let payload;
  try {
    payload = JSON.parse(base64UrlDecode(payloadB64));
  } catch {
    return { valid: false, error: 'Invalid payload encoding' };
  }

  const now = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp < now) {
    return { valid: false, error: 'Ticket expired' };
  }
  if (expectedApp && payload.aud !== expectedApp) {
    return { valid: false, error: 'Ticket audience mismatch' };
  }
  if (!payload.email || !payload.email.toLowerCase().endsWith('@sanbuenaventura.org')) {
    return { valid: false, error: 'Unauthorized domain' };
  }

  return { valid: true, payload };
}

export function hashTicket(ticket) {
  return crypto.createHash('sha256').update(ticket).digest('hex');
}
