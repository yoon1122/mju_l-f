const CLIENT_ID_STORAGE_KEY = 'mju-lf-push-client-id';

export function getAnonymousClientId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `mju-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `mju-ephemeral-${Date.now()}`;
  }
}
