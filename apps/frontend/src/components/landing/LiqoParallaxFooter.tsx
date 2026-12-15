'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'motion/react';
import { Facebook, Instagram, Linkedin, Twitter } from 'lucide-react';
import { LiqoLogoMark } from './ChainLogos';

const FOOTER_COLUMNS = [
  {
    heading: 'Platform',
    links: [
      { label: 'Overview', href: '/terminal', external: false },
      { label: 'Markets', href: '/markets', external: false },
      { label: 'Analytics', href: '/analytics', external: false },
      { label: 'Execute', href: '/execute', external: false },
      { label: 'History', href: '/history', external: false },
    ],
  },
  {
    heading: 'Documentation',
    links: [
      { label: 'How LIQO Works', href: '/docs', external: false },
      { label: 'Risk Engine', href: '/docs#risk-engine', external: false },
      { label: 'API Reference', href: '/docs#api-reference', external: false },
      { label: 'Anchor Guard', href: '/docs#anchor-guard', external: false },
    ],
  },
  {
    heading: 'Tech Docs',
    links: [
      { label: 'Solana Docs', href: 'https://solana.com/docs', external: true },
      { label: 'Jupiter API', href: 'https://dev.jup.ag/docs', external: true },
      { label: 'Helius RPC', href: 'https://docs.helius.dev', external: true },
      { label: 'Anchor', href: 'https://www.anchor-lang.com/docs', external: true },
      { label: 'CoinGecko', href: 'https://docs.coingecko.com', external: true },
    ],
  },
] as const;

const SOCIAL_LINKS = [
  { name: 'Facebook', href: 'https://facebook.com', icon: Facebook },
  { name: 'Twitter', href: 'https://x.com', icon: Twitter },
  { name: 'Instagram', href: 'https://instagram.com', icon: Instagram },
  { name: 'LinkedIn', href: 'https://linkedin.com', icon: Linkedin },
] as const;

export function LiqoParallaxFooter() {
  const parallaxRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: parallaxRef,
    offset: ['start end', 'end start'],
  });

  const truckY = useTransform(scrollYProgress, [0, 1], [-50, 150]);

  return (
    <footer className="w-full bg-[#FBF6EF] pt-4">
      {/* Main Parallax Container */}
      <section
        ref={parallaxRef}
        aria-label="LIQO Footer"
        className="relative h-screen overflow-hidden rounded-t-3xl bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260430_115327_3f256636-9e63-4885-8d0b-09317dc2b0a5.png&w=1280&q=85')",
        }}
      >
        {/* Top-Aligned Floating Footer Card */}
        <div className="absolute top-0 z-30 w-full px-4 pt-12 md:pt-20 lg:pt-12">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="mx-auto max-w-7xl overflow-hidden rounded-2xl bg-white/95 shadow-xl backdrop-blur-sm md:rounded-3xl"
          >
            {/* Footer Content (Top Half) */}
            <div className="flex flex-col justify-between gap-10 p-8 md:flex-row md:items-start md:p-12">
              {/* Logo Area */}
              <div className="space-y-3">
                <Link href="/" className="inline-flex items-center gap-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0D0D0C] p-1.5 shadow-inner md:h-12 md:w-12">
                    <LiqoLogoMark className="h-full w-full" />
                  </div>
                  <span className="text-2xl font-bold tracking-tighter text-gray-900 md:text-3xl">
                    LIQO
                  </span>
                </Link>
                <p className="max-w-xs text-xs leading-relaxed text-gray-500">
                  Liquidity-aware execution intelligence and non-custodial swap protection for Solana traders.
                </p>
                <div>
                  <Link
                    href="/docs"
                    className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700 transition hover:border-orange-500 hover:text-orange-600"
                  >
                    Read Full Documentation →
                  </Link>
                </div>
              </div>

              {/* Links Area */}
              <div className="flex flex-wrap gap-10 sm:gap-14">
                {FOOTER_COLUMNS.map((col) => (
                  <div key={col.heading} className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-900">
                      {col.heading}
                    </h3>
                    <ul className="space-y-2">
                      {col.links.map((item) => (
                        <li key={item.label}>
                          {item.external ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm font-medium text-gray-500 transition-colors hover:text-orange-600"
                            >
                              {item.label}
                            </a>
                          ) : (
                            <Link
                              href={item.href}
                              className="text-sm font-medium text-gray-500 transition-colors hover:text-orange-600"
                            >
                              {item.label}
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Content (Bottom Bar) */}
            <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-100 bg-white px-8 py-5 sm:flex-row md:px-12">
              <p className="text-sm font-medium text-gray-500">
                © 2026 LIQO. All Rights Reserved
              </p>

              <div className="flex items-center gap-3">
                {SOCIAL_LINKS.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.name}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-100 text-gray-600 transition-all duration-300 hover:border-orange-500 hover:bg-orange-500 hover:text-white"
                    >
                      <Icon className="h-5 w-5" />
                    </a>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Background Truck Parallax Layer */}
        <motion.div
          style={{ y: truckY }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-full"
        >
          <img
            src="https://roof-wish-40038865.figma.site/_components/v2/f31fd17907ce60745d45e83a61d44fd3810d5f25/truck_1.8c4bff83.png"
            alt=""
            className="h-full w-full origin-bottom scale-[1.5] object-contain object-bottom sm:scale-110 md:scale-[2.0] lg:scale-105"
          />
        </motion.div>
      </section>
    </footer>
  );
}
