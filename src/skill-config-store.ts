import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
import type { RoleToolAccess } from './role-access.js';
import {
  parseRoleSkillAccess,
  parseSkillCatalog,
  type McpSkill,
} from './skills.js';

const skillConfigurationSchema = z
  .object({
    skills: z.array(
      z
        .object({
          id: z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/),
          title: z.string().trim().min(1).max(128),
          description: z.string().trim().min(1).max(500),
          instructions: z.string().trim().min(1).max(100_000),
        })
        .strict()
    ),
    roleSkillAccess: z.record(
      z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/),
      z.array(z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/))
    ),
  })
  .strict();

export class SkillConfigValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SkillConfigValidationError';
  }
}

export class FileSkillConfigStore {
  private skills: ReadonlyMap<string, McpSkill>;
  private roleSkillAccess: ReadonlyMap<string, ReadonlySet<string>>;
  private pendingWrite: Promise<void> = Promise.resolve();

  private constructor(
    private readonly filePath: string,
    private readonly roleToolAccess: RoleToolAccess,
    initialSkills: ReadonlyMap<string, McpSkill>,
    initialRoleSkillAccess: ReadonlyMap<string, ReadonlySet<string>>
  ) {
    this.skills = initialSkills;
    this.roleSkillAccess = initialRoleSkillAccess;
  }

  static async open(
    filePath: string,
    roleToolAccess: RoleToolAccess,
    initialSkills: ReadonlyMap<string, McpSkill>,
    initialRoleSkillAccess: ReadonlyMap<string, ReadonlySet<string>>
  ): Promise<FileSkillConfigStore> {
    const store = new FileSkillConfigStore(
      filePath,
      roleToolAccess,
      initialSkills,
      initialRoleSkillAccess
    );
    await store.load();
    return store;
  }

  getSkills(): ReadonlyMap<string, McpSkill> {
    return this.skills;
  }

  getRoleSkillAccess(): ReadonlyMap<string, ReadonlySet<string>> {
    return this.roleSkillAccess;
  }

  getConfiguration(): {
    skills: McpSkill[];
    roleSkillAccess: Record<string, string[]>;
  } {
    return {
      skills: [...this.skills.values()],
      roleSkillAccess: Object.fromEntries(
        [...this.roleSkillAccess].map(([role, skillIds]) => [role, [...skillIds]])
      ),
    };
  }

  async replace(value: unknown): Promise<void> {
    const parsed = skillConfigurationSchema.safeParse(value);
    if (!parsed.success) {
      throw new SkillConfigValidationError(parsed.error.message);
    }

    let skills: ReadonlyMap<string, McpSkill>;
    let roleSkillAccess: ReadonlyMap<string, ReadonlySet<string>>;
    try {
      skills = parseSkillCatalog(JSON.stringify(parsed.data.skills));
      roleSkillAccess = parseRoleSkillAccess(
        JSON.stringify(parsed.data.roleSkillAccess),
        this.roleToolAccess,
        skills
      );
    } catch (error) {
      throw new SkillConfigValidationError(
        error instanceof Error ? error.message : String(error)
      );
    }

    await this.withWriteLock(async () => {
      await this.write({
        skills: [...skills.values()],
        roleSkillAccess: Object.fromEntries(
          [...roleSkillAccess].map(([role, skillIds]) => [role, [...skillIds]])
        ),
      });
      this.skills = skills;
      this.roleSkillAccess = roleSkillAccess;
    });
  }

  private async load(): Promise<void> {
    let contents: string;
    try {
      contents = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }

    let value: unknown;
    try {
      value = JSON.parse(contents) as unknown;
    } catch (error) {
      throw new Error(`Skill configuration file is invalid JSON: ${this.filePath}`, {
        cause: error,
      });
    }
    const parsed = skillConfigurationSchema.safeParse(value);
    if (!parsed.success) {
      throw new Error(
        `Invalid skill configuration in ${this.filePath}: ${parsed.error.message}`
      );
    }
    const skills = parseSkillCatalog(JSON.stringify(parsed.data.skills));
    const roleSkillAccess = parseRoleSkillAccess(
      JSON.stringify(parsed.data.roleSkillAccess),
      this.roleToolAccess,
      skills
    );
    this.skills = skills;
    this.roleSkillAccess = roleSkillAccess;
  }

  private async write(value: unknown): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, JSON.stringify(value, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
      await rename(temporaryPath, this.filePath);
    } catch (error) {
      await rm(temporaryPath, { force: true });
      throw error;
    }
  }

  private async withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.pendingWrite.then(operation);
    this.pendingWrite = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }
}
