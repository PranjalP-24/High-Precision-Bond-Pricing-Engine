import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/** Cinematic boot sequence; resolves once the 3D scene reports ready (min display time applies). */
export function IntroLoader({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [minElapsed, setMinElapsed] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), 1700);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setPct((p) => {
        const cap = ready && minElapsed ? 100 : 92;
        return Math.min(cap, p + (cap - p) * 0.08 + 0.4);
      });
    }, 40);
    return () => clearInterval(id);
  }, [ready, minElapsed]);

  useEffect(() => {
    if (pct >= 99.5) {
      const t = setTimeout(() => setVisible(false), 250);
      return () => clearTimeout(t);
    }
  }, [pct]);

  const steps = ['Calibrating day-count engines', 'Bootstrapping yield curves', 'Warming Brent YTM solver', 'Entering pricing laboratory'];
  const stepIdx = Math.min(steps.length - 1, Math.floor((pct / 100) * steps.length));

  return (
    <AnimatePresence onExitComplete={onDone}>
      {visible && (
        <motion.div
          key="loader"
          className="fixed inset-0 z-[9000] flex flex-col items-center justify-center bg-[#03050b]"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
          role="status"
          aria-live="polite"
        >
          <div className="lab-grid absolute inset-0 opacity-60" />
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="relative flex flex-col items-center">
            <div className="relative h-24 w-24">
              <div className="absolute inset-0 animate-spin rounded-full border border-cyan-300/30 border-t-cyan-300" style={{ animationDuration: '1.6s' }} />
              <div className="absolute inset-3 animate-spin rounded-full border border-violet-400/30 border-b-violet-400" style={{ animationDuration: '2.4s', animationDirection: 'reverse' }} />
              <div className="absolute inset-0 flex items-center justify-center font-mono text-sm text-cyan-200">{Math.round(pct)}</div>
            </div>
            <div className="mt-8 text-xs uppercase tracking-[0.4em] text-cyan-200/80">BondX · Pricing Intelligence Lab</div>
            <div className="mt-3 h-4 text-[11px] text-slate-400">{steps[stepIdx]}…</div>
            <div className="mt-5 h-px w-64 overflow-hidden bg-white/10">
              <div className="h-full bg-gradient-to-r from-cyan-300 to-violet-400" style={{ width: `${pct}%` }} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
