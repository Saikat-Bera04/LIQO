'use client';

import type { CSSProperties } from 'react';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { BentoTechGrid } from './BentoTechGrid';
import { LiqoLogoMark } from './ChainLogos';
import { MovableCardStrip } from './MovableCardStrip';
import { TraderWorkflowSection } from './TraderWorkflowSection';
import './liqo-landing.css';

interface WordConfig {
  id: 'analyze' | 'compare' | 'execute' | 'verify';
  label: string;
  tint: string;
  iconUrl: string;
}

const WORDS: WordConfig[] = [
  {
    id: 'analyze',
    label: 'Analyze',
    tint: '#E9C22E',
    iconUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/83de7c35-dd91-4e56-bfb8-0ffafc83d0e0.webp',
  },
  {
    id: 'compare',
    label: 'Compare',
    tint: '#F2772F',
    iconUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/4d952211-0474-48cc-af48-58f68b3b7525.webp',
  },
  {
    id: 'execute',
    label: 'Execute',
    tint: '#3FB874',
    iconUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/e2e91fca-5b3f-4e0e-a437-8a581592e407.webp',
  },
  {
    id: 'verify',
    label: 'Verify',
    tint: '#C564C4',
    iconUrl:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/6b32bb47-4ad6-4938-a637-c997b373c68b.webp',
  },
];

const NAV_LINKS = [
  { label: 'Overview', href: '/terminal' },
  { label: 'Markets', href: '/markets' },
  { label: 'Analytics', href: '/analytics' },
  { label: 'History', href: '/history' },
] as const;

const STATS = [
  { value: '100%', label: 'Pre-trade risk transparency' },
  { value: '< 30s', label: 'Quote freshness window' },
  { value: '0', label: 'Custodied user keys' },
] as const;

const SLOT_MS = 1750;
const ENTER_MS = 500;
const ICON_DELAY_MS = 60;
const LEAVE_MS = 420;
const CROSSFADE_MS = 770;
const CYCLE_MS = SLOT_MS * WORDS.length;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

declare global {
  interface Window {
    __liqoClock?: Animation;
  }
}

export function LiqoLanding() {
  const slotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const iconWrapRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const gradLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const primaryActionRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clock = document.documentElement.animate(
      [{ opacity: 1 }, { opacity: 1 }],
      { duration: 3_600_000, iterations: Infinity }
    );
    window.__liqoClock = clock;

    let rafId = 0;

    const renderStillCompare = () => {
      slotRefs.current.forEach((slot, i) => {
        if (!slot) return;
        const active = i === 1;
        slot.style.opacity = active ? '1' : '0';
        slot.style.transform = 'translateY(0em) scale(1)';
        slot.style.filter = 'blur(0px)';
        const wrap = iconWrapRefs.current[i];
        if (wrap) {
          wrap.style.transform = 'translateY(0em) scale(1) rotate(0deg)';
        }
      });

      gradLayerRefs.current.forEach((layer, i) => {
        if (!layer) return;
        layer.style.opacity = i === 1 ? '1' : '0';
        layer.style.transform = 'scale(1.08)';
      });

      primaryActionRef.current?.classList.remove('is-active');
    };

    const renderAt = (tMs: number) => {
      if (reducedMotion.matches) {
        renderStillCompare();
        return;
      }

      const cycleTime = ((tMs % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;
      const activeIdx = Math.floor(cycleTime / SLOT_MS);
      const localT = cycleTime - activeIdx * SLOT_MS;

      slotRefs.current.forEach((slot, i) => {
        if (!slot) return;
        if (i !== activeIdx) {
          slot.style.opacity = '0';
          return;
        }

        let opacity = 1;
        let yEm = 0;
        let blurPx = 0;
        let scale = 1;

        if (localT < ENTER_MS) {
          const p = easeOutCubic(clamp01(localT / ENTER_MS));
          opacity = p;
          yEm = 0.32 * (1 - p);
          blurPx = 10 * (1 - p);
          scale = 0.96 + 0.04 * p;
        } else if (localT > SLOT_MS - LEAVE_MS) {
          const p = easeInCubic(
            clamp01((localT - (SLOT_MS - LEAVE_MS)) / LEAVE_MS)
          );
          opacity = 1 - p;
          yEm = -0.16 * p;
          blurPx = 8 * p;
        }

        slot.style.opacity = opacity.toFixed(4);
        slot.style.transform = `translateY(${yEm.toFixed(4)}em) scale(${scale.toFixed(4)})`;
        slot.style.filter = `blur(${blurPx.toFixed(2)}px)`;

        const wrap = iconWrapRefs.current[i];
        if (wrap) {
          const iconEnterP = easeOutCubic(
            clamp01((localT - ICON_DELAY_MS) / (ENTER_MS - ICON_DELAY_MS))
          );
          const iconScale = 0.7 + 0.3 * iconEnterP;
          const untwistDeg = -14 * (1 - iconEnterP);
          const bobPhase = (tMs / 1000) * 1.9 + i * 1.3;
          const bobY = Math.sin(bobPhase) * 0.028;
          const bobRot = Math.cos(bobPhase * 0.85) * 3;

          wrap.style.transform = `translateY(${bobY.toFixed(4)}em) scale(${iconScale.toFixed(4)}) rotate(${(untwistDeg + bobRot).toFixed(2)}deg)`;
        }
      });

      const halfFade = CROSSFADE_MS / 2;
      const weights = [0, 0, 0, 0];

      if (localT < halfFade && tMs >= halfFade) {
        const prevIdx = (activeIdx + 3) % 4;
        const p = clamp01((localT + halfFade) / CROSSFADE_MS);
        weights[prevIdx] = 1 - p;
        weights[activeIdx] = p;
      } else if (localT > SLOT_MS - halfFade) {
        const nextIdx = (activeIdx + 1) % 4;
        const p = clamp01((localT - (SLOT_MS - halfFade)) / CROSSFADE_MS);
        weights[activeIdx] = 1 - p;
        weights[nextIdx] = p;
      } else {
        weights[activeIdx] = 1;
      }

      const driftSec = tMs / 1000;
      gradLayerRefs.current.forEach((layer, i) => {
        if (!layer) return;
        layer.style.opacity = (weights[i] ?? 0).toFixed(4);
        const dx = Math.sin(driftSec * 0.35 + i * 1.1) * 2.2;
        const dy = Math.cos(driftSec * 0.28 + i * 1.5) * 1.6;
        layer.style.transform = `translate(${dx.toFixed(2)}%, ${dy.toFixed(2)}%) scale(1.08)`;
      });

      const isVerifyHold =
        activeIdx === 3 &&
        localT >= ENTER_MS * 0.7 &&
        localT <= SLOT_MS - LEAVE_MS * 0.7;
      primaryActionRef.current?.classList.toggle('is-active', isVerifyHold);
    };

    const tick = () => {
      const current =
        typeof clock.currentTime === 'number' ? clock.currentTime : 0;
      renderAt(current);
      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clock.pause();
      } else {
        clock.play();
      }
    };

    const onMotionChange = () => {
      const current =
        typeof clock.currentTime === 'number' ? clock.currentTime : 0;
      renderAt(current);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotion.addEventListener('change', onMotionChange);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotion.removeEventListener('change', onMotionChange);
      clock.cancel();
      delete window.__liqoClock;
    };
  }, []);

  return (
    <div className="liqo-landing">
      {/* Fold 1: 100vh Pastel Hero + Curved-Notch Cream Stats Strip */}
      <div className="liqo-fold">
        <section className="liqo-hero-panel" aria-label="LIQO Hero">
          <div className="liqo-gradient-stack" aria-hidden="true">
            {WORDS.map((word, idx) => (
              <div
                key={word.id}
                ref={(el) => {
                  gradLayerRefs.current[idx] = el;
                }}
                className="liqo-grad-layer"
                data-word={word.id}
              />
            ))}
          </div>
          <div className="liqo-grain-overlay" aria-hidden="true" />

          <header className="liqo-nav">
            <Link href="/" className="liqo-brand" aria-label="LIQO home">
              <LiqoLogoMark className="h-7 w-7" />
              <span>liqo</span>
            </Link>

            <div className="liqo-nav-right">
              <ul className="liqo-nav-links">
                {NAV_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="liqo-nav-link">
                      <span>{item.label}</span>
                      <svg
                        className="liqo-nav-chevron"
                        viewBox="0 0 12 12"
                        aria-hidden="true"
                      >
                        <path d="M2.5 4.5L6 8l3.5-3.5" />
                      </svg>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/execute" className="liqo-join-btn">
                Launch Terminal
              </Link>
            </div>
          </header>

          <div className="liqo-hero-inner">
            <h1 className="liqo-headline">
              <span className="liqo-headline-line-1" aria-live="polite">
                {WORDS.map((word, idx) => (
                  <span
                    key={word.id}
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    className="liqo-word-slot"
                    data-index={idx}
                  >
                    <span
                      ref={(el) => {
                        iconWrapRefs.current[idx] = el;
                      }}
                      className="liqo-icon-wrap"
                      style={
                        {
                          '--tint': word.tint,
                          '--mask': `url('${word.iconUrl}')`,
                        } as CSSProperties
                      }
                    >
                      <img
                        className="liqo-icon-img"
                        src={word.iconUrl}
                        alt=""
                        width={320}
                        height={320}
                      />
                      <span className="liqo-icon-tint" aria-hidden="true" />
                    </span>
                    <span>{word.label}</span>
                  </span>
                ))}
              </span>
              <span className="liqo-headline-line-2">in your terms</span>
            </h1>

            <div className="liqo-action-row">
              <div className="liqo-store-buttons">
                <Link
                  href="/execute"
                  className="liqo-store-btn"
                  ref={primaryActionRef}
                >
                  <svg
                    className="liqo-store-glyph"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                  <span>Open Execute</span>
                </Link>
                <Link href="/markets" className="liqo-store-btn">
                  <svg
                    className="liqo-store-glyph"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <polygon points="7,4.5 19.5,12 7,19.5" />
                  </svg>
                  <span>Explore Markets</span>
                </Link>
              </div>
              <p className="liqo-hero-caption">
                LIQO is a liquidity-aware execution intelligence and
                <br />
                protection platform built for Solana traders.
              </p>
            </div>
          </div>
        </section>

        <section className="liqo-stats-strip" aria-label="LIQO execution principles">
          <svg
            className="liqo-notch-svg"
            viewBox="0 0 1440 62"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 62 H1062 C1092 62 1098 54 1116 34 C1138 9 1146 1 1178 1 H1440 V62 Z"
              fill="#FBF6EF"
            />
          </svg>

          <div className="liqo-scroll-hint">↓ Scroll to learn more</div>

          <div className="liqo-strip-inner">
            <p className="liqo-strip-lead">
              Trade with clarity
              <br />
              before you sign
            </p>

            <div className="liqo-stats-group">
              {STATS.map((stat) => (
                <div key={stat.label} className="liqo-stat-item">
                  <span className="liqo-stat-value">{stat.value}</span>
                  <span className="liqo-stat-label">{stat.label}</span>
                </div>
              ))}
            </div>

            <svg
              className="liqo-sprout-svg"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path d="M12 40 H36" />
              <path d="M24 40 V19" />
              <path d="M24 26 C18 26 14 22 14 16 C20 16 24 20 24 26 Z" />
              <path d="M24 22 C30 22 34 18 34 12 C28 12 24 16 24 22 Z" />
            </svg>
          </div>
        </section>
      </div>

      {/* Fold 2: Movable White & Black Bordered Scrolling Cards */}
      <MovableCardStrip />

      {/* Fold 3: Interactive Tech Bento Grid & Solana / Web3 Ecosystem */}
      <BentoTechGrid />

      {/* Fold 4: Trader Workflow & On-Chain Protection Breakdown */}
      <TraderWorkflowSection />

      {/* Footer */}
      <footer className="border-t border-[#0D0D0C]/10 bg-[#FBF6EF] px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <LiqoLogoMark className="h-6 w-6" />
            <span className="text-base font-semibold tracking-tight text-[#0D0D0C]">
              liqo
            </span>
            <span className="text-xs text-[#0D0D0C]/50">
              · Solana Liquidity &amp; Execution Intelligence
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#0D0D0C]/70">
            <Link href="/terminal" className="hover:text-[#0D0D0C]">
              Overview
            </Link>
            <Link href="/markets" className="hover:text-[#0D0D0C]">
              Markets
            </Link>
            <Link href="/analytics" className="hover:text-[#0D0D0C]">
              Analytics
            </Link>
            <Link href="/execute" className="hover:text-[#0D0D0C]">
              Execute
            </Link>
            <Link href="/history" className="hover:text-[#0D0D0C]">
              History
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
