'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, CheckCircle2, Eye, Lock, Radar } from 'lucide-react';

const WORKFLOW_CARDS = [
  {
    step: '01 · PRE-TRADE',
    title: 'Inspect real pool depth before sizing',
    body: 'Most DEX interfaces hide how thin a concentrated liquidity pool actually is. LIQO surfaces ±2% bid/ask depth, LP concentration (HHI), and volatility before you pick your trade size.',
    icon: <Radar className="h-5 w-5" />,
    gradient:
      'radial-gradient(80% 80% at 90% 10%, rgba(246, 222, 104, 0.3), transparent 65%), #FFFFFF',
  },
  {
    step: '02 · QUOTE AUDIT',
    title: 'Benchmark Jupiter against reference prices',
    body: 'Compare executable Jupiter Swap v2 quotes against independent CoinGecko Onchain spot prices. Spot stale feeds, wide spreads, and hidden price impact in basis points.',
    icon: <Eye className="h-5 w-5" />,
    gradient:
      'radial-gradient(80% 80% at 90% 10%, rgba(249, 150, 84, 0.28), transparent 65%), #FFFFFF',
  },
  {
    step: '03 · NON-CUSTODIAL SIGN',
    title: 'Zero auto-trading. Phantom signs on your terms.',
    body: 'LIQO never holds private keys or submits blind swaps. You review exact integer base units, minimum received output, and risk warnings before Phantom prompts for approval.',
    icon: <Lock className="h-5 w-5" />,
    gradient:
      'radial-gradient(80% 80% at 90% 10%, rgba(150, 206, 150, 0.3), transparent 65%), #FFFFFF',
  },
  {
    step: '04 · ON-CHAIN PROOF',
    title: 'Verify actual SPL balance deltas on Solana',
    body: 'After confirmation, LIQO inspects Helius RPC balance changes to prove what actually landed in your token account—generating an auditable execution receipt.',
    icon: <CheckCircle2 className="h-5 w-5" />,
    gradient:
      'radial-gradient(80% 80% at 90% 10%, rgba(222, 150, 200, 0.3), transparent 65%), #FFFFFF',
  },
];

export function TraderWorkflowSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.liqo-workflow-card',
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="mx-auto max-w-7xl px-6 pb-10 pt-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/55">
            Why Solana Traders Switch to LIQO
          </p>
          <h2 className="mt-1.5 text-3xl font-medium tracking-tight text-[#0D0D0C] sm:text-4xl">
            Understand the pool. Guard the swap. Verify the receipt.
          </h2>
        </div>
        <Link
          href="/terminal"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C]/20 bg-white px-4 py-2 text-xs font-medium text-[#0D0D0C] transition hover:border-[#0D0D0C] hover:bg-[#0D0D0C] hover:text-[#FBF6EF]"
        >
          <span>Enter Trading Terminal</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {WORKFLOW_CARDS.map((card) => (
          <div
            key={card.step}
            style={{ background: card.gradient }}
            className="liqo-workflow-card rounded-3xl border border-[#0D0D0C]/15 p-6 shadow-[0_14px_30px_-18px_rgba(13,13,12,0.14)]"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF] px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#0D0D0C]">
                {card.step}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#0D0D0C]/12 bg-white text-[#0D0D0C]">
                {card.icon}
              </span>
            </div>
            <h3 className="mt-4 text-xl font-medium tracking-tight text-[#0D0D0C]">
              {card.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#0D0D0C]/65">
              {card.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
