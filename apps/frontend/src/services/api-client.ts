import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/lib/constants';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const body = isJson ? ((await response.json()) as Record<string, unknown>) : null;

    if (!response.ok) {
      const errorObj = body?.error as
        | { code?: string; message?: string }
        | undefined;
      const code =
        errorObj?.code ??
        (response.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR');
      const message =
        errorObj?.message ??
        `Backend returned HTTP ${response.status} on ${path}`;
      throw new ApiClientError(response.status, code, message);
    }

    return body as T;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError(
        504,
        'TIMEOUT',
        `Request timed out after ${REQUEST_TIMEOUT_MS}ms`
      );
    }
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      err instanceof Error
        ? `Network error: ${err.message}`
        : 'Unable to reach DepthGuard backend'
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
