import { randomUUID, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { FileAccessKeyStore } from './access-keys.js';
import { FactorialApiClient } from './api-client.js';
import { createFactorialMcpServer } from './server.js';
import type { RoleToolAccess } from './role-access.js';
import type { McpSkill } from './skills.js';

const createKeySchema = z
  .object({
    userId: z.string().trim().min(1).max(128),
    role: z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/),
    label: z.string().trim().max(128).optional(),
  })
  .strict();

const maxAdminBodySize = 16 * 1024;
const sessionIdleTimeoutMs = 30 * 60 * 1000;
const maxSessions = 1000;

interface ManagedSession {
  keyId: string;
  transport: StreamableHTTPServerTransport;
  server: ReturnType<typeof createFactorialMcpServer>;
  lastUsedAt: number;
}

export interface HostedServerOptions {
  client: FactorialApiClient;
  keyStore: FileAccessKeyStore;
  adminKey: string;
  roleToolAccess: RoleToolAccess;
  roleSkillAccess: ReadonlyMap<string, ReadonlySet<string>>;
  skills: ReadonlyMap<string, McpSkill>;
  enableWriteTools: boolean;
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  });
  res.end(JSON.stringify(body));
}

function sendError(res: ServerResponse, statusCode: number, message: string): void {
  sendJson(res, statusCode, { error: message });
}

function bearerToken(req: IncomingMessage): string | undefined {
  const authorization = req.headers.authorization;
  if (typeof authorization !== 'string') {
    return undefined;
  }
  return /^Bearer ([^\s]+)$/.exec(authorization)?.[1];
}

function matchesSecret(candidate: string | undefined, expected: string): boolean {
  if (candidate === undefined) {
    return false;
  }
  const candidateBytes = Buffer.from(candidate);
  const expectedBytes = Buffer.from(expected);
  return (
    candidateBytes.length === expectedBytes.length &&
    timingSafeEqual(candidateBytes, expectedBytes)
  );
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  if (!req.headers['content-type']?.toLowerCase().startsWith('application/json')) {
    throw new HttpRequestError(415, 'Content-Type must be application/json');
  }

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.from(chunk);
    size += bytes.length;
    if (size > maxAdminBodySize) {
      throw new HttpRequestError(413, 'Request body is too large');
    }
    chunks.push(bytes);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new HttpRequestError(400, 'Request body must be valid JSON');
  }
}

class HttpRequestError extends Error {
  constructor(
    readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

export function createHostedHttpServer(options: HostedServerOptions): Server {
  const sessions = new Map<string, ManagedSession>();

  async function closeSession(id: string, session: ManagedSession): Promise<void> {
    sessions.delete(id);
    await session.transport.close();
    await session.server.close();
  }

  async function handleAdminRequest(
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string
  ): Promise<void> {
    if (!matchesSecret(bearerToken(req), options.adminKey)) {
      sendError(res, 401, 'Unauthorized');
      return;
    }

    if (req.method === 'GET' && pathname === '/admin/keys') {
      sendJson(res, 200, { keys: await options.keyStore.list() });
      return;
    }

    if (req.method === 'POST' && pathname === '/admin/keys') {
      const input = createKeySchema.safeParse(await readJsonBody(req));
      if (!input.success) {
        sendJson(res, 400, { error: 'Invalid key request', details: input.error.flatten() });
        return;
      }
      if (!options.roleToolAccess.has(input.data.role)) {
        sendError(res, 400, 'Unknown role');
        return;
      }

      const accessKey = await options.keyStore.create(input.data);
      sendJson(res, 201, accessKey);
      return;
    }

    const revokeMatch = /^\/admin\/keys\/([0-9a-f-]{36})$/i.exec(pathname);
    if (req.method === 'DELETE' && revokeMatch) {
      const keyId = revokeMatch[1]!.toLowerCase();
      const revoked = await options.keyStore.revoke(keyId);
      if (!revoked) {
        sendError(res, 404, 'Access key not found');
        return;
      }

      for (const [sessionId, session] of sessions) {
        if (session.keyId === keyId) {
          await closeSession(sessionId, session);
        }
      }
      res.writeHead(204, { 'Cache-Control': 'no-store' }).end();
      return;
    }

    sendError(res, 404, 'Not found');
  }

  async function handleMcpRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const key = await options.keyStore.authenticate(bearerToken(req) ?? '');
    if (!key) {
      sendError(res, 401, 'Unauthorized');
      return;
    }

    const allowedTools = options.roleToolAccess.get(key.role);
    if (!allowedTools) {
      sendError(res, 403, 'Access key role is not configured');
      return;
    }

    const now = Date.now();
    for (const [id, session] of sessions) {
      if (now - session.lastUsedAt > sessionIdleTimeoutMs) {
        await closeSession(id, session);
      }
    }

    const requestedSessionId = req.headers['mcp-session-id'];
    if (Array.isArray(requestedSessionId)) {
      sendError(res, 400, 'Invalid MCP session');
      return;
    }

    let session: ManagedSession | undefined;
    let sessionId: string | undefined;
    if (requestedSessionId) {
      sessionId = requestedSessionId;
      session = sessions.get(sessionId);
      if (!session) {
        sendError(res, 404, 'MCP session not found');
        return;
      }
      if (session.keyId !== key.id) {
        sendError(res, 403, 'MCP session belongs to another access key');
        return;
      }
      session.lastUsedAt = now;
    } else {
      if (sessions.size >= maxSessions) {
        sendError(res, 503, 'MCP session capacity reached');
        return;
      }

      const server = createFactorialMcpServer(
        options.client,
        options.enableWriteTools,
        allowedTools,
        [...(options.roleSkillAccess.get(key.role) ?? [])].map(skillId => {
          const skill = options.skills.get(skillId);
          if (!skill) {
            throw new Error(`Role "${key.role}" references missing skill "${skillId}"`);
          }
          return skill;
        })
      );
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: randomUUID,
        enableJsonResponse: true,
      });
      session = { keyId: key.id, server, transport, lastUsedAt: now };
      await server.connect(transport);
    }

    try {
      await session.transport.handleRequest(req, res);
      if (!sessionId && session.transport.sessionId) {
        sessionId = session.transport.sessionId;
        sessions.set(sessionId, session);
      }
      if (req.method === 'DELETE' && sessionId) {
        await closeSession(sessionId, session);
      }
    } finally {
      if (!sessionId) {
        await session.transport.close();
        await session.server.close();
      }
    }
  }

  return createServer((req, res) => {
    void (async () => {
      const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
      if (req.method === 'GET' && url.pathname === '/healthz') {
        sendJson(res, 200, { status: 'ok' });
        return;
      }
      if (url.pathname.startsWith('/admin/')) {
        await handleAdminRequest(req, res, url.pathname);
        return;
      }
      if (url.pathname !== '/mcp') {
        sendError(res, 404, 'Not found');
        return;
      }
      await handleMcpRequest(req, res);
    })().catch(error => {
      console.error('Hosted MCP request failed:', error);
      if (!res.headersSent) {
        if (error instanceof HttpRequestError) {
          sendError(res, error.statusCode, error.message);
        } else {
          sendError(res, 500, 'Internal server error');
        }
      } else {
        res.destroy();
      }
    });
  });
}
