import { describe, expect, it, vi } from 'vitest';
import { FactorialApiClient, FactorialApiError, validateResourcePath } from '../src/api-client.js';

describe('FactorialApiClient', () => {
  it('sends authenticated versioned requests and preserves query values', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ data: [{ id: 12 }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    const client = new FactorialApiClient({
      apiKey: 'synthetic-test-key',
      baseUrl: 'https://factorial.test',
      apiVersion: '2026-10-01',
      fetchImpl,
    });

    const result = await client.request('GET', '/resources/employees/employees', {
      only_active: true,
      ids: [12, 14],
    });

    expect(result).toEqual({ data: [{ id: 12 }] });
    const [requestUrl, requestInit] = fetchImpl.mock.calls[0]!;
    expect(String(requestUrl)).toBe(
      'https://factorial.test/api/2026-10-01/resources/employees/employees?only_active=true&ids=12&ids=14'
    );
    expect(new Headers(requestInit?.headers).get('x-api-key')).toBe('synthetic-test-key');
  });

  it('supports OAuth bearer tokens and write request bodies', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ id: 12 }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      })
    );
    const client = new FactorialApiClient({ token: 'synthetic-oauth-token', fetchImpl });

    await client.request('POST', '/resources/employees/employees', undefined, {
      first_name: 'Synthetic',
    });

    const [, requestInit] = fetchImpl.mock.calls[0]!;
    expect(new Headers(requestInit?.headers).get('authorization')).toBe(
      'Bearer synthetic-oauth-token'
    );
    expect(requestInit?.body).toBe(JSON.stringify({ first_name: 'Synthetic' }));
  });

  it('surfaces API failures with the response status and body', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Not authorized' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      })
    );
    const client = new FactorialApiClient({ apiKey: 'synthetic-test-key', fetchImpl });

    await expect(client.request('GET', '/resources/employees/employees')).rejects.toMatchObject({
      name: 'FactorialApiError',
      status: 403,
      responseBody: { message: 'Not authorized' },
    } satisfies Partial<FactorialApiError>);
  });

  it('rejects paths outside the Factorial resource API', () => {
    expect(() => validateResourcePath('https://example.com/steal')).toThrow(
      'Endpoint must be a Factorial resource path'
    );
    expect(() => validateResourcePath('/resources/../credentials')).toThrow(
      'Endpoint must be a Factorial resource path'
    );
  });
});
