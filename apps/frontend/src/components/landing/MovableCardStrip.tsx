'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MoveHorizontal, Pause, Play } from 'lucide-react';
import {
  AnchorLogo,
  CoinGeckoLogo,
  EthereumLogo,
  HeliusLogo,
  JupiterLogo,
  PhantomLogo,
  RaydiumLogo,
  SolanaLogo,
} from './ChainLogos';

interface MarqueeCard {
  id: string;
  title: string;
  tag: string;
  metric: string;
  description: string;
  borderVariant: 'black' | 'white';
  gradient: string;
  icon: React.ReactNode;
}

const CARDS: MarqueeCard[] = [
  {
    id: 'solana-depth',
    title: '±2% Orderbook & CLMM Depth',
    tag: 'POOL DEPTH',
    metric: 'Real-Time Reserves',
    description:
      'See how much of a pool’s active tick liquidity your swap will consume before your order hits the book.',
    borderVariant: 'black',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(246, 222, 104, 0.42), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #FBF6EF 100%)',
    icon: <SolanaLogo className="h-6 w-6" />,
  },
  {
    id: 'jupiter-quote',
    title: 'Jupiter Quote vs. Reference',
    tag: 'DEVIATION GUARD',
    metric: 'Bps Spread Check',
    description:
      'Every Jupiter Swap v2 route is benchmarked against independent CoinGecko Onchain spot prices.',
    borderVariant: 'white',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(150, 206, 150, 0.4), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #F7F5EE 100%)',
    icon: <JupiterLogo className="h-6 w-6" />,
  },
  {
    id: 'raydium-orca',
    title: 'Cross-DEX Liquidity Split',
    tag: 'HHI CONCENTRATION',
    metric: 'Multi-Venue',
    description:
      'Spot single-LP dominance and thin Raydium or Orca pools before routing size into illiquid ticks.',
    borderVariant: 'black',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(249, 150, 84, 0.36), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #FBF6EF 100%)',
    icon: <RaydiumLogo className="h-6 w-6" />,
  },
  {
    id: 'phantom-auth',
    title: 'Explicit Phantom Approval',
    tag: 'NON-CUSTODIAL',
    metric: 'Zero Auto-Sign',
    description:
      'You inspect exact integer base units, minimum received, and risk warnings before Phantom ever opens.',
    borderVariant: 'white',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(222, 150, 200, 0.38), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #FBF6EF 100%)',
    icon: <PhantomLogo className="h-6 w-6" />,
  },
  {
    id: 'helius-delta',
    title: 'Helius Balance-Delta Proof',
    tag: 'POST-TRADE',
    metric: 'SPL Verification',
    description:
      'Verify exact pre- and post-swap token account deltas on-chain and receive an auditable execution receipt.',
    borderVariant: 'black',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(249, 150, 84, 0.34), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #F7F5EE 100%)',
    icon: <HeliusLogo className="h-6 w-6" />,
  },
  {
    id: 'coingecko-fresh',
    title: 'Stale & Incomplete Feed Flags',
    tag: 'DATA INTEGRITY',
    metric: 'Live / Cached',
    description:
      'Never trade on silent stale caches. LIQO labels every market metric with exact source timestamps.',
    borderVariant: 'white',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(150, 206, 150, 0.35), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #FBF6EF 100%)',
    icon: <CoinGeckoLogo className="h-6 w-6" />,
  },
  {
    id: 'anchor-pda',
    title: 'Anchor Atomic Guardrail',
    tag: 'ON-CHAIN PDA',
    metric: 'Min-Out Enforced',
    description:
      'Programmatic PDA escrow checks actual received SPL output against your minimum threshold atomically.',
    borderVariant: 'black',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(246, 222, 104, 0.36), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #FBF6EF 100%)',
    icon: <AnchorLogo className="h-6 w-6" />,
  },
  {
    id: 'cross-chain',
    title: 'Solana Speed, Institutional Rigor',
    tag: 'BENCHMARK',
    metric: '400ms Slots',
    description:
      'Sub-second Solana finality paired with institutional pre-trade impact and slippage analytics.',
    borderVariant: 'white',
    gradient:
      'radial-gradient(85% 85% at 92% 8%, rgba(222, 150, 200, 0.32), transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #FBF6EF 100%)',
    icon: <EthereumLogo className="h-6 w-6" />,
  },
];

export function MovableCardStrip() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      // Reveal animation on scroll
      gsap.fromTo(
        '.liqo-marquee-header',
        { opacity: 0, y: 36 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 84%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.liqo-marquee-card',
        { opacity: 0, y: 40, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.75,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        }
      );

      // Continuous automatic right-to-left marquee loop
      if (!reducedMotion && trackRef.current) {
        tweenRef.current = gsap.to(trackRef.current, {
          xPercent: -50,
          duration: 36,
          ease: 'none',
          repeat: -1,
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const togglePause = () => {
    if (!tweenRef.current) return;
    if (tweenRef.current.paused()) {
      tweenRef.current.play();
      setPaused(false);
    } else {
      tweenRef.current.pause();
      setPaused(true);
    }
  };

  const handleMouseEnter = () => {
    tweenRef.current?.pause();
  };

  const handleMouseLeave = () => {
    if (!paused) {
      tweenRef.current?.play();
    }
  };

  const doubled = [...CARDS, ...CARDS];

  return (
    <section ref={sectionRef} className="overflow-hidden py-16">
      <div className="liqo-marquee-header mx-auto mb-8 flex max-w-7xl flex-wrap items-end justify-between gap-4 px-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/55">
            Pre-Trade Intelligence &amp; Post-Trade Proof
          </p>
          <h2 className="mt-1.5 text-3xl font-medium tracking-tight text-[#0D0D0C] sm:text-4xl">
            Stop guessing slippage on Solana DEXs
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-1.5 rounded-full border border-[#0D0D0C]/15 bg-white/80 px-3 py-1.5 text-xs text-[#0D0D0C]/65 sm:inline-flex">
            <MoveHorizontal className="h-3.5 w-3.5" />
            Auto-scrolling · Hover to inspect
          </span>
          <button
            type="button"
            onClick={togglePause}
            aria-label={paused ? 'Resume card stream' : 'Pause card stream'}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#0D0D0C] bg-white px-4 text-xs font-medium text-[#0D0D0C] transition hover:bg-[#0D0D0C] hover:text-[#FBF6EF]"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>
      </div>

      <div
        className="relative w-full overflow-hidden py-3"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <div ref={trackRef} className="flex w-max gap-5 px-6 will-change-transform">
          {doubled.map((card, idx) => (
            <article
              key={`${card.id}-${idx}`}
              style={{ background: card.gradient }}
              className={`liqo-marquee-card group relative flex w-[305px] shrink-0 flex-col justify-between rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1.5 sm:w-[335px] ${
                card.borderVariant === 'black'
                  ? 'border-[1.8px] border-[#0D0D0C] shadow-[0_16px_34px_-18px_rgba(13,13,12,0.24)]'
                  : 'border-[2px] border-white ring-1 ring-[#0D0D0C]/15 shadow-[0_16px_34px_-16px_rgba(13,13,12,0.14)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#0D0D0C]/10 bg-white shadow-sm">
                    {card.icon}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wider ${
                      card.borderVariant === 'black'
                        ? 'bg-[#0D0D0C] text-[#FBF6EF]'
                        : 'border border-[#0D0D0C]/15 bg-white text-[#0D0D0C]'
                    }`}
                  >
                    {card.tag}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-medium tracking-tight text-[#0D0D0C]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#0D0D0C]/65">
                  {card.description}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#0D0D0C]/10 pt-3 text-xs font-medium text-[#0D0D0C]/60">
                <span className="font-mono">{card.metric}</span>
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
