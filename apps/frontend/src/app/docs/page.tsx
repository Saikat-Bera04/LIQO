import Link from 'next/link';
import { ArrowUpRight, BookOpen, Code2, Cpu, ShieldCheck } from 'lucide-react';
import {
  AnchorLogo,
  CoinGeckoLogo,
  FastifyLogo,
  HeliusLogo,
  JupiterLogo,
  NextJsLogo,
  PhantomLogo,
  RaydiumLogo,
  RustLogo,
  SolanaLogo,
  TailwindLogo,
  TypeScriptLogo,
  ZodLogo,
} from '@/components/landing/ChainLogos';

const RISK_FACTORS = [
  {
    name: 'Liquidity Pressure',
    weight: '35%',
    formula: 'tradeSizeUsd / min(bidDepth2PctUsd, askDepth2PctUsd)',
    description:
      'Measures how much of the active ±2% orderbook or CLMM tick depth your order consumes.',
  },
  {
    name: 'Estimated Price Impact',
    weight: '25%',
    formula: 'tradeSizeUsd / (poolReserveUsd + tradeSizeUsd) * 10_000 bps',
    description:
      'Estimates constant-product execution slippage in basis points before routing.',
  },
  {
    name: 'Historical Volatility',
    weight: '15%',
    formula: 'stdev(ln(P_t / P_{t-1})) normalized to 5% period benchmark',
    description:
      'Captures realized log-return variance across recent OHLCV intervals.',
  },
  {
    name: 'LP Concentration (HHI)',
    weight: '15%',
    formula: 'topLpSharePct ∈ [0, 100]',
    description:
      'Flags pools dominated by a single liquidity provider that could pull liquidity mid-slot.',
  },
  {
    name: 'Quote-to-Reference Deviation',
    weight: '10%',
    formula: '|spotPriceUsd - referencePriceUsd| / referencePriceUsd * 10_000 bps',
    description:
      'Compares executable DEX quote prices against independent CoinGecko Onchain reference prices.',
  },
] as const;

const API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/health',
    summary: 'Service readiness, configured RPC/API status, and Anchor program ID.',
  },
  {
    method: 'GET',
    path: '/api/markets/tokens',
    summary: 'Canonical Solana token registry with exact mainnet mint addresses and decimals.',
  },
  {
    method: 'GET',
    path: '/api/markets',
    summary: 'Market overview with explicit data provenance (live, cached, or unavailable).',
  },
  {
    method: 'GET',
    path: '/api/pools?pair=SOL/USDC',
    summary: 'Pool-level TVL, ±2% bid/ask depth, and LP concentration metrics.',
  },
  {
    method: 'POST',
    path: '/api/risk/evaluate',
    summary: 'Computes deterministic 0–100 composite execution risk and warnings.',
  },
  {
    method: 'POST',
    path: '/api/quotes',
    summary: 'Requests an executable Jupiter quote using integer base-unit strings.',
  },
  {
    method: 'GET',
    path: '/api/trades',
    summary: 'Lists verified swap records and on-chain execution receipts.',
  },
] as const;

const TECH_DOCS = [
  {
    name: 'Solana Docs',
    href: 'https://solana.com/docs',
    desc: 'Accounts, SPL tokens, and transaction lifecycle',
    icon: <SolanaLogo className="h-6 w-6" />,
  },
  {
    name: 'Jupiter Swap API',
    href: 'https://dev.jup.ag/docs',
    desc: 'Quote routing and swap transaction composition',
    icon: <JupiterLogo className="h-6 w-6" />,
  },
  {
    name: 'Helius RPC',
    href: 'https://docs.helius.dev',
    desc: 'Enhanced Solana RPC and transaction verification',
    icon: <HeliusLogo className="h-6 w-6" />,
  },
  {
    name: 'Anchor Framework',
    href: 'https://www.anchor-lang.com/docs',
    desc: 'Rust Solana programs, PDAs, and IDL generation',
    icon: <AnchorLogo className="h-6 w-6" />,
  },
  {
    name: 'CoinGecko Onchain',
    href: 'https://docs.coingecko.com',
    desc: 'DEX pool discovery, OHLCV, and reference pricing',
    icon: <CoinGeckoLogo className="h-6 w-6" />,
  },
  {
    name: 'Phantom Wallet',
    href: 'https://docs.phantom.com',
    desc: 'Non-custodial browser provider and transaction signing',
    icon: <PhantomLogo className="h-6 w-6" />,
  },
  {
    name: 'Raydium',
    href: 'https://docs.raydium.io',
    desc: 'CLMM and AMM liquidity pool architecture',
    icon: <RaydiumLogo className="h-6 w-6" />,
  },
  {
    name: 'Next.js',
    href: 'https://nextjs.org/docs',
    desc: 'App Router, React Server/Client boundaries',
    icon: <NextJsLogo className="h-6 w-6" />,
  },
  {
    name: 'TypeScript',
    href: 'https://www.typescriptlang.org/docs',
    desc: 'Strict shared contracts across monorepo packages',
    icon: <TypeScriptLogo className="h-6 w-6" />,
  },
  {
    name: 'Tailwind CSS',
    href: 'https://tailwindcss.com/docs',
    desc: 'Utility-first styling and responsive terminal layout',
    icon: <TailwindLogo className="h-6 w-6" />,
  },
  {
    name: 'Fastify',
    href: 'https://fastify.dev/docs/latest/',
    desc: 'High-throughput Node.js API server',
    icon: <FastifyLogo className="h-6 w-6" />,
  },
  {
    name: 'Zod',
    href: 'https://zod.dev',
    desc: 'Runtime schema validation for all API payloads',
    icon: <ZodLogo className="h-6 w-6" />,
  },
  {
    name: 'Rust',
    href: 'https://doc.rust-lang.org/book/',
    desc: 'Memory-safe smart contract execution on Solana',
    icon: <RustLogo className="h-6 w-6" />,
  },
] as const;

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-12">
      {/* Header */}
      <div className="liqo-box p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#0D0D0C]">
              <BookOpen className="h-3.5 w-3.5" />
              LIQO Documentation
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0D0D0C] sm:text-3xl">
              How LIQO Works
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#0D0D0C]/65">
              LIQO (DepthGuard) is a liquidity-aware execution intelligence and non-custodial swap protection platform for Solana traders. Every metric is backed by live or explicitly labeled data—never fabricated.
            </p>
          </div>
          <Link
            href="/execute"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C] bg-[#0D0D0C] px-4 py-2 text-xs font-medium text-[#FBF6EF] transition hover:bg-transparent hover:text-[#0D0D0C]"
          >
            <span>Open Execution Terminal</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Section 1: End-to-End Architecture */}
      <section id="architecture" className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D0D0C]/60">
          <Cpu className="h-4 w-4" />
          <h2>1. System Architecture</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="liqo-box p-5">
            <p className="font-mono text-xs font-semibold text-[#0D0D0C]/50">
              apps/frontend
            </p>
            <h3 className="mt-1.5 text-base font-semibold text-[#0D0D0C]">
              Next.js Trading Terminal
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#0D0D0C]/65">
              Handles token selection, Recharts depth/risk visualization, Zustand state isolation, and non-custodial Phantom wallet transaction signing. Never holds secrets or duplicates backend math.
            </p>
          </div>
          <div className="liqo-box liqo-box-sage p-5">
            <p className="font-mono text-xs font-semibold text-[#0D0D0C]/50">
              apps/backend
            </p>
            <h3 className="mt-1.5 text-base font-semibold text-[#0D0D0C]">
              Fastify Intelligence Engine
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#0D0D0C]/65">
              Aggregates CoinGecko Onchain pool data and Jupiter Swap quotes, validates every external response with Zod, computes deterministic 0–100 risk scores, and verifies on-chain deltas via Helius RPC.
            </p>
          </div>
          <div className="liqo-box liqo-box-rose p-5">
            <p className="font-mono text-xs font-semibold text-[#0D0D0C]/50">
              programs/depthguard
            </p>
            <h3 className="mt-1.5 text-base font-semibold text-[#0D0D0C]">
              Anchor Execution Guard
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#0D0D0C]/65">
              Solana Rust/Anchor program implementing PDA trade-guard accounts (`begin_trade`, `finalize_trade`, `cancel_trade`) to enforce minimum received SPL output atomically.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Quantitative Risk Engine */}
      <section id="risk-engine" className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D0D0C]/60">
          <ShieldCheck className="h-4 w-4" />
          <h2>2. Quantitative Risk Engine</h2>
        </div>
        <div className="liqo-box overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#0D0D0C]/10 text-[11px] uppercase tracking-wider text-[#0D0D0C]/55">
              <tr>
                <th className="px-4 py-3">Factor</th>
                <th className="px-4 py-3">Weight</th>
                <th className="px-4 py-3">Formula</th>
                <th className="px-4 py-3">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0D0D0C]/10">
              {RISK_FACTORS.map((f) => (
                <tr key={f.name} className="hover:bg-white/60">
                  <td className="px-4 py-3 font-semibold text-[#0D0D0C]">
                    {f.name}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0D0D0C]">
                    {f.weight}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#0D0D0C]/75">
                    {f.formula}
                  </td>
                  <td className="px-4 py-3 text-[#0D0D0C]/65">{f.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Fastify API Reference */}
      <section id="api-reference" className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D0D0C]/60">
          <Code2 className="h-4 w-4" />
          <h2>3. Fastify Backend API Reference</h2>
        </div>
        <div className="liqo-box divide-y divide-[#0D0D0C]/10">
          {API_ENDPOINTS.map((ep) => (
            <div
              key={ep.path}
              className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[#0D0D0C] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#FBF6EF]">
                  {ep.method}
                </span>
                <code className="font-mono text-xs font-medium text-[#0D0D0C]">
                  {ep.path}
                </code>
              </div>
              <p className="text-xs text-[#0D0D0C]/65">{ep.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Anchor Guard & Security Rules */}
      <section id="anchor-guard" className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0D0D0C]/60">
          4. Non-Custodial Security &amp; Anchor Guardrails
        </h2>
        <div className="liqo-box liqo-box-rose p-5 text-xs leading-relaxed text-[#0D0D0C]/75">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-[#0D0D0C]">Integer Base-Unit Arithmetic:</strong> All on-chain token amounts (`inAmount`, `outAmount`, `otherAmountThreshold`) are handled as exact base-unit integer strings, never JavaScript floating-point numbers.
            </li>
            <li>
              <strong className="text-[#0D0D0C]">Explicit Phantom Authorization:</strong> LIQO never stores private keys, never requests seed phrases, and never executes automatic trades.
            </li>
            <li>
              <strong className="text-[#0D0D0C]">Truthful Data Provenance:</strong> Every market and risk response carries `live`, `cached`, `simulated`, or `unavailable` status with exact timestamps.
            </li>
          </ul>
        </div>
      </section>

      {/* Section 5: Official Technology Documentation Links */}
      <section id="tech-docs" className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0D0D0C]/60">
          5. Official Protocol &amp; Technology Documentation
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TECH_DOCS.map((doc) => (
            <a
              key={doc.name}
              href={doc.href}
              target="_blank"
              rel="noreferrer"
              className="liqo-box group flex items-start gap-3 p-4 transition hover:-translate-y-0.5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0D0D0C]/10 bg-white">
                {doc.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-semibold text-[#0D0D0C]">
                    {doc.name}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#0D0D0C]/45 transition group-hover:text-[#0D0D0C]" />
                </div>
                <p className="mt-1 text-xs text-[#0D0D0C]/60">{doc.desc}</p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
