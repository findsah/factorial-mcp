import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';

const accessKeySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().min(1).max(128),
  role: z.string().min(1).max(64),
  label: z.string().max(128).optional(),
  keyHash: z.string().regex(/^[a-f0-9]{64}$/),
  createdAt: z.string().datetime(),
  revokedAt: z.string().datetime().optional(),
});

type AccessKeyRecord = z.infer<typeof accessKeySchema>;
export type AccessKeyInfo = Omit<AccessKeyRecord, 'keyHash'>;

export interface CreatedAccessKey extends AccessKeyInfo {
  key: string;
}

export interface NewAccessKey {
  userId: string;
  role: string;
  label?: string;
}

function hashKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

function equalHash(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left, 'hex');
  const rightBytes = Buffer.from(right, 'hex');
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export class FileAccessKeyStore {
  private pendingWrite: Promise<void> = Promise.resolve();

  constructor(private readonly filePath: string) {}

  async create(input: NewAccessKey): Promise<CreatedAccessKey> {
    return this.withWriteLock(async () => {
      const key = `mcp_${randomBytes(32).toString('base64url')}`;
      const record: AccessKeyRecord = {
        id: randomUUID(),
        userId: input.userId,
        role: input.role,
        ...(input.label === undefined ? {} : { label: input.label }),
        keyHash: hashKey(key),
        createdAt: new Date().toISOString(),
      };
      const records = await this.readRecords();
      await this.writeRecords([...records, record]);
      return { ...this.toInfo(record), key };
    });
  }

  async authenticate(key: string): Promise<AccessKeyInfo | undefined> {
    const keyHash = hashKey(key);
    const records = await this.readRecords();
    const record = records.find(
      candidate => candidate.revokedAt === undefined && equalHash(candidate.keyHash, keyHash)
    );
    return record ? this.toInfo(record) : undefined;
  }

  async list(): Promise<AccessKeyInfo[]> {
    const records = await this.readRecords();
    return records.map(record => this.toInfo(record));
  }

  async revoke(id: string): Promise<boolean> {
    return this.withWriteLock(async () => {
      const records = await this.readRecords();
      const record = records.find(candidate => candidate.id === id);
      if (!record || record.revokedAt !== undefined) {
        return false;
      }

      record.revokedAt = new Date().toISOString();
      await this.writeRecords(records);
      return true;
    });
  }

  private async withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.pendingWrite.then(operation);
    this.pendingWrite = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }

  private async readRecords(): Promise<AccessKeyRecord[]> {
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
        return [];
      }
      throw error;
    }

    return z.array(accessKeySchema).parse(JSON.parse(contents));
  }

  private async writeRecords(records: AccessKeyRecord[]): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, JSON.stringify(records, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
      await rename(temporaryPath, this.filePath);
    } catch (error) {
      await rm(temporaryPath, { force: true });
      throw error;
    }
  }

  private toInfo(record: AccessKeyRecord): AccessKeyInfo {
    const { keyHash: _keyHash, ...info } = record;
    return info;
  }
}
