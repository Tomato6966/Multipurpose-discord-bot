import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(directory, 'temporary-roles.json');
let queue = Promise.resolve();

async function readStore() {
  try {
    const parsed = JSON.parse(await readFile(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
async function mutate(callback) {
  const operation = queue.then(async () => {
    await mkdir(directory, { recursive: true });
    const records = await readStore();
    const result = await callback(records);
    const temporary = `${filePath}.tmp`;
    await writeFile(temporary, JSON.stringify(records, null, 2), 'utf8');
    await rename(temporary, filePath);
    return result;
  });
  queue = operation.catch(() => {});
  return operation;
}
export async function createTemporaryRole(record) {
  return mutate((records) => {
    const duplicate = records.some((item) =>
      item.guildId === record.guildId &&
      item.userId === record.userId &&
      item.roleId === record.roleId &&
      item.status === 'active'
    );
    if (duplicate) return null;
    records.push(record);
    return record;
  });
}
export async function listTemporaryRoles(guildId) {
  await queue;
  return (await readStore())
    .filter((item) => item.guildId === guildId && item.status === 'active')
    .sort((a, b) => new Date(a.expiresAt) - new Date(b.expiresAt));
}
export async function listAllActiveTemporaryRoles() {
  await queue;
  return (await readStore()).filter((item) => item.status === 'active');
}
export async function getTemporaryRole(id) {
  await queue;
  return (await readStore()).find((item) => item.id === id) ?? null;
}
export async function finishTemporaryRole(id, status = 'expired') {
  return mutate((records) => {
    const record = records.find((item) => item.id === id && item.status === 'active');
    if (!record) return null;
    record.status = status;
    record.finishedAt = new Date().toISOString();
    return record;
  });
}
