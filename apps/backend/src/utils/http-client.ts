import type { ZodType, ZodTypeDef } from 'zod';
import { env } from '../config/env.js';
import { AppError } from './errors.js';
import { safeUrl } from './logger.js';
import { sleep } from './time.js';

export interface RequestJsonOptions<T> {
  serviceName: string;
  url: string;
  schema: ZodType<T, ZodTypeDef, unknown>;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
  /**
   * Retry on 429 / 5xx / timeout / network errors. Only for idempotent reads —
   * never for anything that submits a transaction.
   */
  retry?: boolean;
  maxRetries?: number;
}

const MAX_BACKOFF_MS = 4_000;

class RetryableError extends Error {
  constructor(
    public readonly appError: AppError,
    public readonly retryAfterMs?: number
  ) {
    super(appError.message);
  }
}

/** Fetches JSON with a timeout, controlled retries and Zod validation. Never returns unvalidated data. */
export async function requestJson<T>(opts: RequestJsonOptions<T>): Promise<T> {
  const maxRetries = opts.retry ? (opts.maxRetries ?? env.UPSTREAM_MAX_RETRIES) : 0;

  for (let attempt = 0; ; attempt++) {
    try {
      return await attemptOnce(opts);
    } catch (err) {
      if (!(err instanceof RetryableError)) throw err;
      if (attempt >= maxRetries) throw err.appError;
      const backoff = err.retryAfterMs ?? 250 * 2 ** attempt;
      await sleep(Math.min(backoff, MAX_BACKOFF_MS));
    }
  }
}

async function attemptOnce<T>(opts: RequestJsonOptions<T>): Promise<T> {
  const { serviceName, url, schema, method = 'GET', headers, body } = opts;
  const timeoutMs = opts.timeoutMs ?? env.REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new RetryableError(
        new AppError(504, `${serviceName} timed out after ${timeoutMs}ms`, 'UPSTREAM_TIMEOUT')
      );
    }
    throw new RetryableError(
      new AppError(502, `${serviceName} network error`, 'UPSTREAM_NETWORK_ERROR', {
        endpoint: safeUrl(url),
      })
    );
  }

  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    raw = undefined;
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429) {
    const retryAfter = Number(response.headers.get('retry-after'));
    throw new RetryableError(
      new AppError(429, `${serviceName} rate limit exceeded`, 'UPSTREAM_RATE_LIMIT'),
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : undefined
    );
  }

  if (!response.ok) {
    const error = new AppError(
      response.status >= 500 ? 502 : 422,
      `${serviceName} returned HTTP ${response.status}`,
      'UPSTREAM_HTTP_ERROR',
      { endpoint: safeUrl(url), upstreamStatus: response.status, upstreamError: upstreamMessage(raw) }
    );
    if (response.status >= 500) throw new RetryableError(error);
    throw error;
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(502, `${serviceName} returned an unexpected response shape`, 'UPSTREAM_MALFORMED_RESPONSE', {
      endpoint: safeUrl(url),
      issues: parsed.error.issues.slice(0, 5).map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  return parsed.data;
}

/** Pulls a short human-readable error out of an upstream error body (Jupiter, CoinGecko, JSON-RPC). */
function upstreamMessage(raw: unknown): string | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.error === 'string') return r.error.slice(0, 300);
  const status = r.status as Record<string, unknown> | undefined;
  if (status && typeof status.error_message === 'string') return status.error_message.slice(0, 300);
  return undefined;
}
