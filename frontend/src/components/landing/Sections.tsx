import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, ArrowDown, BarChart3, CalendarClock, Layers, LineChart as LineIcon, SlidersHorizontal, TrendingUp, Zap } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TiltCard } from '../fx/TiltCard';
import { Magnetic } from '../fx/Magnetic';
import { fmtNum } from '../../utils/format';
import type { YieldCurve } from '../../types/bond';
import type { WorkspaceRun } from './PricingWorkspace';
import { useCountUp } from './useCountUp';

export const reveal = {
  initial: { opacity: 0, y: 36 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
};

export function SectionTitle({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <motion.div {...reveal} className="mx-auto mb-12 max-w-2xl text-center">
      <div className="text-[11px] font-medium uppercase tracking-[0.34em] text-cyan-300">{eyebrow}</div>
      <h2 className="mt-3 text-3xl font-medium tracking-tight text-white sm:text-5xl">{title}</h2>
      <p className="mt-4 text-sm leading-relaxed text-slate-300/80 sm:text-base">{body}</p>
    </motion.div>
  );
}

export function SourceBadge({ live, label }: { live: boolean; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest ${live ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/40 bg-amber-400/10 text-amber-300'}`}>
      <span className={`h-1.5 w-1.5 rounded-full pulse-dot ${live ? 'bg-emerald-400' : 'bg-amber-400'}`} />
      {label ?? (live ? 'Live · engine API' : 'Demo data')}
    </span>
  );
}

/* ------------------------------------------------------------------ hero */
export function Hero({ onLaunch, onExplore, show }: { onLaunch: () => void; onExplore: () => void; show: boolean }) {
  return (
    <section id="top" className="relative flex min-h-screen items-center px-6 sm:px-12">
      <div data-hero className="mx-auto w-full max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.9 }} className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/[0.06] px-4 py-1.5 text-[11px] uppercase tracking-[0.28em] text-cyan-200 backdrop-blur-md">
          <Zap className="h-3 w-3" /> High-Precision Pricing Engine
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 40, filter: 'blur(12px)' }} animate={show ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}} transition={{ duration: 1.1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} className="mt-7 max-w-4xl text-5xl font-medium leading-[1.02] tracking-[-0.035em] text-white sm:text-7xl lg:text-[92px]" style={{ textShadow: '0 4px 60px rgba(3,5,11,0.9)' }}>
          Precision Beyond <span className="text-gradient">Prediction.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 24 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.9, delay: 0.4 }} className="mt-7 max-w-xl text-base leading-relaxed text-slate-200/85 sm:text-lg" style={{ textShadow: '0 2px 30px rgba(3,5,11,0.95)' }}>
          An intelligent pricing engine engineered to transform data into profitable decisions.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.9, delay: 0.6 }} className="mt-10 flex flex-wrap items-center gap-4">
          <Magnetic>
            <button onClick={onLaunch} className="rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 px-8 py-4 text-sm font-semibold text-[#03050b] shadow-[0_0_44px_rgba(34,211,238,0.45)] transition hover:shadow-[0_0_64px_rgba(139,92,246,0.6)]">
              Launch Pricing Engine
            </button>
          </Magnetic>
          <Magnetic>
            <button onClick={onExplore} className="rounded-full border border-white/20 bg-white/[0.05] px-8 py-4 text-sm font-medium text-white backdrop-blur-md transition hover:border-cyan-300/60 hover:bg-white/[0.1]">
              Explore Intelligence
            </button>
          </Magnetic>
        </motion.div>
      </div>
      <motion.div initial={{ opacity: 0 }} animate={show ? { opacity: 1 } : {}} transition={{ delay: 1.6 }} className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-slate-400">
        Walk the lab
        <ArrowDown className="h-4 w-4 animate-bounce text-cyan-300" />
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ dashboard */
interface DashMetric {
  key: string;
  label: string;
  value: number | null;
  decimals: number;
  prefix?: string;
  suffix?: string;
  detail: string;
  live: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

function DashCard({ m }: { m: DashMetric }) {
  const [open, setOpen] = useState(false);
  const v = useCountUp(m.value, 1.4);
  const Icon = m.icon;
  return (
    <TiltCard className="glass cursor-default rounded-2xl p-5" max={9}>
      <div onPointerEnter={() => setOpen(true)} onPointerLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} tabIndex={0} className="outline-none">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-[0.18em] text-slate-400">{m.label}</span>
          <Icon className="h-4 w-4 text-cyan-300" />
        </div>
        <div className="mt-3 font-mono text-3xl font-semibold tabular-nums text-white">
          {v === null ? '—' : `${m.prefix ?? ''}${fmtNum(v, m.decimals)}${m.suffix ?? ''}`}
        </div>
        <div className="mt-2"><SourceBadge live={m.live} /></div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden text-[11px] leading-relaxed text-slate-300">
              <span className="mt-3 block border-t border-white/10 pt-3">{m.detail}</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </TiltCard>
  );
}

export function DashboardSection({ metrics, isLive }: { metrics: DashMetric[]; isLive: boolean }) {
  return (
    <section id="dashboard" className="relative px-6 py-32 sm:px-12">
      <SectionTitle eyebrow="Control center" title="Pricing telemetry, at a glance" body="Hover any instrument for what it measures. Figures are pulled from the engine's public summary endpoint; when it is unreachable they are labelled as demo data." />
      <div className="mx-auto mb-5 flex max-w-6xl justify-end"><SourceBadge live={isLive} label={isLive ? 'Live · /public/summary' : 'Demo data · API offline'} /></div>
      <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m, i) => (
          <motion.div key={m.key} {...reveal} transition={{ ...reveal.transition, delay: i * 0.07 }}>
            <DashCard m={m} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ intelligence */
const FEATURES = [
  { icon: Layers, title: 'Deterministic valuation', body: 'Full DCF pricing across six day-count conventions, irregular stubs and business-day rules — Decimal output, rounded only at the edge.', tag: 'POST /pricing/calculate' },
  { icon: SlidersHorizontal, title: 'Rate-shock scenarios', body: 'Eight standard yield shocks (−200 to +200 bps) with duration and convexity approximations versus full repricing.', tag: 'POST /analytics/duration' },
  { icon: CalendarClock, title: 'Calculation history', body: 'Every persisted run is auditable with latency, status and the exact inputs used.', tag: 'GET /history' },
  { icon: LineIcon, title: 'Yield-curve intelligence', body: 'Linear and log-linear discount-factor interpolation across currencies, with synthetic curves clearly labelled.', tag: 'GET /market/yield-curves' },
  { icon: BarChart3, title: 'Curve comparison', body: 'Overlay curves from different currencies to read relative value across markets.', tag: 'Multi-curve view' },
  { icon: TrendingUp, title: 'Demand & supply simulation', body: 'Price-elasticity of demand modelled analytically. Always flagged simulated — never a market forecast.', tag: 'POST /simulation/demand-elasticity' },
];

export function IntelligenceSection({ curves, signedIn }: { curves: YieldCurve[] | undefined; signedIn: boolean }) {
  const real = curves && curves.length > 0;
  const series = real ? curves!.slice(0, 2) : null;
  const data = real
    ? (series![0].interpolated_grid.length ? series![0].interpolated_grid : series![0].observations).map((p, i) => {
        const row: Record<string, number | string> = { tenor: p.tenor_label, a: +(p.yield_rate * 100).toFixed(3) };
        const other = series![1]?.interpolated_grid[i];
        if (other) row.b = +(other.yield_rate * 100).toFixed(3);
        return row;
      })
    : [
        ['3M', 3.9, 3.2], ['1Y', 4.1, 3.5], ['2Y', 4.2, 3.7], ['5Y', 4.3, 4.0], ['7Y', 4.4, 4.2], ['10Y', 4.5, 4.4], ['20Y', 4.8, 4.7], ['30Y', 4.7, 4.6],
      ].map(([tenor, a, b]) => ({ tenor, a, b }));
  return (
    <section id="intelligence" className="relative px-6 py-32 sm:px-12">
      <SectionTitle eyebrow="Intelligence" title="Every lens on a price" body="From a single cash flow to a whole curve — the engine exposes valuation, sensitivity and market context through one coherent API." />
      <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => {
          const Icon = f.icon;
          return (
            <motion.div key={f.title} {...reveal} transition={{ ...reveal.transition, delay: (i % 3) * 0.08 }}>
              <TiltCard className="glass h-full rounded-2xl p-6" max={10}>
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.07] text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.2)]"><Icon className="h-5 w-5" /></div>
                <h3 className="text-base font-medium text-white">{f.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-300/80">{f.body}</p>
                <div className="mt-4 font-mono text-[10px] text-violet-300/80">{f.tag}</div>
              </TiltCard>
            </motion.div>
          );
        })}
      </div>
      <motion.div {...reveal} className="glass mx-auto mt-10 max-w-6xl rounded-3xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">Market trend visualisation</div>
            <div className="mt-1 text-sm text-white">{real ? `${series![0].name}${series![1] ? `  vs  ${series![1].name}` : ''}` : 'Illustrative zero-curve comparison'}</div>
          </div>
          <SourceBadge live={!!real} label={real ? 'Live · yield curves' : signedIn ? 'Demo data · no curves returned' : 'Demo data · sign in for live curves'} />
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer>
            <LineChart data={data}>
              <CartesianGrid stroke="rgba(148,197,255,0.08)" vertical={false} />
              <XAxis dataKey="tenor" tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis unit="%" domain={['auto', 'auto']} tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
              <Tooltip formatter={(v: number) => `${v.toFixed(3)}%`} contentStyle={{ background: 'rgba(7,13,31,.92)', border: '1px solid rgba(34,211,238,.3)', borderRadius: 10, fontSize: 12 }} />
              <Line type="monotone" dataKey="a" name={real ? series![0].currency : 'Curve A'} stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3, fill: '#22d3ee' }} activeDot={{ r: 6 }} animationDuration={1400} />
              {(!real || series![1]) && <Line type="monotone" dataKey="b" name={real ? series![1].currency : 'Curve B'} stroke="#a78bfa" strokeWidth={2.5} dot={{ r: 3, fill: '#a78bfa' }} activeDot={{ r: 6 }} animationDuration={1600} />}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ analytics */
/** Closed-form price of an illustrative 10Y 4.25% semi-annual par bond across yields (labelled demo). */
function demoPriceYield() {
  const c = 4.25 / 2, n = 20, out: { y: number; price: number }[] = [];
  for (let y = 2; y <= 7; y += 0.25) {
    const r = y / 200;
    let p = 0;
    for (let t = 1; t <= n; t++) p += c / Math.pow(1 + r, t);
    p += 100 / Math.pow(1 + r, n);
    out.push({ y, price: +p.toFixed(3) });
  }
  return out;
}
const DEMO_PY = demoPriceYield();

export function AnalyticsSection({ run, onGoWorkspace }: { run: WorkspaceRun | null; onGoWorkspace: () => void }) {
  const live = !!run;
  const py = run ? run.risk.price_yield_curve.map((p) => ({ y: +(p.yield_rate * 100).toFixed(3), price: +p.clean_price.toFixed(3) })) : DEMO_PY;
  const cfs = run ? run.price.cashflows.slice(0, 40).map((c, i) => ({ n: i + 1, pv: +Number(c.present_value).toFixed(3) })) : [];
  const shocks = run ? [...run.risk.shock_scenarios].sort((a, b) => a.shock_bps - b.shock_bps).map((s) => ({ bps: `${s.shock_bps > 0 ? '+' : ''}${s.shock_bps}`, pct: +(s.actual_pct_change * 100).toFixed(3) })) : [];
  const kpis = run
    ? [
        { l: 'Modified duration', v: `${fmtNum(run.risk.modified_duration, 3)} y` },
        { l: 'Convexity', v: fmtNum(run.risk.convexity, 2) },
        { l: 'DV01', v: fmtNum(run.risk.dv01, 4) },
        { l: 'Implied YTM', v: `${fmtNum(run.ytm.ytm * 100, 4)}%` },
      ]
    : [];
  const tip = { background: 'rgba(7,13,31,.92)', border: '1px solid rgba(34,211,238,.3)', borderRadius: 10, fontSize: 12 };
  return (
    <section id="analytics" className="relative px-6 py-32 sm:px-12">
      <SectionTitle eyebrow="Analytics" title="Visualize the shape of risk" body="The towers behind this section are the present value of each cash flow from your last valuation. Until you run one, they show an illustrative demo." />
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <SourceBadge live={live} label={live ? 'Live · from your last valuation' : 'Demo data · illustrative 10Y 4.25% bond'} />
          {!live && (
            <Magnetic><button onClick={onGoWorkspace} className="rounded-full border border-cyan-300/40 bg-cyan-300/10 px-4 py-2 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20">Run a valuation →</button></Magnetic>
          )}
        </div>
        {kpis.length > 0 && (
          <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {kpis.map((k, i) => (
              <motion.div key={k.l} {...reveal} transition={{ ...reveal.transition, delay: i * 0.06 }}>
                <TiltCard className="glass floaty rounded-2xl p-4" max={10}>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">{k.l}</div>
                  <div className="mt-1 font-mono text-xl text-white">{k.v}</div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        )}
        <div className="grid gap-5 lg:grid-cols-2">
          <motion.div {...reveal} className="glass rounded-3xl p-6">
            <div className="mb-3 text-sm text-white">Price–yield profile</div>
            <div className="h-64">
              <ResponsiveContainer>
                <AreaChart data={py}>
                  <defs><linearGradient id="pyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.45} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="rgba(148,197,255,0.08)" vertical={false} />
                  <XAxis dataKey="y" unit="%" tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip contentStyle={tip} formatter={(v: number) => [v.toFixed(3), 'Clean price']} labelFormatter={(l) => `Yield ${l}%`} />
                  <Area type="monotone" dataKey="price" stroke="#22d3ee" strokeWidth={2.5} fill="url(#pyg)" animationDuration={1400} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
          <motion.div {...reveal} className="glass rounded-3xl p-6">
            <div className="mb-3 text-sm text-white">{live ? 'Parallel-shift price change (%)' : 'Rate-shock comparison'}</div>
            <div className="h-64">
              {live ? (
                <ResponsiveContainer>
                  <BarChart data={shocks}>
                    <CartesianGrid stroke="rgba(148,197,255,0.08)" vertical={false} />
                    <XAxis dataKey="bps" tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis unit="%" tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={tip} formatter={(v: number) => [`${v}%`, 'Δ price']} labelFormatter={(l) => `${l} bps`} />
                    <Bar dataKey="pct" radius={[4, 4, 0, 0]} animationDuration={1200}>
                      {shocks.map((s, i) => <Cell key={i} fill={s.pct >= 0 ? '#34d399' : '#fb7185'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400"><Activity className="mb-2 h-6 w-6 text-slate-500" />Shock scenarios appear after you run a valuation in the workspace.</div>
              )}
            </div>
          </motion.div>
          {live && (
            <motion.div {...reveal} className="glass rounded-3xl p-6 lg:col-span-2">
              <div className="mb-3 text-sm text-white">Present value by cash flow</div>
              <div className="h-56">
                <ResponsiveContainer>
                  <BarChart data={cfs}>
                    <CartesianGrid stroke="rgba(148,197,255,0.08)" vertical={false} />
                    <XAxis dataKey="n" tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#7d93b8', fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={tip} formatter={(v: number) => [v.toFixed(3), 'PV']} labelFormatter={(l) => `Cash flow #${l}`} />
                    <Bar dataKey="pv" fill="#a78bfa" radius={[4, 4, 0, 0]} animationDuration={1200} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
