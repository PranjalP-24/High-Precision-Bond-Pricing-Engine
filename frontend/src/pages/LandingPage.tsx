import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Activity, Bookmark, Briefcase, Gauge, Layers, Menu, ShieldCheck, X } from 'lucide-react';
import { bondxApi } from '../services/api';
import { convertCurrencyAmount, type DisplayCurrency } from '../utils/format';
import type { AuthUser } from '../types/bond';
import { SceneBackdrop } from '../components/scene/SceneBackdrop';
import { sceneState, setScenePricingData } from '../components/scene/sceneStore';
import { IntroLoader } from '../components/landing/IntroLoader';
import { AnalyticsSection, DashboardSection, Hero, IntelligenceSection, SectionTitle, reveal } from '../components/landing/Sections';
import { PricingWorkspace, type WorkspaceRun } from '../components/landing/PricingWorkspace';
import { Magnetic } from '../components/fx/Magnetic';

gsap.registerPlugin(ScrollTrigger);

const NAV = [
  { id: 'top', label: 'Entrance' },
  { id: 'dashboard', label: 'Control Center' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'analytics', label: 'Analytics' },
];

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: id === 'top' ? 'start' : 'start' });

export function LandingPage({
  currentUser,
  displayCurrency,
  onChangeCurrency,
  onOpenAuth,
  onEnterWorkbench,
}: {
  currentUser: AuthUser | null;
  displayCurrency: DisplayCurrency;
  onChangeCurrency: (ccy: DisplayCurrency) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onEnterWorkbench: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('top');
  const [run, setRun] = useState<WorkspaceRun | null>(null);
  const markReady = useCallback(() => setSceneReady(true), []);

  const { data: preview } = useQuery({ queryKey: ['public-summary'], queryFn: bondxApi.getPublicSummary, retry: 0 });
  const { data: curves } = useQuery({
    queryKey: ['landing-curves'],
    queryFn: () => bondxApi.listYieldCurves(),
    enabled: !!currentUser,
    retry: 0,
  });

  // reset the shared 3D data when leaving the page
  useEffect(() => () => setScenePricingData(null), []);

  // scroll-driven camera + hero parallax + section tracking
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => (sceneState.progress = self.progress),
      });
      gsap.to('[data-hero]', {
        yPercent: -18,
        opacity: 0.0,
        ease: 'none',
        scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom 30%', scrub: true },
      });
      NAV.forEach(({ id }) =>
        ScrollTrigger.create({ trigger: `#${id}`, start: 'top 55%', end: 'bottom 45%', onToggle: (s) => s.isActive && setActive(id) }),
      );
    }, root);
    return () => {
      ctx.revert();
      sceneState.progress = 0;
    };
  }, []);

  // cinematic walk-in once the loader finishes
  useEffect(() => {
    if (!introDone) return;
    const tween = gsap.to(sceneState, { intro: 1, duration: 3.6, ease: 'power3.inOut' });
    return () => {
      tween.kill();
    };
  }, [introDone]);

  const live = !!preview;
  const clean = preview?.benchmark_clean_price ?? 98.858;
  const ytm = preview?.benchmark_ytm ?? 0.044;
  const dur = preview?.benchmark_mod_duration ?? 7.438;
  const bonds = preview?.total_bonds ?? 12;
  const portfolioUsd = preview?.portfolio_value ?? 621447.23;
  const portfolio = convertCurrencyAmount(portfolioUsd, 'USD', displayCurrency);
  const sym = displayCurrency === 'INR' ? '₹' : '$';

  const metrics = [
    { key: 'clean', label: 'Benchmark clean price', value: clean, decimals: 3, live, icon: Gauge, detail: 'Clean price (excluding accrued interest) of the first instrument in the book, repriced by the DCF engine at its stored market yield.' },
    { key: 'ytm', label: 'Yield to maturity', value: ytm * 100, decimals: 2, suffix: '%', live, icon: Activity, detail: 'The market yield input for that instrument. Brent root-finding can invert any price back to this yield.' },
    { key: 'dur', label: 'Modified duration', value: dur, decimals: 3, suffix: ' y', live, icon: Layers, detail: 'First-order price sensitivity: roughly the % price change for a 1% parallel move in yield.' },
    { key: 'pv', label: `Portfolio value (${displayCurrency})`, value: portfolio, decimals: 2, prefix: sym, live, icon: Briefcase, detail: `Sum of dirty value across the seeded portfolio${displayCurrency === 'INR' ? ' at an indicative 1 USD = ₹84.50 display rate' : ''}. Seeded data is synthetic.` },
    { key: 'bonds', label: 'Instruments indexed', value: bonds, decimals: 0, live, icon: Bookmark, detail: 'Bonds stored in the engine database, including synthetic seeded instruments and any you add.' },
    { key: 'resid', label: 'Last solver residual', value: run ? Math.abs(run.ytm.pricing_residual) * 1e12 : null, decimals: 3, suffix: ' ×10⁻¹²', live: !!run, icon: ShieldCheck, detail: run ? 'Absolute pricing residual from re-solving YTM against your last computed clean price.' : 'Populated from your own run in the Pricing Workspace below — no value is assumed until then.' },
  ];

  const launch = () => (currentUser ? onEnterWorkbench() : onOpenAuth('login'));

  return (
    <div ref={rootRef} className="relative text-slate-100">
      <SceneBackdrop onReady={markReady} data={{ clean, ytm, duration: dur, bonds, isLive: live }} />
      <IntroLoader ready={sceneReady} onDone={() => setIntroDone(true)} />

      {/* navigation */}
      <motion.header initial={{ y: -40, opacity: 0 }} animate={introDone ? { y: 0, opacity: 1 } : {}} transition={{ duration: 0.8 }} className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-8">
        <div className="glass mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2.5">
          <button onClick={() => scrollToId('top')} className="flex items-center gap-2.5 pl-1" aria-label="BondX home">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-300 to-violet-500 font-mono text-xs font-bold text-[#03050b] shadow-[0_0_20px_rgba(34,211,238,0.5)]">BX</span>
            <span className="text-sm font-medium tracking-tight text-white">BondX <span className="text-slate-400">Lab</span></span>
          </button>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
            {NAV.map((n) => (
              <button key={n.id} onClick={() => scrollToId(n.id)} className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition ${active === n.id ? 'text-white' : 'text-slate-400 hover:text-slate-100'}`}>
                {active === n.id && <motion.span layoutId="navpill" className="absolute inset-0 rounded-full bg-white/[0.09] ring-1 ring-cyan-300/30" />}
                <span className="relative">{n.label}</span>
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden items-center rounded-full border border-white/15 bg-white/[0.04] p-0.5 text-[11px] font-medium sm:inline-flex">
              {(['USD', 'INR'] as const).map((ccy) => (
                <button key={ccy} type="button" onClick={() => onChangeCurrency(ccy)} className={`rounded-full px-2.5 py-1 transition ${displayCurrency === ccy ? 'bg-cyan-300 text-[#03050b]' : 'text-slate-300 hover:text-white'}`}>{ccy === 'INR' ? '₹ INR' : '$ USD'}</button>
              ))}
            </div>
            {currentUser ? (
              <button onClick={onEnterWorkbench} className="rounded-full border border-cyan-300/40 bg-cyan-300/10 px-4 py-2 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20">Open workbench</button>
            ) : (
              <>
                <button onClick={() => onOpenAuth('login')} className="hidden rounded-full px-3 py-2 text-xs font-medium text-slate-300 transition hover:text-white sm:block">Sign in</button>
                <button onClick={() => onOpenAuth('register')} className="rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white transition hover:border-cyan-300/60">Register</button>
              </>
            )}
            <button className="rounded-full p-2 text-slate-300 md:hidden" onClick={() => setMenuOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={menuOpen}>{menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          </div>
        </div>
        {menuOpen && (
          <div className="glass mx-auto mt-2 max-w-6xl rounded-2xl p-2 md:hidden">
            {NAV.map((n) => (
              <button key={n.id} onClick={() => { setMenuOpen(false); scrollToId(n.id); }} className="block w-full rounded-xl px-4 py-3 text-left text-sm text-slate-200 hover:bg-white/[0.06]">{n.label}</button>
            ))}
          </div>
        )}
      </motion.header>

      <main className="relative z-10">
        <Hero show={introDone} onLaunch={launch} onExplore={() => scrollToId('intelligence')} />
        <DashboardSection metrics={metrics} isLive={live} />
        <IntelligenceSection curves={curves} signedIn={!!currentUser} />

        <section id="workspace" className="relative bg-[#03050b]/55 px-6 py-32 backdrop-blur-[3px] sm:px-12">
          <SectionTitle eyebrow="Pricing workspace" title="Price a bond in seconds" body="Enter a term sheet and the engine returns clean and dirty price, accrued interest, risk sensitivities and a solver round-trip check. Requires a Quant Analyst or Admin sign-in." />
          <motion.div {...reveal} className="mx-auto max-w-6xl">
            <PricingWorkspace currentUser={currentUser} onOpenAuth={onOpenAuth} run={run} onResult={setRun} />
          </motion.div>
        </section>

        <AnalyticsSection run={run} onGoWorkspace={() => scrollToId('workspace')} />

        <section className="relative flex min-h-[80vh] items-center justify-center px-6 py-32 text-center">
          <motion.div {...reveal} className="max-w-3xl">
            <h2 className="text-4xl font-medium tracking-tight text-white sm:text-6xl">Step inside the <span className="text-gradient">full workbench.</span></h2>
            <p className="mx-auto mt-5 max-w-xl text-sm text-slate-300/85 sm:text-base">Thirteen institutional views: portfolio analytics, cash-flow schedules, yield curves, risk, bulk pricing and benchmarks.</p>
            <div className="mt-9 flex justify-center gap-4">
              <Magnetic><button onClick={launch} className="rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 px-9 py-4 text-sm font-semibold text-[#03050b] shadow-[0_0_44px_rgba(34,211,238,0.45)]">{currentUser ? 'Open workbench' : 'Sign in to launch'}</button></Magnetic>
            </div>
            <p className="mx-auto mt-12 max-w-xl text-[11px] leading-relaxed text-slate-500">BondX is a simulated engineering system. Seeded instruments, curves and demand elasticity use clearly labelled synthetic data and are not connected to live market feeds.</p>
          </motion.div>
        </section>
      </main>
    </div>
  );
}
