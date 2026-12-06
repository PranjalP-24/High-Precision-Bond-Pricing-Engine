import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Loader2, Lock, Play, RotateCcw } from 'lucide-react';
import { bondxApi } from '../../services/api';
import type { AuthUser, PriceCalculationResponse, RiskAnalyticsResponse, YTMResponse } from '../../types/bond';
import { Magnetic } from '../fx/Magnetic';
import { TiltCard } from '../fx/TiltCard';
import { setScenePricingData } from '../scene/sceneStore';
import { useCountUp } from './useCountUp';
import { fmtNum, fmtPct } from '../../utils/format';

export interface WorkspaceRun {
  price: PriceCalculationResponse;
  risk: RiskAnalyticsResponse;
  ytm: YTMResponse;
  ranAt: number;
}

interface FormValues {
  face_value: number;
  coupon_pct: number;
  yield_pct: number;
  coupon_frequency: number;
  issue_date: string;
  settlement_date: string;
  maturity_date: string;
  day_count_convention: string;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
function defaults(): FormValues {
  const now = new Date();
  const issue = new Date(now);
  issue.setFullYear(issue.getFullYear() - 1);
  const maturity = new Date(now);
  maturity.setFullYear(maturity.getFullYear() + 9);
  return {
    face_value: 100,
    coupon_pct: 4.25,
    yield_pct: 4.4,
    coupon_frequency: 2,
    issue_date: iso(issue),
    settlement_date: iso(now),
    maturity_date: iso(maturity),
    day_count_convention: 'ACT/ACT_ICMA',
  };
}

const field =
  'w-full rounded-lg border border-white/10 bg-[#050a18]/80 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-cyan-300/60 focus:shadow-[0_0_0_3px_rgba(34,211,238,0.12)] hover:border-white/25';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400';

function Metric({ name, value, decimals, suffix = '', hint }: { name: string; value: number | null; decimals: number; suffix?: string; hint: string }) {
  const v = useCountUp(value);
  return (
    <TiltCard className="glass rounded-2xl p-4" max={6}>
      <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">{name}</div>
      <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-white">
        {v === null ? '—' : `${fmtNum(v, decimals)}${suffix}`}
      </div>
      <div className="mt-1 text-[10px] text-slate-500">{hint}</div>
    </TiltCard>
  );
}

function ConfidenceRing({ ytm }: { ytm: YTMResponse }) {
  // Confidence is derived from the solver's own verifiable output (convergence + residual) — not a model score.
  const residual = Math.abs(ytm.pricing_residual);
  const score = ytm.converged ? Math.max(0, Math.min(1, 1 - Math.log10(Math.max(residual, 1e-12) / 1e-12) / 12)) : 0;
  const pct = Math.round(score * 100);
  const c = 2 * Math.PI * 42;
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-24 w-24 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <motion.circle
            cx="50" cy="50" r="42" fill="none" stroke="url(#confGrad)" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - score) }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          />
          <defs>
            <linearGradient id="confGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-xl text-white">{pct}</span>
          <span className="text-[8px] uppercase tracking-widest text-slate-400">solver</span>
        </div>
      </div>
      <div className="text-xs leading-relaxed text-slate-300">
        <div className="flex items-center gap-1.5 font-medium text-white">
          {ytm.converged ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertTriangle className="h-4 w-4 text-amber-400" />}
          {ytm.converged ? 'Round-trip converged' : 'Did not converge'}
        </div>
        <div className="mt-1 text-slate-400">
          Re-solving YTM from the computed clean price took <span className="font-mono text-slate-200">{ytm.iterations}</span> iterations ({ytm.method}); residual{' '}
          <span className="font-mono text-slate-200">{residual.toExponential(2)}</span>.
        </div>
        <div className="mt-1 text-[10px] text-slate-500">Derived from the engine's own solver output, not a statistical model.</div>
      </div>
    </div>
  );
}

export function PricingWorkspace({
  currentUser,
  onOpenAuth,
  onResult,
  run,
}: {
  currentUser: AuthUser | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onResult: (run: WorkspaceRun | null) => void;
  run: WorkspaceRun | null;
}) {
  const { register, handleSubmit, reset } = useForm<FormValues>({ defaultValues: defaults() });
  const [gateMsg, setGateMsg] = useState<string | null>(null);
  const canPrice = currentUser && currentUser.role !== 'VIEWER';

  const mutation = useMutation({
    mutationFn: async (v: FormValues): Promise<WorkspaceRun> => {
      const term_sheet = {
        face_value: Number(v.face_value),
        redemption_value: Number(v.face_value),
        issue_date: v.issue_date,
        settlement_date: v.settlement_date,
        maturity_date: v.maturity_date,
        coupon_rate: Number(v.coupon_pct) / 100,
        coupon_frequency: Number(v.coupon_frequency),
        coupon_type: 'FIXED',
        floating_spread_bps: 0,
        benchmark_rate: 0,
        day_count_convention: v.day_count_convention,
        business_day_convention: 'MODIFIED_FOLLOWING',
        payment_calendar: 'US_GOVT',
        first_coupon_date: null,
        last_coupon_date: null,
        amortization_type: 'BULLET',
      };
      const market_yield = Number(v.yield_pct) / 100;
      const [price, risk] = await Promise.all([
        bondxApi.calculatePrice({ term_sheet, market_yield, output_precision: 6, persist_history: false }),
        bondxApi.getRiskAnalytics({ term_sheet, market_yield }),
      ]);
      const ytm = await bondxApi.solveYtm({ term_sheet, target_price: Number(price.clean_price), price_type: 'CLEAN' });
      return { price, risk, ytm, ranAt: Date.now() };
    },
    onSuccess: (r) => {
      onResult(r);
      setScenePricingData({ cashflowPv: r.price.cashflows.map((c) => Number(c.present_value)), label: 'workspace' });
    },
  });

  const submit = (v: FormValues) => {
    setGateMsg(null);
    if (!currentUser) {
      setGateMsg('Sign in to run live pricing. The engine API requires an authenticated Quant Analyst or Admin account.');
      onOpenAuth('login');
      return;
    }
    if (!canPrice) {
      setGateMsg('Your VIEWER role is read-only. Sign in as a Quant Analyst or Admin to run pricing calculations.');
      return;
    }
    mutation.mutate(v);
  };

  const clean = run ? Number(run.price.clean_price) : null;
  const dirty = run ? Number(run.price.dirty_price) : null;
  const ai = run ? Number(run.price.accrued_interest) : null;
  const face = run ? Number(run.price.face_value) : null;
  const parity = clean !== null && face !== null ? (clean > face ? 'premium' : clean < face ? 'discount' : 'par') : null;
  const shocks = run?.risk.shock_scenarios.filter((s) => Math.abs(s.shock_bps) === 50 || Math.abs(s.shock_bps) === 100) ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleSubmit(submit)} className="glass neon-border rounded-3xl p-6 lg:col-span-5" noValidate>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">Input console</div>
            <h3 className="mt-1 text-lg font-medium text-white">Fixed-rate bond term sheet</h3>
          </div>
          <button type="button" onClick={() => { reset(defaults()); onResult(null); setScenePricingData(null); mutation.reset(); setGateMsg(null); }} className="rounded-full border border-white/10 p-2 text-slate-400 transition hover:border-cyan-300/50 hover:text-cyan-200" aria-label="Reset form">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={label} htmlFor="ws-face">Face value</label><input id="ws-face" type="number" step="any" min="0" {...register('face_value', { required: true })} className={field} /></div>
          <div>
            <label className={label} htmlFor="ws-freq">Coupon frequency</label>
            <select id="ws-freq" {...register('coupon_frequency', { valueAsNumber: true })} className={field}>
              <option value={1}>Annual</option><option value={2}>Semiannual</option><option value={4}>Quarterly</option><option value={12}>Monthly</option>
            </select>
          </div>
          <div><label className={label} htmlFor="ws-cpn">Coupon rate (%)</label><input id="ws-cpn" type="number" step="0.01" min="0" {...register('coupon_pct', { required: true })} className={field} /></div>
          <div><label className={label} htmlFor="ws-yld">Market yield (%)</label><input id="ws-yld" type="number" step="0.01" {...register('yield_pct', { required: true })} className={field} /></div>
          <div><label className={label} htmlFor="ws-iss">Issue date</label><input id="ws-iss" type="date" {...register('issue_date', { required: true })} className={field} /></div>
          <div><label className={label} htmlFor="ws-set">Settlement</label><input id="ws-set" type="date" {...register('settlement_date', { required: true })} className={field} /></div>
          <div><label className={label} htmlFor="ws-mat">Maturity</label><input id="ws-mat" type="date" {...register('maturity_date', { required: true })} className={field} /></div>
          <div>
            <label className={label} htmlFor="ws-dc">Day count</label>
            <select id="ws-dc" {...register('day_count_convention')} className={field}>
              <option value="ACT/ACT_ICMA">ACT/ACT ICMA</option><option value="ACT/ACT_ISDA">ACT/ACT ISDA</option><option value="ACT/360">ACT/360</option><option value="ACT/365F">ACT/365F</option><option value="30/360_US">30/360 US</option><option value="30E/360">30E/360</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Magnetic>
            <button type="submit" disabled={mutation.isPending} className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-semibold text-[#03050b] shadow-[0_0_34px_rgba(34,211,238,0.4)] transition hover:shadow-[0_0_50px_rgba(139,92,246,0.55)] disabled:opacity-60">
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : currentUser ? <Play className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {mutation.isPending ? 'Pricing…' : currentUser ? 'Generate valuation' : 'Sign in to price'}
            </button>
          </Magnetic>
          <span className="text-[11px] text-slate-500">Runs on the live engine API — nothing here is simulated.</span>
        </div>

        <AnimatePresence>
          {(gateMsg || mutation.isError) && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-xs text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{gateMsg ?? (mutation.error as Error).message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      <div className="space-y-4 lg:col-span-7">
        {!run && !mutation.isPending && (
          <div className="glass flex h-full min-h-[320px] flex-col items-center justify-center rounded-3xl p-8 text-center">
            <div className="floaty mb-4 h-14 w-14 rounded-full border border-cyan-300/30 bg-cyan-300/5 shadow-[0_0_40px_rgba(34,211,238,0.25)]" />
            <div className="text-sm font-medium text-white">Awaiting a term sheet</div>
            <p className="mt-1 max-w-sm text-xs text-slate-400">Enter bond parameters and generate a valuation. Results, risk shocks and the 3D cash-flow towers in the lab are populated only from the real engine response.</p>
          </div>
        )}
        {mutation.isPending && (
          <div className="glass flex min-h-[320px] items-center justify-center rounded-3xl" role="status">
            <div className="flex items-center gap-3 text-sm text-cyan-200"><Loader2 className="h-5 w-5 animate-spin" />Running DCF, risk and solver round-trip…</div>
          </div>
        )}
        {run && !mutation.isPending && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Metric name="Clean price" value={clean} decimals={4} hint={parity ? `Trading at a ${parity} to face` : ''} />
              <Metric name="Dirty price" value={dirty} decimals={4} hint="Clean + accrued interest" />
              <Metric name="Accrued interest" value={ai} decimals={4} hint={`${run.price.cashflows.length} cash flows scheduled`} />
            </div>
            <div className="glass rounded-3xl p-5">
              <ConfidenceRing ytm={run.ytm} />
            </div>
            <div className="glass rounded-3xl p-5">
              <div className="mb-3 text-[10px] uppercase tracking-[0.2em] text-violet-300">Rate-shock outlook (engine scenarios)</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {shocks.sort((a, b) => a.shock_bps - b.shock_bps).map((s) => (
                  <div key={s.shock_bps} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="text-[10px] text-slate-400">{s.shock_bps > 0 ? '+' : ''}{s.shock_bps} bps</div>
                    <div className={`mt-1 font-mono text-sm ${s.actual_pct_change >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{s.actual_pct_change >= 0 ? '+' : ''}{(s.actual_pct_change * 100).toFixed(2)}%</div>
                    <div className="text-[10px] text-slate-500">dirty {fmtNum(s.shocked_dirty_price, 3)}</div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Modified duration {fmtNum(run.risk.modified_duration, 3)} y, DV01 {fmtNum(run.risk.dv01, 4)}, convexity {fmtNum(run.risk.convexity, 2)}. Market yield {fmtPct(run.price.market_yield, 3)} vs coupon {fmtPct(run.price.coupon_rate, 3)}.
                These are descriptive sensitivities, not investment advice.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
