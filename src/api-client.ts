export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type QueryValue = string | number | boolean | Array<string | number | boolean>;
export type Query = Record<string, QueryValue>;

export interface FactorialClientOptions {
  apiKey?: string;
  token?: string;
  baseUrl?: string;
  apiVersion?: string;
  fetchImpl?: typeof fetch;
}

export class FactorialApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly method: ApiMethod,
    public readonly endpoint: string,
    public readonly responseBody: unknown
  ) {
    super(`Factorial API returned HTTP ${status} for ${method} ${endpoint}`);
    this.name = 'FactorialApiError';
  }
}

export function validateResourcePath(endpoint: string): string {
  const segments = endpoint.split('/');
  if (
    !endpoint.startsWith('/resources/') ||
    endpoint.includes('?') ||
    endpoint.includes('#') ||
    segments.some(segment => segment === '.' || segment === '..') ||
    !/^\/resources\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(endpoint)
  ) {
    throw new Error('Endpoint must be a Factorial resource path such as /resources/employees/employees');
  }
  return endpoint;
}

export class FactorialApiClient {
  private readonly baseUrl: string;
  private readonly apiVersion: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: FactorialClientOptions = {}) {
    const apiKey = options.apiKey ?? process.env['FACTORIAL_API_KEY'];
    const token = options.token ?? process.env['FACTORIAL_TOKEN'];
    if (!apiKey && !token) {
      throw new Error('Set FACTORIAL_API_KEY or FACTORIAL_TOKEN before starting factorial-mcp');
    }

    this.baseUrl = (options.baseUrl ?? process.env['FACTORIAL_BASE_URL'] ?? 'https://api.factorialhr.com')
      .replace(/\/+$/, '');
    this.apiVersion = options.apiVersion ?? process.env['FACTORIAL_API_VERSION'] ?? '2026-10-01';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.apiVersion)) {
      throw new Error('FACTORIAL_API_VERSION must use YYYY-MM-DD format');
    }
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.authHeaders = apiKey
      ? { 'x-api-key': apiKey }
      : { Authorization: `Bearer ${token}` };
  }

  private readonly authHeaders: Record<string, string>;

  async request(
    method: ApiMethod,
    endpoint: string,
    query?: Query,
    body?: Record<string, unknown>
  ): Promise<unknown> {
    const resourcePath = validateResourcePath(endpoint);
    const url = new URL(`${this.baseUrl}/api/${this.apiVersion}${resourcePath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        for (const entry of Array.isArray(value) ? value : [value]) {
          url.searchParams.append(key, String(entry));
        }
      }
    }

    const response = await this.fetchImpl(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...this.authHeaders,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

    const contentType = response.headers.get('content-type') ?? '';
    const responseBody =
      response.status === 204
        ? null
        : contentType.includes('application/json')
          ? await response.json()
          : await response.text();

    if (!response.ok) {
      throw new FactorialApiError(response.status, method, url.pathname, responseBody);
    }
    return responseBody;
  }
}
