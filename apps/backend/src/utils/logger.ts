import type { FastifyServerOptions } from 'fastify';
import { env } from '../config/env.js';

/** Paths redacted from every log line. Secrets are only ever sent as headers or in the RPC URL. */
const REDACT = [
  'req.headers.authorization',
  'req.headers["x-api-key"]',
  'req.headers["x-cg-pro-api-key"]',
  'req.headers["x-cg-demo-api-key"]',
  'body.signedTransaction',
];

export function loggerOptions(): FastifyServerOptions['logger'] {
  if (env.NODE_ENV === 'test') return false;
  return { level: env.LOG_LEVEL, redact: { paths: REDACT, censor: '[redacted]' } };
}

/** Removes query strings (where RPC providers put API keys) from a URL before it reaches logs or errors. */
export function safeUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return '[invalid-url]';
  }
}
