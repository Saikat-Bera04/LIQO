import Link from 'next/link';

const ECOSYSTEM_ITEMS = [
  { name: 'DEX & Liquidity Aggregators', category: '80+ verified pools & routers' },
  { name: 'Encrypted Group Channels', category: 'Token-gated & open communities' },
  { name: 'Perps & Lending Protocols', category: 'Pre-trade risk & health checks' },
  { name: 'NFT & Collectibles', category: 'Instant media & floor previews' },
  { name: 'Payments & Subscriptions', category: 'One-tap Solana Pay intents' },
  { name: 'Hardware Key Signers', category: 'Passkey & cold-wallet bridges' },
];

const SDK_SNIPPET = `import { createLiqoClient } from '@liqo/sdk';

const liqo = createLiqoClient({ cluster: 'mainnet-beta' });

const quote = await liqo.depthGuard.quote({
  inputMint: 'SOL',
  outputMint: 'USDC',
  amount: 2.5,
  maxSlippageBps: 35,
});

if (quote.riskLevel === 'LOW') {
  await liqo.executeGuarded(quote);
}`;

export function LiqoEcosystem() {
  return (
    <section id="docs" className="liqo-section" aria-labelledby="ecosystem-heading">
      <div className="liqo-container">
        <div className="liqo-section-header">
          <div>
            <div className="liqo-eyebrow">
              <span className="liqo-eyebrow-dot" aria-hidden="true" />
              <span>Ecosystem & Docs</span>
            </div>
            <h2 id="ecosystem-heading" className="liqo-section-title">
              Nothing great is made alone.
            </h2>
          </div>
          <p className="liqo-section-subtitle">
            Plug into 80+ dApp integrations or build your own Web3 workflow using
            LIQO intents and DepthGuard liquidity scoring.
          </p>
        </div>

        <div className="liqo-eco-grid">
          <div className="liqo-eco-list">
            {ECOSYSTEM_ITEMS.map((item) => (
              <div key={item.name} className="liqo-eco-item">
                <div className="liqo-eco-name">{item.name}</div>
                <div className="liqo-eco-cat">{item.category}</div>
              </div>
            ))}
          </div>

          <div className="liqo-code-card">
            <div className="liqo-code-header">
              <span>guarded-swap.ts</span>
              <span>TypeScript • DepthGuard SDK</span>
            </div>

            <pre className="liqo-code-pre">
              <code>{SDK_SNIPPET}</code>
            </pre>

            <div className="liqo-code-actions">
              <span style={{ fontSize: 13.5, color: 'rgba(251, 246, 239, 0.65)' }}>
                Full API contracts & risk scoring live in the app.
              </span>
              <Link href="/markets" className="liqo-code-link">
                <span>Open Live Markets</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
