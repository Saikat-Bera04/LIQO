interface Pillar {
  index: string;
  id: 'message' | 'browse' | 'transact' | 'build';
  badge: string;
  dotColor: string;
  title: string;
  description: string;
  tags: string[];
}

const PILLARS: Pillar[] = [
  {
    index: '01',
    id: 'message',
    badge: 'Message',
    dotColor: '#E9C22E',
    title: 'Private conversations with native value transfer.',
    description:
      'End-to-end encrypted messaging where every thread can verify identities, share signed intents, and settle peer-to-peer transfers without leaving chat.',
    tags: ['E2EE keys on device', 'Zero metadata leaks', 'Instant chat transfers'],
  },
  {
    index: '02',
    id: 'browse',
    badge: 'Browse',
    dotColor: '#F2772F',
    title: 'A Web3 browser engineered to protect your session.',
    description:
      'Explore decentralized apps with isolated wallet permissions, human-readable transaction previews, and automatic phishing & drain protection.',
    tags: ['Isolated dApp tabs', 'Clear signing', 'Verified origin checks'],
  },
  {
    index: '03',
    id: 'transact',
    badge: 'Transact',
    dotColor: '#3FB874',
    title: 'Guarded liquidity routing at $0.0002 average cost.',
    description:
      'Powered by DepthGuard liquidity intelligence, every swap simulates pool depth, bounds slippage, and executes atomically on Solana in sub-second finality.',
    tags: ['DepthGuard routing', 'Slippage caps', 'Sub-second finality'],
  },
  {
    index: '04',
    id: 'build',
    badge: 'Build web',
    dotColor: '#C564C4',
    title: 'Open primitives for 80+ dApp integrations.',
    description:
      'Ship messaging-native experiences, guarded swap widgets, and deep-linked wallet actions using our typed TypeScript SDK and open RPC endpoints.',
    tags: ['TypeScript SDK', 'Deep-link actions', 'Composable intents'],
  },
];

export function LiqoPillars() {
  return (
    <section id="products" className="liqo-section" aria-labelledby="pillars-heading">
      <div className="liqo-container">
        <div className="liqo-section-header">
          <div>
            <div className="liqo-eyebrow">
              <span className="liqo-eyebrow-dot" aria-hidden="true" />
              <span>Products</span>
            </div>
            <h2 id="pillars-heading" className="liqo-section-title">
              Four surfaces, one sovereign app.
            </h2>
          </div>
          <p className="liqo-section-subtitle">
            LIQO unifies private communication, Web3 discovery, and guarded
            on-chain execution so you never compromise speed for control.
          </p>
        </div>

        <div className="liqo-pillars-grid">
          {PILLARS.map((pillar) => (
            <article
              key={pillar.id}
              className="liqo-pillar-card"
              data-accent={pillar.id}
            >
              <div className="liqo-pillar-top">
                <span className="liqo-pillar-index">{pillar.index}</span>
                <span className="liqo-pillar-badge">
                  <span
                    className="liqo-pillar-dot"
                    style={{ backgroundColor: pillar.dotColor }}
                    aria-hidden="true"
                  />
                  <span>{pillar.badge}</span>
                </span>
              </div>

              <div className="liqo-pillar-body">
                <h3 className="liqo-pillar-title">{pillar.title}</h3>
                <p className="liqo-pillar-desc">{pillar.description}</p>
              </div>

              <div className="liqo-pillar-tags">
                {pillar.tags.map((tag) => (
                  <span key={tag} className="liqo-tag">
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
