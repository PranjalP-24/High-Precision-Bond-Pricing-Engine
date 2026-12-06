import React, { useRef } from 'react';
import { clsx } from 'clsx';

/** 3D tilt-on-hover glass container with a cursor-following glare. */
export function TiltCard({
  children,
  className,
  max = 8,
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
  as?: 'div' | 'section' | 'article';
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`);
    el.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
    el.style.setProperty('--mx', `${px * 100}%`);
    el.style.setProperty('--my', `${py * 100}%`);
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  const Component = Tag as React.ElementType;
  return (
    <Component
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className={clsx('tilt-card', className)}
    >
      {children}
    </Component>
  );
}
