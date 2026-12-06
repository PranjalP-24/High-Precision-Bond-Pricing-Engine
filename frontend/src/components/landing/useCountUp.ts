import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';

/** Animates a number toward `value`; returns the in-flight value. */
export function useCountUp(value: number | null | undefined, duration = 1.1): number | null {
  const [display, setDisplay] = useState<number | null>(value ?? null);
  useEffect(() => {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      setDisplay(null);
      return;
    }
    const start = display ?? 0;
    const controls = animate(start, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: setDisplay });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);
  return display;
}
