import { useSyncExternalStore } from 'react';

/** Mutable, per-frame state shared between the DOM layer and the R3F scene (no re-renders). */
export const sceneState = {
  /** 0..1 scroll progress through the page, scrubbed by GSAP ScrollTrigger */
  progress: 0,
  /** 0..1 cinematic walk-in progress, driven by a GSAP timeline after the loader */
  intro: 0,
  /** normalised pointer position, -1..1 */
  mouse: { x: 0, y: 0 },
};

export interface ScenePricingData {
  /** Real PV-per-period values returned by the pricing API for the last workspace run. */
  cashflowPv: number[];
  label: string;
}

let pricingData: ScenePricingData | null = null;
const listeners = new Set<() => void>();

export function setScenePricingData(data: ScenePricingData | null) {
  pricingData = data;
  listeners.forEach((l) => l());
}

export function useScenePricingData(): ScenePricingData | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => pricingData,
  );
}
