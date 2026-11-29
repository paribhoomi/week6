import { useEffect, useState } from 'react';

/** useState that persists to localStorage; falls back silently if storage is unavailable. */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode / quota */ }
  }, [key, value]);
  return [value, setValue];
}
