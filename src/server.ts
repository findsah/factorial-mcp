import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  FactorialApiClient,
  FactorialApiError,
} from './api-client.js';
import { FACTORIAL_RESOURCE_CATALOG, FACTORIAL_RESOURCE_EXAMPLES } from './resources.js';
import type { FactorialToolName } from './role-access.js';
import type { McpSkill } from './skills.js';

const queryValue = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.union([z.string(), z.number(), z.boolean()])),
]);

function textResult(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] };
}

function errorResult(error: unknown) {
  const message =
    error instanceof FactorialApiError
      ? `${error.message}\nResponse: ${JSON.stringify(error.responseBody)}`
      : error instanceof Error
        ? error.message
        : String(error);
  return {
    isError: true,
    content: [
      {
        type: 'text' as const,
        text: message,
      },
    ],
  };
}

export function createFactorialMcpServer(
  client: FactorialApiClient,
  enableWriteTools = false,
  allowedTools?: ReadonlySet<FactorialToolName>,
  skills: readonly McpSkill[] = []
): McpServer {
  const server = new McpServer({ name: 'factorial-mcp', version: '0.1.0' });
  const isAllowed = (name: FactorialToolName) =>
    allowedTools === undefined || allowedTools.has(name);

  if (isAllowed('factorial_api_catalog')) {
    server.registerTool(
      'factorial_api_catalog',
      {
        description:
          'List broad Factorial API areas and example resource paths. Use the official API reference for exact endpoint parameters and required permissions.',
        inputSchema: {},
      },
      async () =>
        textResult({
          apiVersion: process.env['FACTORIAL_API_VERSION'] ?? '2026-10-01',
          documentation: 'https://apidoc.factorialhr.com/reference',
          areas: FACTORIAL_RESOURCE_CATALOG,
          resourceExamples: FACTORIAL_RESOURCE_EXAMPLES,
        })
    );
  }

  if (isAllowed('factorial_read_resource')) {
    server.registerTool(
      'factorial_read_resource',
      {
        description:
          'Read a Factorial API resource. Supply an exact resource path from the Factorial API docs and optional query parameters.',
        inputSchema: {
          endpoint: z.string().describe('Path beginning with /resources/, e.g. /resources/employees/employees'),
          query: z.record(queryValue).optional().describe('Factorial endpoint query parameters'),
        },
      },
      async ({ endpoint, query }) => {
        try {
          const result = await client.request('GET', endpoint, query);
          return textResult(result);
        } catch (error) {
          return errorResult(error);
        }
      }
    );
  }

  if (enableWriteTools && isAllowed('factorial_write_resource')) {
    server.registerTool(
      'factorial_write_resource',
      {
        description:
          'Create, update, delete, or trigger a documented Factorial resource operation. This tool is available only when FACTORIAL_ENABLE_WRITE_TOOLS=true.',
        inputSchema: {
          method: z.enum(['POST', 'PUT', 'PATCH', 'DELETE']),
          endpoint: z.string().describe('Documented path beginning with /resources/'),
          body: z.record(z.unknown()).optional().describe('JSON request body for this operation'),
        },
      },
      async ({ method, endpoint, body }) => {
        try {
          const result = await client.request(method, endpoint, undefined, body);
          return textResult(result);
        } catch (error) {
          return errorResult(error);
        }
      }
    );
  }

  for (const skill of skills) {
    server.registerPrompt(
      `skill_${skill.id}`,
      {
        title: skill.title,
        description: skill.description,
      },
      async () => ({
        messages: [
          {
            role: 'user',
            content: { type: 'text', text: skill.instructions },
          },
        ],
      })
    );
  }

  return server;
}
