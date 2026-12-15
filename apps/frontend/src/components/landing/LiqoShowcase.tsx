'use client';

import { useState } from 'react';
import Link from 'next/link';

interface ShowcaseMode {
  id: 'message' | 'browse' | 'transact' | 'build';
  title: string;
  kicker: string;
  description: string;
  gradient: string;
  statusLabel: string;
  windowTitle: string;
  rows: { title: string; subtitle: string; value: string }[];
  footnote: string;
  ctaLabel: string;
  ctaHref: string;
}

const MODES: ShowcaseMode[] = [
  {
    id: 'message',
    title: 'Encrypted Chat & Pay',
    kicker: 'E2EE + Solana',
    description:
      'Send encrypted messages and settle SOL or SPL tokens inside the same conversation with zero middlemen.',
    gradient:
      'radial-gradient(75% 75% at 88% 18%, rgba(246, 222, 104, 0.85) 0%, rgba(246, 222, 104, 0) 70%), linear-gradient(180deg, #F8F3E6 0%, #F4EBC6 100%)',
    statusLabel: 'Keys verified',
    windowTitle: 'liqo://thread/alex.sol',
    rows: [
      {
        title: 'Signed group key exchange',
        subtitle: 'Device-bound X25519 session',
        value: 'Verified',
      },
      {
        title: 'Inline transfer settled',
        subtitle: 'Confirmed on Solana mainnet',
        value: '+2.50 SOL',
      },
      {
        title: 'Network fee paid',
        subtitle: 'Priority-buffered execution',
        value: '$0.0002',
      },
    ],
    footnote: 'Messages never touch centralized plaintext storage.',
    ctaLabel: 'Explore Markets',
    ctaHref: '/markets',
  },
  {
    id: 'browse',
    title: 'Guarded Web3 Browser',
    kicker: 'Isolated tabs',
    description:
      'Connect to dApps in sandboxed sessions that simulate every instruction before your key ever signs.',
    gradient:
      'radial-gradient(75% 75% at 88% 18%, rgba(249, 150, 84, 0.82) 0%, rgba(249, 150, 84, 0) 70%), linear-gradient(180deg, #F9EFE6 0%, #F9D7BE 100%)',
    statusLabel: 'Sandbox active',
    windowTitle: 'https://jup.ag • verified',
    rows: [
      {
        title: 'Origin & program check',
        subtitle: 'No spoofed delegate approvals',
        value: 'Passed',
      },
      {
        title: 'Pre-sign state simulation',
        subtitle: 'Exact balance delta previewed',
        value: '0 surprises',
      },
      {
        title: 'Session scope',
        subtitle: 'Auto-revokes when tab closes',
        value: 'Ephemeral',
      },
    ],
    footnote: 'Every signature request is decoded into plain English.',
    ctaLabel: 'View Analytics',
    ctaHref: '/analytics',
  },
  {
    id: 'transact',
    title: 'DepthGuard Execution',
    kicker: 'Risk-scored swaps',
    description:
      'Analyze real-time pool depth and route trades with strict on-chain slippage and price-impact guardrails.',
    gradient:
      'radial-gradient(75% 75% at 88% 18%, rgba(150, 206, 150, 0.85) 0%, rgba(150, 206, 150, 0) 70%), linear-gradient(180deg, #EFF3EA 0%, #DFE9D4 100%)',
    statusLabel: 'Guardrail armed',
    windowTitle: 'DepthGuard • SOL / USDC',
    rows: [
      {
        title: 'Execution risk score',
        subtitle: 'Deepest pools across 4 venues',
        value: '18 / 100 Low',
      },
      {
        title: 'Max slippage boundary',
        subtitle: 'Enforced by Anchor program',
        value: '0.35% cap',
      },
      {
        title: 'Estimated price impact',
        subtitle: 'Simulated against live orderbook',
        value: '0.04%',
      },
    ],
    footnote: 'Trades automatically abort on-chain if depth degrades.',
    ctaLabel: 'Launch Guarded Trade',
    ctaHref: '/execute',
  },
  {
    id: 'build',
    title: 'Open Web3 SDK',
    kicker: '80+ integrations',
    description:
      'Embed LIQO wallet intents, encrypted notifications, and DepthGuard quotes in minutes with strict TypeScript.',
    gradient:
      'radial-gradient(75% 75% at 88% 18%, rgba(222, 150, 200, 0.82) 0%, rgba(222, 150, 200, 0) 70%), linear-gradient(180deg, #F5ECF0 0%, #ECD6E2 100%)',
    statusLabel: 'SDK v1.4',
    windowTitle: '@liqo/sdk • quoteAndExecute',
    rows: [
      {
        title: 'Typed intent builder',
        subtitle: 'Full Zod + TypeScript inference',
        value: 'Zero-config',
      },
      {
        title: 'DepthGuard quote endpoint',
        subtitle: 'Sub-80ms median quote latency',
        value: '74ms p50',
      },
      {
        title: 'Universal deep links',
        subtitle: 'iOS, Android & desktop web',
        value: 'Cross-platform',
      },
    ],
    footnote: 'Built for teams shipping fast on Solana and open protocols.',
    ctaLabel: 'View Trade History',
    ctaHref: '/history',
  },
];

export function LiqoShowcase() {
  const [activeId, setActiveId] = useState<ShowcaseMode['id']>('transact');
  const activeMode = MODES.find((m) => m.id === activeId) ?? MODES[0];

  if (!activeMode) {
    return null;
  }

  return (
    <section className="liqo-section" aria-labelledby="showcase-heading">
      <div className="liqo-container">
        <div className="liqo-section-header">
          <div>
            <div className="liqo-eyebrow">
              <span className="liqo-eyebrow-dot" aria-hidden="true" />
              <span>Experience</span>
            </div>
            <h2 id="showcase-heading" className="liqo-section-title">
              Built for how Web3 actually feels.
            </h2>
          </div>
          <p className="liqo-section-subtitle">
            Switch between messaging, browsing, guarded execution, and developer
            tooling without ever switching apps.
          </p>
        </div>

        <div className="liqo-showcase-grid">
          <div className="liqo-tab-list" role="tablist" aria-label="LIQO capabilities">
            {MODES.map((mode) => {
              const isActive = mode.id === activeMode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`liqo-tab-btn${isActive ? ' is-active' : ''}`}
                  onClick={() => setActiveId(mode.id)}
                >
                  <div className="liqo-tab-head">
                    <span className="liqo-tab-title">{mode.title}</span>
                    <span className="liqo-tab-kicker">{mode.kicker}</span>
                  </div>
                  <p className="liqo-tab-desc">{mode.description}</p>
                </button>
              );
            })}
          </div>

          <div className="liqo-preview-panel" role="tabpanel">
            <div
              className="liqo-preview-bg"
              style={{ background: activeMode.gradient }}
              aria-hidden="true"
            />

            <div className="liqo-preview-surface">
              <div className="liqo-preview-topbar">
                <span>{activeMode.windowTitle}</span>
                <span className="liqo-status-pill">{activeMode.statusLabel}</span>
              </div>

              <div className="liqo-preview-rows">
                {activeMode.rows.map((row) => (
                  <div key={row.title} className="liqo-preview-row">
                    <div>
                      <div className="liqo-preview-row-title">{row.title}</div>
                      <div className="liqo-preview-row-sub">{row.subtitle}</div>
                    </div>
                    <span className="liqo-preview-row-val">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="liqo-preview-footer">
              <p className="liqo-preview-note">{activeMode.footnote}</p>
              <Link href={activeMode.ctaHref} className="liqo-outline-link">
                <span>{activeMode.ctaLabel}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
