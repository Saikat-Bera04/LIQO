interface SecurityCard {
  stat: string;
  title: string;
  description: string;
}

const SECURITY_CARDS: SecurityCard[] = [
  {
    stat: '100%',
    title: 'Self-custodial by default',
    description:
      'Private keys are generated and sealed inside your device enclave. Neither LIQO nor any relay can read messages or move funds.',
  },
  {
    stat: '< 400ms',
    title: 'Simulated before you sign',
    description:
      'Every transaction runs through DepthGuard state simulation and liquidity checks so malicious approvals and sandwich traps are blocked upfront.',
  },
  {
    stat: '3x',
    title: 'Audited Anchor guardrails',
    description:
      'On-chain begin, finalize, and cancel trade instructions enforce strict slippage bounds and atomic settlement on Solana.',
  },
];

export function LiqoSecurity() {
  return (
    <section id="company" className="liqo-section" aria-labelledby="security-heading">
      <div className="liqo-container">
        <div className="liqo-section-header">
          <div>
            <div className="liqo-eyebrow">
              <span className="liqo-eyebrow-dot" aria-hidden="true" />
              <span>Security & Architecture</span>
            </div>
            <h2 id="security-heading" className="liqo-section-title">
              Sovereignty without the friction.
            </h2>
          </div>
          <p className="liqo-section-subtitle">
            Designed from first principles so cryptographic safety, verifiable
            execution, and everyday speed work together effortlessly.
          </p>
        </div>

        <div className="liqo-bento-grid">
          {SECURITY_CARDS.map((card) => (
            <article key={card.title} className="liqo-bento-card">
              <div className="liqo-bento-stat">{card.stat}</div>
              <div>
                <h3 className="liqo-bento-title">{card.title}</h3>
                <p className="liqo-bento-desc">{card.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
