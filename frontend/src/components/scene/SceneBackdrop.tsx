import React, { Suspense, lazy, useEffect, useState } from 'react';
import type { LabLiveData } from './LabScene';

const LabScene = lazy(() => import('./LabScene'));

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

class SceneBoundary extends React.Component<{ onFail: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Fixed full-screen 3D laboratory. Falls back to a CSS atmosphere when WebGL is unavailable. */
export function SceneBackdrop({ data, onReady }: { data: LabLiveData; onReady: () => void }) {
  const [supported] = useState(() => webglAvailable());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!supported || failed) onReady();
  }, [supported, failed, onReady]);

  const show3d = supported && !failed;
  return (
    <div aria-hidden="true" className="lab-bg fixed inset-0 z-0">
      <div className="lab-grid absolute inset-0 opacity-70" />
      {show3d && (
        <SceneBoundary onFail={() => setFailed(true)}>
          <Suspense fallback={null}>
            <div className="absolute inset-0" ref={(el) => {
              // R3F creates the GL context on first paint; signal readiness one frame later
              if (el) requestAnimationFrame(() => requestAnimationFrame(onReady));
            }}>
              <LabScene data={data} />
            </div>
          </Suspense>
        </SceneBoundary>
      )}
      {/* vignette keeps text legible over the scene */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(3,5,11,0.78)_100%)]" />
    </div>
  );
}
