/**
 * Product metadata used by the About, Help, and legal screens.
 * Keep the version in sync with `web/package.json`; Vite injects it at build time.
 */
export const APP_NAME = 'Presence';
export const APP_TAGLINE = 'Be present. Be productive.';
export const APP_VERSION = __APP_VERSION__;
export const APP_RELEASE_DATE = 'December 2026';
export const APP_DESCRIPTION =
  'Presence is a mobile-first attendance, scheduling, and earnings workspace for small teams. It gives owners one clear view of the working day and gives employees a simple record of their shifts, attendance, and posted earnings.';
export const LEGAL_EFFECTIVE_DATE = '1 December 2026';
export const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL || 'sahin401099@gmail.com').trim();
export const SUPPORT_RESPONSE_TIME = 'Usually within one business day';
export const SUPPORT_WHATSAPP = '+91 9563401099';
const SUPPORT_WHATSAPP_DIGITS = '919563401099';

export function supportMailto(subject = 'Presence support request') {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

export function supportWhatsappUrl(message = 'Hi Presence, I need help with the app.') {
  return `https://wa.me/${SUPPORT_WHATSAPP_DIGITS}?text=${encodeURIComponent(message)}`;
}
