import { z } from 'zod';

export const FACTORIAL_TOOL_NAMES = [
  'factorial_api_catalog',
  'factorial_read_resource',
  'factorial_write_resource',
] as const;

export type FactorialToolName = (typeof FACTORIAL_TOOL_NAMES)[number];
export type RoleToolAccess = ReadonlyMap<string, ReadonlySet<FactorialToolName>>;

const defaultRoleToolAccess = {
  viewer: ['factorial_api_catalog', 'factorial_read_resource'],
  operator: [
    'factorial_api_catalog',
    'factorial_read_resource',
    'factorial_write_resource',
  ],
} satisfies Record<string, FactorialToolName[]>;

const roleAccessSchema = z.record(
  z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/),
  z.array(z.enum(FACTORIAL_TOOL_NAMES)).min(1)
);

export function parseRoleToolAccess(value: string | undefined): RoleToolAccess {
  let configuration: unknown = defaultRoleToolAccess;
  if (value !== undefined) {
    try {
      configuration = JSON.parse(value);
    } catch (error) {
      throw new Error('MCP_ROLE_TOOL_ACCESS must be valid JSON', { cause: error });
    }
  }

  const parsed = roleAccessSchema.safeParse(configuration);
  if (!parsed.success) {
    throw new Error(`Invalid MCP_ROLE_TOOL_ACCESS: ${parsed.error.message}`);
  }
  return new Map(
    Object.entries(parsed.data).map(([role, tools]) => [role, new Set(tools)])
  );
}
