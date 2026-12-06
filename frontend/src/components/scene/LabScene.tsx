import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Grid, Html, Line, MeshDistortMaterial, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { sceneState, useScenePricingData } from './sceneStore';

export interface LabLiveData {
  clean: number;
  ytm: number; // decimal
  duration: number;
  bonds: number;
  isLive: boolean;
}

/* ------------------------------------------------------------------ camera rig */
const POS_KEYS = [
  [-0.6, 1.7, 5.6],
  [3.8, 1.9, 4.2],
  [-3.8, 2.3, 2.8],
  [0, 2.6, 9.5],
  [0, 3.3, -3.2],
  [0, 2.1, 2.6],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));
const LOOK_KEYS = [
  [-1.9, 1.8, 0],
  [0, 1.8, -1],
  [0, 1.7, -1],
  [0, 1.4, 0],
  [0, 1.1, -9],
  [0, 1.9, -6],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

const posCurve = new THREE.CatmullRomCurve3(POS_KEYS, false, 'catmullrom', 0.4);
const lookCurve = new THREE.CatmullRomCurve3(LOOK_KEYS, false, 'catmullrom', 0.4);

function CameraRig() {
  const { camera, size } = useThree();
  const smooth = useRef(0);
  const look = useRef(new THREE.Vector3(0, 1.8, 0));
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    smooth.current = THREE.MathUtils.damp(smooth.current, sceneState.progress, 3.2, dt);
    const p = THREE.MathUtils.clamp(smooth.current, 0, 1);
    posCurve.getPoint(p, tmpPos);
    lookCurve.getPoint(p, tmpLook);

    // cinematic walk-in: start outside the doorway, high and far, glide to first keyframe
    const e = 1 - Math.pow(1 - sceneState.intro, 3);
    tmpPos.z += (1 - e) * 18;
    tmpPos.y += (1 - e) * 2.4;

    // narrow screens: pull back a bit so the core stays framed
    if (size.width / size.height < 0.9) tmpPos.z += 2.2;

    // cursor parallax
    tmpPos.x += sceneState.mouse.x * 0.35;
    tmpPos.y += sceneState.mouse.y * 0.2;

    camera.position.lerp(tmpPos, 1 - Math.exp(-dt * 8));
    look.current.lerp(tmpLook, 1 - Math.exp(-dt * 8));
    camera.lookAt(look.current);
  });
  return null;
}

/* ------------------------------------------------------------------ core hologram */
function yieldRibbonPoints(): THREE.Vector3[] {
  // purely decorative helix whose radius follows a Nelson-Siegel-like hump
  const pts: THREE.Vector3[] = [];
  const N = 220;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const ns = 0.55 + 0.35 * ((1 - Math.exp(-t * 4)) / (t * 4 + 1e-6)) + 0.4 * ((1 - Math.exp(-t * 4)) / (t * 4 + 1e-6) - Math.exp(-t * 4));
    const a = t * Math.PI * 6;
    const r = 2.1 + ns * 0.6;
    pts.push(new THREE.Vector3(Math.cos(a) * r, -1.3 + t * 3.8, Math.sin(a) * r));
  }
  return pts;
}

function HoloCore() {
  const group = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const ringC = useRef<THREE.Mesh>(null);
  const ribbon = useRef<THREE.Group>(null);
  const ribbonPts = useMemo(yieldRibbonPoints, []);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, sceneState.mouse.x * 0.6 + t * 0.12, 2, dt);
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -sceneState.mouse.y * 0.25, 2, dt);
    }
    if (shell.current) shell.current.rotation.y -= dt * 0.25;
    if (ringA.current) ringA.current.rotation.x += dt * 0.5;
    if (ringB.current) ringB.current.rotation.y += dt * 0.7;
    if (ringC.current) ringC.current.rotation.z -= dt * 0.4;
    if (ribbon.current) ribbon.current.rotation.y += dt * 0.18;
  });

  return (
    <group position={[0, 1.8, 0]}>
      <group ref={group}>
        <mesh>
          <icosahedronGeometry args={[0.95, 4]} />
          <MeshDistortMaterial color="#22d3ee" emissive="#0ea5c8" emissiveIntensity={1.4} distort={0.32} speed={1.8} transparent opacity={0.6} roughness={0.15} />
        </mesh>
        <mesh ref={shell}>
          <icosahedronGeometry args={[1.5, 1]} />
          <meshBasicMaterial color="#8b5cf6" wireframe transparent opacity={0.55} />
        </mesh>
        <mesh ref={ringA} rotation={[Math.PI / 2.4, 0, 0]}>
          <torusGeometry args={[1.95, 0.012, 8, 160]} />
          <meshBasicMaterial color="#67e8f9" />
        </mesh>
        <mesh ref={ringB} rotation={[0, 0, Math.PI / 3]}>
          <torusGeometry args={[2.3, 0.01, 8, 160]} />
          <meshBasicMaterial color="#a78bfa" />
        </mesh>
        <mesh ref={ringC}>
          <torusGeometry args={[2.65, 0.008, 8, 160]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.7} />
        </mesh>
        <group ref={ribbon}>
          <Line points={ribbonPts} color="#67e8f9" lineWidth={1.3} transparent opacity={0.65} />
        </group>
      </group>
      <pointLight color="#22d3ee" intensity={14} distance={14} />
      <pointLight color="#8b5cf6" intensity={8} distance={12} position={[2, 1, -2]} />
      {/* vertical projection beam */}
      <mesh position={[0, -0.9, 0]}>
        <cylinderGeometry args={[0.04, 1.1, 3.6, 32, 1, true]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.06} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

function Pedestal() {
  return (
    <group>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[1.5, 1.8, 0.24, 64]} />
        <meshStandardMaterial color="#0a1226" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.25, 1.32, 96]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
      <mesh position={[0, 0.255, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 0.92, 96]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ data panels */
function Panel({ position, label, value, sub, color }: { position: [number, number, number]; label: string; value: string; sub: string; color: string }) {
  return (
    <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.7} position={position}>
      <Html transform distanceFactor={4.2} style={{ pointerEvents: 'none' }} zIndexRange={[5, 0]}>
        <div
          style={{
            width: 190,
            padding: '12px 14px',
            borderRadius: 14,
            border: `1px solid ${color}55`,
            background: 'linear-gradient(145deg, rgba(10,18,40,.78), rgba(5,9,22,.6))',
            backdropFilter: 'blur(8px)',
            boxShadow: `0 0 28px ${color}33, inset 0 1px 0 rgba(255,255,255,.08)`,
            fontFamily: 'Inter, system-ui, sans-serif',
            color: '#e6f6ff',
          }}
        >
          <div style={{ fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase', color }}>{label}</div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 22, marginTop: 4, fontWeight: 600 }}>{value}</div>
          <div style={{ fontSize: 9, marginTop: 3, color: '#7d93b8' }}>{sub}</div>
        </div>
      </Html>
    </Float>
  );
}

function DataPanels({ data }: { data: LabLiveData }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.position.x = THREE.MathUtils.damp(g.current.position.x, sceneState.mouse.x * 0.45, 2.5, dt);
    g.current.position.y = THREE.MathUtils.damp(g.current.position.y, sceneState.mouse.y * 0.25, 2.5, dt);
  });
  const tag = data.isLive ? 'LIVE · ENGINE API' : 'DEMO DATA';
  return (
    <group ref={g}>
      <Panel position={[-3.6, 3.0, 0.6]} label="Benchmark clean price" value={data.clean.toFixed(3)} sub={tag} color="#22d3ee" />
      <Panel position={[3.6, 3.2, -0.6]} label="Yield to maturity" value={`${(data.ytm * 100).toFixed(2)}%`} sub={tag} color="#a78bfa" />
      <Panel position={[-3.4, 1.0, -1.6]} label="Modified duration" value={`${data.duration.toFixed(3)} y`} sub={tag} color="#67e8f9" />
      <Panel position={[3.5, 1.1, 1.3]} label="Instruments indexed" value={String(data.bonds)} sub={tag} color="#8b5cf6" />
    </group>
  );
}

/* ------------------------------------------------------------------ particles */
function Particles({ count = 1300 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const { camera } = useThree();
  const { base, cur } = useMemo(() => {
    const base = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      base[i * 3] = (Math.random() - 0.5) * 18;
      base[i * 3 + 1] = Math.random() * 7;
      base[i * 3 + 2] = -16 + Math.random() * 28;
    }
    return { base, cur: base.slice() };
  }, [count]);
  const ndc = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);

  useFrame((s, dt) => {
    const pts = ref.current;
    if (!pts) return;
    // cursor ray -> point ~7 units in front of camera
    ndc.set(sceneState.mouse.x, sceneState.mouse.y, 0.5).unproject(camera);
    dir.copy(ndc).sub(camera.position).normalize();
    const mx = camera.position.x + dir.x * 7;
    const my = camera.position.y + dir.y * 7;
    const mz = camera.position.z + dir.z * 7;
    const t = s.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      let tx = base[i3] + Math.sin(t * 0.3 + i) * 0.05;
      let ty = base[i3 + 1] + Math.cos(t * 0.25 + i * 0.7) * 0.07;
      let tz = base[i3 + 2];
      const dx = tx - mx, dy = ty - my, dz = tz - mz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 5) {
        const f = (1 - d2 / 5) * 1.1;
        const inv = 1 / (Math.sqrt(d2) + 0.001);
        tx += dx * inv * f;
        ty += dy * inv * f;
        tz += dz * inv * f;
      }
      const k = 1 - Math.exp(-dt * 4);
      cur[i3] += (tx - cur[i3]) * k;
      cur[i3 + 1] += (ty - cur[i3 + 1]) * k;
      cur[i3 + 2] += (tz - cur[i3 + 2]) * k;
    }
    (pts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={cur} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#8be9ff" size={0.03} sizeAttenuation transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* ------------------------------------------------------------------ architecture */
function Architecture() {
  const strips = useMemo(() => Array.from({ length: 9 }, (_, i) => 10 - i * 3.2), []);
  return (
    <group>
      {/* mirror floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}>
        <planeGeometry args={[40, 60]} />
        <MeshReflectorMaterial blur={[260, 80]} resolution={512} mixBlur={1} mixStrength={14} mirror={0.55} roughness={0.9} depthScale={0.8} minDepthThreshold={0.4} maxDepthThreshold={1.3} color="#050a18" metalness={0.6} />
      </mesh>
      <Grid position={[0, 0.01, -4]} args={[40, 60]} cellSize={0.6} cellThickness={0.5} cellColor="#12414f" sectionSize={3} sectionThickness={1} sectionColor="#6d4fd1" fadeDistance={26} fadeStrength={1.4} infiniteGrid={false} />
      {/* glass walls with light ribs */}
      {[-7.5, 7.5].map((x) => (
        <group key={x} position={[x, 3, -4]}>
          <mesh rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[60, 6]} />
            <meshStandardMaterial color="#0a1430" transparent opacity={0.35} metalness={0.8} roughness={0.2} />
          </mesh>
          {strips.map((z) => (
            <mesh key={z} position={[x < 0 ? 0.05 : -0.05, 0, z + 4]}>
              <boxGeometry args={[0.04, 6, 0.06]} />
              <meshBasicMaterial color={z % 2 ? '#22d3ee' : '#8b5cf6'} transparent opacity={0.55} />
            </mesh>
          ))}
        </group>
      ))}
      {/* ceiling light bars */}
      {strips.map((z) => (
        <mesh key={`c${z}`} position={[0, 6, z]}>
          <boxGeometry args={[6, 0.04, 0.12]} />
          <meshBasicMaterial color="#9fe9ff" transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ 3D analytics bars */
const DEMO_BARS = Array.from({ length: 22 }, (_, i) => {
  // illustrative: coupon stream with principal at the end
  return i === 21 ? 100 : 2.1 + (i % 3) * 0.1;
});

function AnalyticsBars() {
  const pricing = useScenePricingData();
  const isLive = !!pricing && pricing.cashflowPv.length > 0;
  const raw = isLive ? pricing!.cashflowPv.slice(0, 40) : DEMO_BARS;
  // log-ish compression so a large principal does not hide the coupon stream
  const heights = useMemo(() => {
    const max = Math.max(...raw, 1e-9);
    return raw.map((v) => 0.15 + Math.pow(Math.max(v, 0) / max, 0.45) * 3.2);
  }, [raw]);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const spacing = 0.5;
  const w = (heights.length - 1) * spacing;

  useFrame((_, dt) => {
    heights.forEach((h, i) => {
      const m = meshes.current[i];
      if (!m) return;
      m.scale.y = THREE.MathUtils.damp(m.scale.y, h, 3, dt);
      m.position.y = m.scale.y / 2;
    });
  });

  return (
    <group position={[0, 0, -9]}>
      {heights.map((h, i) => (
        <mesh key={i} ref={(el) => (meshes.current[i] = el)} position={[i * spacing - w / 2, 0.1, 0]} scale={[1, 0.01, 1]}>
          <boxGeometry args={[0.32, 1, 0.32]} />
          <meshStandardMaterial color={new THREE.Color().lerpColors(new THREE.Color('#22d3ee'), new THREE.Color('#8b5cf6'), i / Math.max(heights.length - 1, 1))} emissive={new THREE.Color().lerpColors(new THREE.Color('#0891b2'), new THREE.Color('#6d28d9'), i / Math.max(heights.length - 1, 1))} emissiveIntensity={0.9} metalness={0.5} roughness={0.25} />
        </mesh>
      ))}
      <pointLight position={[0, 3, 2]} color="#22d3ee" intensity={10} distance={12} />
    </group>
  );
}

/* ------------------------------------------------------------------ root */
export default function LabScene({ data }: { data: LabLiveData }) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ fov: 52, near: 0.1, far: 80, position: [0, 4, 26] }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
      }}
    >
      <color attach="background" args={['#03050b']} />
      <fog attach="fog" args={['#03050b', 10, 34]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 8, 6]} intensity={0.6} color="#9ec5ff" />
      <CameraRig />
      <Architecture />
      <Pedestal />
      <HoloCore />
      <DataPanels data={data} />
      <AnalyticsBars />
      <Particles />
    </Canvas>
  );
}
