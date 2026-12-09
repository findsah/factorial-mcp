import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FileAccessKeyStore } from '../src/access-keys.js';
import { parseRoleToolAccess } from '../src/role-access.js';

describe('FileAccessKeyStore', () => {
  let directory: string | undefined;

  afterEach(async () => {
    if (directory) {
      await rm(directory, { recursive: true, force: true });
      directory = undefined;
    }
  });

  it('issues one-time keys, stores only hashes, and revokes keys', async () => {
    directory = await mkdtemp(join(tmpdir(), 'factorial-mcp-keys-'));
    const filePath = join(directory, 'keys.json');
    const store = new FileAccessKeyStore(filePath);

    const issued = await store.create({
      userId: 'user-123',
      role: 'viewer',
      label: 'InnoOps',
    });

    expect(issued.key).toMatch(/^mcp_[A-Za-z0-9_-]+$/);
    expect(await store.authenticate(issued.key)).toMatchObject({
      id: issued.id,
      userId: 'user-123',
      role: 'viewer',
    });
    expect(await store.authenticate(`${issued.key}invalid`)).toBeUndefined();
    expect(await readFile(filePath, 'utf8')).not.toContain(issued.key);
    expect(await store.list()).toEqual([
      {
        id: issued.id,
        userId: 'user-123',
        role: 'viewer',
        label: 'InnoOps',
        createdAt: issued.createdAt,
      },
    ]);

    expect(await store.revoke(issued.id)).toBe(true);
    expect(await store.authenticate(issued.key)).toBeUndefined();
    expect(await store.revoke(issued.id)).toBe(false);
  });

  it('serializes concurrent issuance without losing keys', async () => {
    directory = await mkdtemp(join(tmpdir(), 'factorial-mcp-keys-'));
    const store = new FileAccessKeyStore(join(directory, 'keys.json'));

    const issued = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        store.create({ userId: `user-${index}`, role: 'viewer' })
      )
    );

    expect((await store.list()).map(key => key.id)).toHaveLength(5);
    for (const key of issued) {
      await expect(store.authenticate(key.key)).resolves.toMatchObject({ id: key.id });
    }
  });
});

describe('parseRoleToolAccess', () => {
  it('uses safe defaults and rejects unknown tools', () => {
    expect([...parseRoleToolAccess(undefined).get('viewer')!]).toEqual([
      'factorial_api_catalog',
      'factorial_read_resource',
    ]);
    expect(() =>
      parseRoleToolAccess('{"viewer":["factorial_delete_everything"]}')
    ).toThrow('Invalid MCP_ROLE_TOOL_ACCESS');
  });
});
