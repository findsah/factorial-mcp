import { z } from 'zod';
import type { RoleToolAccess } from './role-access.js';

export interface McpSkill {
  id: string;
  title: string;
  description: string;
  instructions: string;
}

const skillSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/),
    title: z.string().trim().min(1).max(128),
    description: z.string().trim().min(1).max(500),
    instructions: z.string().trim().min(1).max(100_000),
  })
  .strict();

const roleSkillAccessSchema = z.record(
  z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/),
  z.array(z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/))
);

function parseJson(value: string, settingName: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch (error) {
    throw new Error(`${settingName} must be valid JSON`, { cause: error });
  }
}

export function parseSkillCatalog(value: string | undefined): ReadonlyMap<string, McpSkill> {
  if (value === undefined) {
    return new Map();
  }

  const parsed = z.array(skillSchema).safeParse(parseJson(value, 'MCP_SKILLS'));
  if (!parsed.success) {
    throw new Error(`Invalid MCP_SKILLS: ${parsed.error.message}`);
  }

  const skills = new Map<string, McpSkill>();
  for (const skill of parsed.data) {
    if (skills.has(skill.id)) {
      throw new Error(`Invalid MCP_SKILLS: duplicate skill id "${skill.id}"`);
    }
    skills.set(skill.id, skill);
  }
  return skills;
}

export function parseRoleSkillAccess(
  value: string | undefined,
  roleToolAccess: RoleToolAccess,
  skills: ReadonlyMap<string, McpSkill>
): ReadonlyMap<string, ReadonlySet<string>> {
  if (value === undefined) {
    return new Map();
  }

  const parsed = roleSkillAccessSchema.safeParse(parseJson(value, 'MCP_ROLE_SKILL_ACCESS'));
  if (!parsed.success) {
    throw new Error(`Invalid MCP_ROLE_SKILL_ACCESS: ${parsed.error.message}`);
  }

  for (const [role, skillIds] of Object.entries(parsed.data)) {
    if (!roleToolAccess.has(role)) {
      throw new Error(`Invalid MCP_ROLE_SKILL_ACCESS: unknown role "${role}"`);
    }
    for (const skillId of skillIds) {
      if (!skills.has(skillId)) {
        throw new Error(`Invalid MCP_ROLE_SKILL_ACCESS: unknown skill "${skillId}"`);
      }
    }
  }

  return new Map(
    Object.entries(parsed.data).map(([role, skillIds]) => [role, new Set(skillIds)])
  );
}
