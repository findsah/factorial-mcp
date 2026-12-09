import { resolve } from 'node:path';
import { FileAccessKeyStore } from './access-keys.js';
import { FactorialApiClient } from './api-client.js';
import { createHostedHttpServer } from './hosted-server.js';
import { parseRoleToolAccess } from './role-access.js';
import { parseRoleSkillAccess, parseSkillCatalog } from './skills.js';

const adminKey = process.env['MCP_ADMIN_KEY'];
if (!adminKey || Buffer.byteLength(adminKey) < 32) {
  throw new Error('MCP_ADMIN_KEY must be configured with at least 32 bytes');
}

const port = Number(process.env['PORT'] ?? '3000');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

const roleToolAccess = parseRoleToolAccess(process.env['MCP_ROLE_TOOL_ACCESS']);
const skills = parseSkillCatalog(process.env['MCP_SKILLS']);
const server = createHostedHttpServer({
  client: new FactorialApiClient(),
  keyStore: new FileAccessKeyStore(
    resolve(process.env['MCP_ACCESS_KEY_STORE_PATH'] ?? '.data/mcp-access-keys.json')
  ),
  adminKey,
  roleToolAccess,
  roleSkillAccess: parseRoleSkillAccess(
    process.env['MCP_ROLE_SKILL_ACCESS'],
    roleToolAccess,
    skills
  ),
  skills,
  enableWriteTools: process.env['FACTORIAL_ENABLE_WRITE_TOOLS'] === 'true',
});

server.on('error', error => {
  console.error('Hosted MCP server failed:', error);
  process.exitCode = 1;
});

server.listen(port, process.env['HOST'] ?? '0.0.0.0', () => {
  console.error(`Hosted Factorial MCP server listening on port ${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(error => {
      if (error) {
        console.error('Failed to close hosted MCP server:', error);
        process.exitCode = 1;
      }
    });
  });
}
