'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import {
  AnchorLogo,
  CoinGeckoLogo,
  FastifyLogo,
  HeliusLogo,
  JupiterLogo,
  NextJsLogo,
  OrcaLogo,
  PhantomLogo,
  RaydiumLogo,
  RustLogo,
  SolanaLogo,
  TailwindLogo,
  TypeScriptLogo,
  ZodLogo,
} from './ChainLogos';

interface PipelineStage {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  detail: string;
  logo: React.ReactNode;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'ingest',
    step: '01',
    title: 'Pool & OHLCV Ingestion',
    subtitle: 'CoinGecko Onchain',
    detail: 'Discovers active Solana pools, reserve depth, and historical candles with explicit freshness flags.',
    logo: <CoinGeckoLogo className="h-6 w-6" />,
  },
  {
    id: 'score',
    step: '02',
    title: 'Quantitative Risk Engine',
    subtitle: 'Fastify + Zod',
    detail: 'Scores liquidity pressure, HHI concentration, volatility, and quote-to-reference price deviation.',
    logo: <FastifyLogo className="h-6 w-6" />,
  },
  {
    id: 'quote',
    step: '03',
    title: 'Executable Route & Sign',
    subtitle: 'Jupiter v2 + Phantom',
    detail: 'Builds integer base-unit quotes with minimum-output thresholds; Phantom signs only on your approval.',
    logo: <JupiterLogo className="h-6 w-6" />,
  },
  {
    id: 'verify',
    step: '04',
    title: 'Balance-Delta Proof',
    subtitle: 'Helius + Anchor',
    detail: 'Verifies exact SPL token account deltas on Solana and generates a verifiable execution receipt.',
    logo: <HeliusLogo className="h-6 w-6" />,
  },
];

const TECH_BUCKETS = [
  {
    title: 'Web3 Chains & Liquidity Venues',
    subtitle: 'Real-time Solana execution & pool discovery',
    logos: [
      { name: 'Solana', icon: <SolanaLogo className="h-7 w-7" /> },
      { name: 'Jupiter', icon: <JupiterLogo className="h-7 w-7" /> },
      { name: 'Raydium', icon: <RaydiumLogo className="h-7 w-7" /> },
      { name: 'Orca', icon: <OrcaLogo className="h-7 w-7" /> },
      { name: 'Phantom', icon: <PhantomLogo className="h-7 w-7" /> },
      { name: 'Helius', icon: <HeliusLogo className="h-7 w-7" /> },
    ],
  },
  {
    title: 'Application & API Stack',
    subtitle: 'Type-safe terminal & deterministic risk engine',
    logos: [
      { name: 'Next.js', icon: <NextJsLogo className="h-7 w-7" /> },
      { name: 'TypeScript', icon: <TypeScriptLogo className="h-7 w-7" /> },
      { name: 'Tailwind', icon: <TailwindLogo className="h-7 w-7" /> },
      { name: 'Fastify', icon: <FastifyLogo className="h-7 w-7" /> },
      { name: 'Zod', icon: <ZodLogo className="h-7 w-7" /> },
      { name: 'Rust / Anchor', icon: <RustLogo className="h-7 w-7" /> },
    ],
  },
];

const TELEMETRY_PILLS = [
  { label: 'Liquidity Weight', value: '35%', accent: '#E9C22E' },
  { label: 'Price Impact Weight', value: '25%', accent: '#F2772F' },
  { label: 'Volatility Weight', value: '15%', accent: '#3FB874' },
  { label: 'Concentration Weight', value: '15%', accent: '#C564C4' },
  { label: 'Deviation Weight', value: '10%', accent: '#0D0D0C' },
];

export function BentoTechGrid() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const autoTrackRef = useRef<HTMLDivElement | null>(null);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [tradeSizePreset, setTradeSizePreset] = useState(35_000);

  // Automatically cycle active pipeline stage every 2.4s without clicking
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % PIPELINE_STAGES.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  // GSAP scroll reveals + 2 automatically moving bento elements
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.liqo-bento-card',
        { opacity: 0, y: 48, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.85,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.liqo-logo-tile',
        { opacity: 0, y: 20, scale: 0.92 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.55,
          stagger: 0.04,
          ease: 'back.out(1.4)',
          scrollTrigger: {
            trigger: '.liqo-tech-buckets',
            start: 'top 84%',
            once: true,
          },
        }
      );

      if (!reducedMotion) {
        // Continuous horizontal risk-weight ticker inside Bento
        if (autoTrackRef.current) {
          gsap.to(autoTrackRef.current, {
            xPercent: -50,
            duration: 18,
            repeat: -1,
            ease: 'none',
          });
        }
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const activeStage = PIPELINE_STAGES[activeStageIdx] ?? PIPELINE_STAGES[0];
  const simulatedImpactBps = Math.max(4, Math.round(tradeSizePreset / 1800));
  const riskLabel =
    simulatedImpactBps < 20 ? 'LOW' : simulatedImpactBps < 60 ? 'MODERATE' : 'HIGH';

  return (
    <section ref={sectionRef} className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/55">
            Execution Intelligence Architecture
          </p>
          <h2 className="mt-1.5 text-3xl font-medium tracking-tight text-[#0D0D0C] sm:text-4xl">
            Built to protect size, price, and settlement
          </h2>
        </div>
        <Link
          href="/analytics"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C] bg-[#0D0D0C] px-4 py-2 text-xs font-medium text-[#FBF6EF] transition hover:bg-transparent hover:text-[#0D0D0C]"
        >
          <span>Open Live Analytics</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Bento Card 1 (Auto-Moving Pipeline): 7 cols */}
        <div
          className="liqo-bento-card relative overflow-hidden rounded-3xl border-[1.6px] border-[#0D0D0C]/15 bg-white/85 p-6 shadow-[0_18px_40px_-20px_rgba(13,13,12,0.16)] lg:col-span-7"
          style={{
            backgroundImage:
              'radial-gradient(75% 75% at 92% 10%, rgba(246, 222, 104, 0.28), transparent 65%), radial-gradient(70% 70% at 8% 92%, rgba(249, 150, 84, 0.22), transparent 65%)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#0D0D0C]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#3FB874]" />
                Auto-Cycling Execution Pipeline
              </span>
              <h3 className="mt-2.5 text-xl font-medium tracking-tight text-[#0D0D0C]">
                Four-stage pre-trade &amp; post-trade verification
              </h3>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {PIPELINE_STAGES.map((stage, idx) => {
              const isActive = idx === activeStageIdx;
              return (
                <div
                  key={stage.id}
                  onClick={() => setActiveStageIdx(idx)}
                  className={`cursor-pointer rounded-2xl border p-4 transition-all duration-300 ${
                    isActive
                      ? '-translate-y-1 border-[#0D0D0C] bg-[#0D0D0C] text-[#FBF6EF] shadow-lg'
                      : 'border-[#0D0D0C]/12 bg-white/90 text-[#0D0D0C] hover:border-[#0D0D0C]/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-current/15 bg-white text-[#0D0D0C]">
                      {stage.logo}
                    </span>
                    <span className="font-mono text-xs opacity-60">{stage.step}</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold">{stage.title}</p>
                  <p className="mt-0.5 text-xs opacity-70">{stage.subtitle}</p>
                </div>
              );
            })}
          </div>

          {activeStage ? (
            <div className="mt-4 rounded-2xl border border-[#0D0D0C]/12 bg-[#FBF6EF]/95 px-4 py-3 text-xs text-[#0D0D0C]/80">
              <strong className="font-semibold text-[#0D0D0C]">
                Stage {activeStage.step} — {activeStage.title}:
              </strong>{' '}
              {activeStage.detail}
            </div>
          ) : null}
        </div>

        {/* Bento Card 2 (Stationary Card + Live Risk Ticker): 5 cols */}
        <div
          className="liqo-bento-card relative flex flex-col justify-between overflow-hidden rounded-3xl border-[1.6px] border-[#0D0D0C]/15 bg-white/85 p-6 shadow-[0_18px_40px_-20px_rgba(13,13,12,0.16)] lg:col-span-5"
          style={{
            backgroundImage:
              'radial-gradient(80% 80% at 88% 12%, rgba(150, 206, 150, 0.34), transparent 65%), radial-gradient(70% 70% at 15% 90%, rgba(222, 150, 200, 0.24), transparent 65%)',
          }}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#0D0D0C]">
                Live Depth &amp; Risk Weights
              </span>
              <SlidersHorizontal className="h-4 w-4 text-[#0D0D0C]/60" />
            </div>
            <h3 className="mt-2.5 text-xl font-medium tracking-tight text-[#0D0D0C]">
              Size vs. Liquidity Pressure
            </h3>
            <p className="mt-1.5 text-sm text-[#0D0D0C]/65">
              Understand how order size impacts ±2% pool depth before Phantom prompts for a signature.
            </p>
          </div>

          {/* Auto-moving risk weight ticker */}
          <div className="my-4 overflow-hidden rounded-full border border-[#0D0D0C]/10 bg-[#FBF6EF] py-2">
            <div ref={autoTrackRef} className="flex w-max gap-3 px-3">
              {[...TELEMETRY_PILLS, ...TELEMETRY_PILLS].map((pill, i) => (
                <span
                  key={`${pill.label}-${i}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C]/12 bg-white px-3 py-1 text-[11px] font-medium text-[#0D0D0C]"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: pill.accent }}
                  />
                  <span>{pill.label}</span>
                  <strong className="font-mono">{pill.value}</strong>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#0D0D0C]/12 bg-white/95 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#0D0D0C]/60">Simulated Order Size</span>
              <span className="font-mono text-sm font-semibold text-[#0D0D0C] tabular-nums">
                ${tradeSizePreset.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={1000}
              max={250000}
              step={1000}
              value={tradeSizePreset}
              onChange={(e) => setTradeSizePreset(Number(e.target.value))}
              aria-label="Simulated order size in USD"
              className="w-full accent-[#0D0D0C]"
            />
            <div className="grid grid-cols-3 gap-2 border-t border-[#0D0D0C]/10 pt-3 text-xs">
              <div>
                <span className="text-[#0D0D0C]/50">Impact</span>
                <p className="mt-0.5 font-mono font-semibold text-[#0D0D0C]">
                  ~{simulatedImpactBps} bps
                </p>
              </div>
              <div>
                <span className="text-[#0D0D0C]/50">Risk Tier</span>
                <p className="mt-0.5 font-mono font-semibold text-[#0D0D0C]">
                  {riskLabel}
                </p>
              </div>
              <div>
                <span className="text-[#0D0D0C]/50">Guard</span>
                <p className="mt-0.5 font-mono font-semibold text-[#15803d]">
                  Min-Out
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/execute"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#0D0D0C] bg-[#0D0D0C] px-4 py-2.5 text-xs font-medium text-[#FBF6EF] transition hover:bg-transparent hover:text-[#0D0D0C]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Launch Guarded Execution</span>
          </Link>
        </div>

        {/* Bento Card 3 (Real Logos for Web3 Chains & Tech Buckets): 12 cols */}
        <div
          className="liqo-bento-card liqo-tech-buckets relative overflow-hidden rounded-3xl border-[1.6px] border-[#0D0D0C]/15 bg-white/85 p-6 shadow-[0_18px_40px_-20px_rgba(13,13,12,0.16)] lg:col-span-12"
          style={{
            backgroundImage:
              'radial-gradient(75% 75% at 12% 15%, rgba(222, 150, 200, 0.24), transparent 65%), radial-gradient(75% 75% at 88% 85%, rgba(246, 222, 104, 0.24), transparent 65%)',
          }}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#0D0D0C]">
                Verified Ecosystem &amp; Stack
              </span>
              <h3 className="mt-2 text-xl font-medium tracking-tight text-[#0D0D0C]">
                Powered by Solana-native protocols and type-safe infrastructure
              </h3>
            </div>
            <AnchorLogo className="h-6 w-6 opacity-70" />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {TECH_BUCKETS.map((bucket) => (
              <div
                key={bucket.title}
                className="rounded-2xl border border-[#0D0D0C]/12 bg-[#FBF6EF]/75 p-5"
              >
                <h4 className="text-sm font-semibold text-[#0D0D0C]">
                  {bucket.title}
                </h4>
                <p className="mt-0.5 text-xs text-[#0D0D0C]/55">
                  {bucket.subtitle}
                </p>
                <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {bucket.logos.map((logo) => (
                    <div
                      key={logo.name}
                      title={logo.name}
                      className="liqo-logo-tile group flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#0D0D0C]/12 bg-white p-3 shadow-sm transition-all hover:-translate-y-1 hover:border-[#0D0D0C]"
                    >
                      {logo.icon}
                      <span className="text-[10px] font-medium text-[#0D0D0C]/70 group-hover:text-[#0D0D0C]">
                        {logo.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
