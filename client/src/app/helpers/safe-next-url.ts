/** Only accepts paths inside this app, so `?next=` can't be used to send users elsewhere. */
export function safeNextUrl(next: unknown, fallback = '/dashboard'): string {
  if (typeof next !== 'string' || !/^\/(?![/\\])[^\\\s]*$/.test(next) || /^\/auth(\/|\?|#|$)/.test(next)) {
    return fallback;
  }
  try {
    decodeURIComponent(next);
    return next;
  } catch {
    return fallback;
  }
}
