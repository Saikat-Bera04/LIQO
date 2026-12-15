import Link from 'next/link';

const FOOTER_LINKS = [
  { label: 'Products', href: '#products' },
  { label: 'Security', href: '#company' },
  { label: 'Docs', href: '#docs' },
  { label: 'Markets', href: '/markets' },
  { label: 'Guarded Trade', href: '/execute' },
  { label: 'Analytics', href: '/analytics' },
] as const;

export function LiqoCtaFooter() {
  return (
    <>
      <section id="join" className="liqo-cta-section" aria-labelledby="cta-heading">
        <div className="liqo-container">
          <div className="liqo-cta-box">
            <div>
              <h2 id="cta-heading" className="liqo-cta-title">
                Your keys. Your terms.
              </h2>
              <p className="liqo-cta-desc">
                Join 11.5M+ accounts messaging privately, browsing Web3 safely,
                and transacting with DepthGuard protection.
              </p>
            </div>

            <div className="liqo-cta-actions">
              <Link href="/execute" className="liqo-solid-btn">
                Launch Web App
              </Link>
              <Link href="/markets" className="liqo-ghost-btn">
                Explore Markets
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="liqo-footer">
        <div className="liqo-container">
          <div className="liqo-footer-inner">
            <Link href="/" className="liqo-footer-brand" aria-label="LIQO home">
              <span className="liqo-footer-dot" aria-hidden="true" />
              <span>liqo</span>
            </Link>

            <nav className="liqo-footer-links" aria-label="Footer navigation">
              {FOOTER_LINKS.map((link) => (
                <Link key={link.label} href={link.href} className="liqo-footer-link">
                  {link.label}
                </Link>
              ))}
            </nav>

            <p className="liqo-footer-copy">
              © {new Date().getFullYear()} LIQO • Powered by DepthGuard
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
