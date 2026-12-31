/**
 * San Buenaventura OS — Universal SSO Bridge (Drop-in)
 * Uso en cualquier app satélite (ej. SanBuenActas, Comedor, Autoevaluación, etc.):
 *
 *   import { consumeOsSsoTicket } from './os-sso-bridge.js';
 *   const ssoUser = await consumeOsSsoTicket('sanbuenactas');
 *   if (ssoUser) {
 *     // ssoUser = { email, name, role, teacherId, stage }
 *     // Iniciar sesión automáticamente sin pedir contraseña
 *   }
 */
export const OS_VERIFY_ENDPOINT = 'https://portal-san-buenaventura.vercel.app/api/sso/verify';

export async function consumeOsSsoTicket(targetApp, verifyEndpoint = OS_VERIFY_ENDPOINT) {
  if (typeof window === 'undefined') return null;

  const url = new URL(window.location.href);
  const ticket = url.searchParams.get('os_ticket');
  if (!ticket) return null;

  // Limpiar el ticket de la barra de direcciones inmediatamente
  url.searchParams.delete('os_ticket');
  window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);

  try {
    const res = await fetch(verifyEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket, targetApp }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.valid || !data?.user?.email) return null;
    return data.user;
  } catch {
    return null;
  }
}
