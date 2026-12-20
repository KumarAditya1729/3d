import { useEffect, useState } from 'react';
import { Globals } from '@react-spring/web';

let currentReducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const listeners = new Set<(reduced: boolean) => void>();

if (typeof window !== 'undefined') {
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  Globals.assign({ skipAnimation: mql.matches });

  const handleChange = (event: MediaQueryListEvent) => {
    currentReducedMotion = event.matches;
    Globals.assign({ skipAnimation: event.matches });
    listeners.forEach((cb) => cb(event.matches));
  };

  if (mql.addEventListener) {
    mql.addEventListener('change', handleChange);
  }
}

export function getReducedMotion(): boolean {
  return currentReducedMotion;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(currentReducedMotion);

  useEffect(() => {
    setReduced(currentReducedMotion);
    listeners.add(setReduced);
    return () => {
      listeners.delete(setReduced);
    };
  }, []);

  return reduced;
}
