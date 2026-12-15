'use client';

import { useState } from 'react';

export function WalletButton() {
  const [connected, setConnected] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setConnected((prev) => !prev)}
      className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-sm font-medium text-sky-300 transition hover:bg-sky-500/20"
    >
      {connected ? 'Connected: 7xK9...4mPq' : 'Connect Wallet'}
    </button>
  );
}
