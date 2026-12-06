import React, { useEffect, useRef } from 'react';
import { useFinePointer } from './useFinePointer';
import { sceneState } from '../scene/sceneStore';

const TRAIL = 7;
const INTERACTIVE = 'a, button, input, select, textarea, label, summary, [role="button"], [data-cursor="hover"]';

/**
 * Glowing cursor: a precise core dot, a lagging ring and a short comet trail.
 * Also publishes the normalised pointer to the 3D scene. Disabled on touch / reduced-motion.
 */
export function CustomCursor() {
  const fine = useFinePointer();
  const coreRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (!fine) {
      document.documentElement.classList.remove('has-custom-cursor');
      return;
    }
    document.documentElement.classList.add('has-custom-cursor');

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { ...target };
    const trail = Array.from({ length: TRAIL }, () => ({ ...target }));
    let hovering = false;
    let pressed = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      sceneState.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
      const el = e.target as Element | null;
      hovering = !!el?.closest?.(INTERACTIVE);
    };
    const onDown = () => (pressed = true);
    const onUp = () => (pressed = false);

    const tick = () => {
      ring.x += (target.x - ring.x) * 0.16;
      ring.y += (target.y - ring.y) * 0.16;
      let px = ring.x;
      let py = ring.y;
      trail.forEach((p, i) => {
        p.x += (px - p.x) * 0.34;
        p.y += (py - p.y) * 0.34;
        px = p.x;
        py = p.y;
        const el = trailRefs.current[i];
        if (el) {
          const s = 1 - i / (TRAIL + 1);
          el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) scale(${s})`;
          el.style.opacity = String(0.38 * s);
        }
      });
      if (coreRef.current) {
        coreRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) translate(-50%, -50%) scale(${pressed ? 0.6 : hovering ? 0.5 : 1})`;
      }
      if (ringRef.current) {
        const sc = pressed ? 0.8 : hovering ? 1.9 : 1;
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%) scale(${sc})`;
        ringRef.current.style.borderColor = hovering ? 'rgba(167,139,250,0.9)' : 'rgba(34,211,238,0.65)';
        ringRef.current.style.background = hovering ? 'rgba(139,92,246,0.12)' : 'transparent';
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999]">
      {Array.from({ length: TRAIL }).map((_, i) => (
        <div
          key={i}
          ref={(el) => (trailRefs.current[i] = el)}
          className="absolute left-0 top-0 h-2.5 w-2.5 rounded-full bg-cyan-300 opacity-0 blur-[1px]"
          style={{ boxShadow: '0 0 12px rgba(34,211,238,0.9)' }}
        />
      ))}
      <div
        ref={ringRef}
        className="absolute left-0 top-0 h-9 w-9 rounded-full border transition-[border-color,background] duration-200"
        style={{ boxShadow: '0 0 22px rgba(34,211,238,0.28), inset 0 0 14px rgba(139,92,246,0.18)' }}
      />
      <div
        ref={coreRef}
        className="absolute left-0 top-0 h-1.5 w-1.5 rounded-full bg-white transition-transform duration-100"
        style={{ boxShadow: '0 0 10px 2px rgba(103,232,249,0.95)' }}
      />
    </div>
  );
}
