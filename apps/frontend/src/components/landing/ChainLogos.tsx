import React from 'react';

export function LiqoLogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#0D0D0C" />
      <circle cx="13.5" cy="18" r="5" fill="#FBF6EF" />
      <path
        d="M21 11.5C24.5 11.5 27 14.4 27 18C27 21.6 24.5 24.5 21 24.5"
        stroke="#F6DE68"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="22.5" cy="18" r="2" fill="#3FB874" />
    </svg>
  );
}

/* ── Real Tech Stack Logos ── */

export function NextJsLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#0D0D0C" />
      <path
        d="M11.5 21.5V10.5L22.5 24.8"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M20.5 10.5V17.5" stroke="url(#next-fade)" strokeWidth="2.1" strokeLinecap="round" />
      <defs>
        <linearGradient id="next-fade" x1="20.5" y1="10.5" x2="20.5" y2="17.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TypeScriptLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="5" fill="#3178C6" />
      <path
        d="M8.5 16.5H15.5M12 16.5V25M18.2 24.1C18.9 24.6 19.9 24.9 21 24.9C22.7 24.9 23.7 24.1 23.7 22.8C23.7 21.6 22.9 21 21.2 20.4C19.6 19.8 18.6 19.1 18.6 17.7C18.6 16.3 19.8 15.3 21.6 15.3C22.6 15.3 23.4 15.6 24 16"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TailwindLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 8.5C12.5 8.5 10.3 10.2 9.4 13.7C10.7 12 12.2 11.4 14 11.8C15 12.1 15.7 12.8 16.5 13.6C17.8 14.9 19.3 16.4 22.6 16.4C26.1 16.4 28.3 14.7 29.2 11.2C27.9 12.9 26.4 13.5 24.6 13.1C23.6 12.8 22.9 12.1 22.1 11.3C20.8 10 19.3 8.5 16 8.5ZM9.4 16.4C5.9 16.4 3.7 18.1 2.8 21.6C4.1 19.9 5.6 19.3 7.4 19.7C8.4 20 9.1 20.7 9.9 21.5C11.2 22.8 12.7 24.3 16 24.3C19.5 24.3 21.7 22.6 22.6 19.1C21.3 20.8 19.8 21.4 18 21C17 20.7 16.3 20 15.5 19.2C14.2 17.9 12.7 16.4 9.4 16.4Z"
        fill="#38BDF8"
      />
    </svg>
  );
}

export function FastifyLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#0D0D0C" />
      <path
        d="M10 11H22L19.5 14.5H13.5L12.5 17H18.5L16.5 20.5H11.5L10 23.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RustLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="11" stroke="#0D0D0C" strokeWidth="2.4" strokeDasharray="3 2" />
      <circle cx="16" cy="16" r="7.5" stroke="#0D0D0C" strokeWidth="1.8" />
      <path d="M12.5 20V12H17C18.7 12 19.7 12.9 19.7 14.3C19.7 15.6 18.8 16.4 17.3 16.6L20 20M12.5 16.5H17" stroke="#0D0D0C" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZodLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="#3E67B1" />
      <path d="M10.5 11.5H21.5L10.5 20.5H21.5" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Real Web3 & Solana Ecosystem Logos ── */

export function SolanaLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M6.5 21.2L9.2 18.5H25.5L22.8 21.2H6.5Z" fill="url(#sol-a)" />
      <path d="M6.5 10.8L9.2 8.1H25.5L22.8 10.8H6.5Z" fill="url(#sol-b)" />
      <path d="M25.5 16L22.8 13.3H6.5L9.2 16H25.5Z" fill="url(#sol-c)" />
      <defs>
        <linearGradient id="sol-a" x1="6.5" y1="21.2" x2="25.5" y2="18.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00FFA3" />
          <stop offset="1" stopColor="#DC1FFF" />
        </linearGradient>
        <linearGradient id="sol-b" x1="6.5" y1="10.8" x2="25.5" y2="8.1" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00FFA3" />
          <stop offset="1" stopColor="#DC1FFF" />
        </linearGradient>
        <linearGradient id="sol-c" x1="6.5" y1="16" x2="25.5" y2="13.3" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00FFA3" />
          <stop offset="1" stopColor="#DC1FFF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function JupiterLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="#0D0D0C" />
      <path d="M7 13.5C12.5 10.5 19.5 10.5 25 13.5" stroke="#C7F284" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8.5 17.5C13 15.2 19 15.2 23.5 17.5" stroke="#3FB874" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M10.5 21.2C14 19.6 18 19.6 21.5 21.2" stroke="#F6DE68" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function PhantomLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#AB9FF2" />
      <path
        d="M9 17.5C9 12.2 12.8 8.5 17.8 8.5C21.8 8.5 24 11.1 24 14.5C24 18.8 20.1 22.8 15.2 22.8C13.5 22.8 12.1 22.2 11 21.2C10 22.1 9 20.5 9 17.5Z"
        fill="#FFFFFF"
      />
      <circle cx="15.2" cy="14.5" r="1.3" fill="#0D0D0C" />
      <circle cx="19.3" cy="14.5" r="1.3" fill="#0D0D0C" />
    </svg>
  );
}

export function RaydiumLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <polygon points="16,3.5 27,9.8 27,22.2 16,28.5 5,22.2 5,9.8" stroke="#4D6CFA" strokeWidth="2.2" fill="#4D6CFA" fillOpacity="0.12" />
      <path d="M12.5 20.5V11.5H17C18.6 11.5 19.6 12.4 19.6 13.8C19.6 15.2 18.6 16.1 17 16.1H12.5M16.5 16.1L19.8 20.5" stroke="#0D0D0C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function OrcaLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="#FFD15C" fillOpacity="0.3" stroke="#0D0D0C" strokeWidth="1.8" />
      <path d="M8 18C10 13 15 11 20 13C22.5 14 24 16.5 24 19C20 17.5 15 18 11 20.5C9.5 21.4 8 20 8 18Z" fill="#0D0D0C" />
      <circle cx="18.5" cy="15" r="1.1" fill="#FFFFFF" />
    </svg>
  );
}

export function HeliusLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="11" stroke="#E84E24" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="5" fill="#E84E24" />
    </svg>
  );
}

export function CoinGeckoLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="#8DC63F" />
      <circle cx="18.5" cy="13" r="2.8" fill="#FFFFFF" />
      <circle cx="19" cy="13" r="1.3" fill="#0D0D0C" />
      <path d="M9.5 19.5C12.5 22 18.5 22 22 18.5" stroke="#0D0D0C" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function AnchorLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="8" r="2.5" stroke="#0D0D0C" strokeWidth="2" />
      <path d="M16 10.5V25M10 15H22M8 20C8 24 11.5 26 16 26C20.5 26 24 24 24 20" stroke="#0D0D0C" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function EthereumLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M16 4L8.5 16.2L16 20.6L23.5 16.2L16 4Z" fill="#0D0D0C" fillOpacity="0.88" />
      <path d="M16 22.1L8.5 17.7L16 28L23.5 17.7L16 22.1Z" fill="#0D0D0C" fillOpacity="0.52" />
    </svg>
  );
}
