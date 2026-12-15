'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Cluster } from '@/lib/networks';

interface NetworkState {
  cluster: Cluster;
  setCluster: (cluster: Cluster) => void;
}

/** Selected Solana cluster, remembered in localStorage. Rehydrated on mount (see WalletProvider) to avoid SSR mismatch. */
export const useNetworkStore = create<NetworkState>()(
  persist((set) => ({ cluster: 'mainnet', setCluster: (cluster) => set({ cluster }) }), {
    name: 'depthguard.cluster.v1',
    skipHydration: true,
  })
);
