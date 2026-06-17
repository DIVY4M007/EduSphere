import { useEffect } from 'react';

export function useTheme() {
  const get = () => localStorage.getItem('es.theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const apply = (t) => {
    const root = document.documentElement;
    if (t === 'dark') root.classList.add('dark'); else root.classList.remove('dark');
  };
  const set = (t) => { localStorage.setItem('es.theme', t); apply(t); };
  useEffect(() => { apply(get()); }, []);
  return { theme: get(), setTheme: set, toggle: () => set(get() === 'dark' ? 'light' : 'dark') };
}
