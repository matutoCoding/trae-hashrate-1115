const NS = 'studyroom_admin_';

export function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(NS + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(NS + key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function clearAll(): void {
  Object.keys(localStorage).forEach(k => {
    if (k.startsWith(NS)) localStorage.removeItem(k);
  });
}
