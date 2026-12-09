import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileAccessKeyStore } from '../src/access-keys.js';
import { FactorialApiClient } from '../src/api-client.js';
import { createHostedHttpServer } from '../src/hosted-server.js';
import { parseRoleToolAccess } from '../src/role-access.js';
import { parseRoleSkillAccess, parseSkillCatalog } from '../src/skills.js';
import { FileSkillConfigStore } from '../src/skill-config-store.js';

describe('hosted MCP access', () => {
  let server: Server | undefined;
  let directory: string | undefined;

  afterEach(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve, reject) => {
        server!.close(error => (error ? reject(error) : resolve()));
      });
      server = undefined;
    }
    if (directory) {
      await rm(directory, { recursive: true, force: true });
      directory = undefined;
    }
  });

  it('issues app keys and exposes only the assigned role tools', async () => {
    directory = await mkdtemp(join(tmpdir(), 'factorial-mcp-hosted-'));
    const store = new FileAccessKeyStore(join(directory, 'keys.json'));
    const roleToolAccess = parseRoleToolAccess(
      JSON.stringify({
        viewer: ['factorial_api_catalog', 'factorial_read_resource'],
        operator: [
          'factorial_api_catalog',
          'factorial_read_resource',
          'factorial_write_resource',
        ],
      })
    );
    const skills = parseSkillCatalog(
      JSON.stringify([
        {
          id: 'leave_guide',
          title: 'Leave guide',
          description: 'Explain the leave request process.',
          instructions: 'Describe the leave request process.',
        },
        {
          id: 'payroll_guide',
          title: 'Payroll guide',
          description: 'Explain payroll administration.',
          instructions: 'Describe payroll administration.',
        },
      ])
    );
    const roleSkillAccess = parseRoleSkillAccess(
      JSON.stringify({
        viewer: ['leave_guide'],
        operator: ['leave_guide', 'payroll_guide'],
      }),
      roleToolAccess,
      skills
    );
    const skillConfig = await FileSkillConfigStore.open(
      join(directory, 'skills.json'),
      roleToolAccess,
      skills,
      roleSkillAccess
    );
    server = createHostedHttpServer({
      client: new FactorialApiClient({
        apiKey: 'synthetic-production-key',
        fetchImpl: vi.fn<typeof fetch>(),
      }),
      keyStore: store,
      adminKey: 'synthetic-admin-key-with-at-least-32-bytes',
      roleToolAccess,
      skillConfig,
      enableWriteTools: true,
    });
    await new Promise<void>((resolve, reject) => {
      server!.once('error', reject);
      server!.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Expected the hosted test server to have a TCP address');
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const uiResponse = await fetch(`${baseUrl}/admin`);
    expect(uiResponse.status).toBe(200);
    expect(uiResponse.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(await uiResponse.text()).toContain('InnoOps MCP Control');
    const scriptResponse = await fetch(`${baseUrl}/admin/app.js`);
    expect(scriptResponse.status).toBe(200);
    expect(await scriptResponse.text()).toContain("request('/admin/keys')");

    const unauthorized = await fetch(`${baseUrl}/admin/keys`, { method: 'GET' });
    expect(unauthorized.status).toBe(401);
    const unauthorizedConfig = await fetch(`${baseUrl}/admin/config`);
    expect(unauthorizedConfig.status).toBe(401);
    const configResponse = await fetch(`${baseUrl}/admin/config`, {
      headers: {
        Authorization: 'Bearer synthetic-admin-key-with-at-least-32-bytes',
      },
    });
    const config = (await configResponse.json()) as {
      roles: Array<{ role: string; skills: Array<{ id: string }> }>;
      skills: Array<{ id: string }>;
      roleSkillAccess: Record<string, string[]>;
    };
    expect(config.roles.find(role => role.role === 'viewer')?.skills).toEqual([
      { id: 'leave_guide', title: 'Leave guide', description: 'Explain the leave request process.' },
    ]);
    const updatedSkillConfig = await fetch(`${baseUrl}/admin/skills`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer synthetic-admin-key-with-at-least-32-bytes',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        skills: [
          ...config.skills,
          {
            id: 'onboarding_guide',
            title: 'Onboarding guide',
            description: 'Guide new employees.',
            instructions: 'Give clear onboarding steps.',
          },
        ],
        roleSkillAccess: {
          ...config.roleSkillAccess,
          viewer: [...config.roleSkillAccess.viewer!, 'onboarding_guide'],
        },
      }),
    });
    expect(updatedSkillConfig.status).toBe(200);
    const reopenedSkillConfig = await FileSkillConfigStore.open(
      join(directory, 'skills.json'),
      roleToolAccess,
      new Map(),
      new Map()
    );
    expect(reopenedSkillConfig.getSkills().has('onboarding_guide')).toBe(true);
    expect([...reopenedSkillConfig.getRoleSkillAccess().get('viewer')!]).toContain(
      'onboarding_guide'
    );
    const invalidSkillConfig = await fetch(`${baseUrl}/admin/skills`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer synthetic-admin-key-with-at-least-32-bytes',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        skills: config.skills,
        roleSkillAccess: { unknown_role: ['leave_guide'] },
      }),
    });
    expect(invalidSkillConfig.status).toBe(400);

    const unknownRole = await fetch(`${baseUrl}/admin/keys`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer synthetic-admin-key-with-at-least-32-bytes',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: 'user-123', role: 'unknown' }),
    });
    expect(unknownRole.status).toBe(400);

    const issuedResponse = await fetch(`${baseUrl}/admin/keys`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer synthetic-admin-key-with-at-least-32-bytes',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: 'user-123', role: 'viewer' }),
    });
    expect(issuedResponse.status).toBe(201);
    const issued = (await issuedResponse.json()) as { id: string; key: string };

    const client = new Client({ name: 'hosted-test-client', version: '1.0.0' });
    const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
      requestInit: { headers: { Authorization: `Bearer ${issued.key}` } },
    });
    await client.connect(transport);
    const tools = await client.listTools();
    expect(tools.tools.map(tool => tool.name)).toEqual([
      'factorial_api_catalog',
      'factorial_read_resource',
    ]);
    const viewerPrompts = await client.listPrompts();
    expect(viewerPrompts.prompts.map(prompt => prompt.name)).toEqual([
      'skill_leave_guide',
      'skill_onboarding_guide',
    ]);

    const operatorResponse = await fetch(`${baseUrl}/admin/keys`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer synthetic-admin-key-with-at-least-32-bytes',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: 'user-456', role: 'operator' }),
    });
    const operatorKey = (await operatorResponse.json()) as { key: string };
    if (!transport.sessionId) {
      throw new Error('Expected the hosted MCP server to create a session');
    }
    const crossUserSession = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${operatorKey.key}`,
        'MCP-Session-Id': transport.sessionId,
        Accept: 'application/json, text/event-stream',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
    });
    expect(crossUserSession.status).toBe(403);
    await client.close();

    const operatorClient = new Client({ name: 'operator-test-client', version: '1.0.0' });
    const operatorTransport = new StreamableHTTPClientTransport(
      new URL(`${baseUrl}/mcp`),
      { requestInit: { headers: { Authorization: `Bearer ${operatorKey.key}` } } }
    );
    await operatorClient.connect(operatorTransport);
    const operatorTools = await operatorClient.listTools();
    expect(operatorTools.tools.map(tool => tool.name)).toContain('factorial_write_resource');
    const operatorPrompts = await operatorClient.listPrompts();
    expect(operatorPrompts.prompts.map(prompt => prompt.name)).toEqual([
      'skill_leave_guide',
      'skill_payroll_guide',
    ]);
    await operatorClient.close();

    const revokedResponse = await fetch(`${baseUrl}/admin/keys/${issued.id}`, {
      method: 'DELETE',
      headers: {
        Authorization: 'Bearer synthetic-admin-key-with-at-least-32-bytes',
      },
    });
    expect(revokedResponse.status).toBe(204);
    expect(await store.authenticate(issued.key)).toBeUndefined();

    const deniedAfterRevocation = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${issued.key}`,
        Accept: 'application/json, text/event-stream',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'revoked-client', version: '1.0.0' },
        },
      }),
    });
    expect(deniedAfterRevocation.status).toBe(401);
  });
});
