import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(root, 'afk.json');
let queue = Promise.resolve();

async function readStore() {
  try {
    const data = JSON.parse(await readFile(filePath, 'utf8'));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

function mutate(callback) {
  const operation = queue.then(async () => {
    const store = await readStore();
    const result = callback(store);
    await mkdir(root, { recursive: true });
    const temporary = `${filePath}.tmp`;
    await writeFile(temporary, JSON.stringify(store, null, 2), 'utf8');
    await rename(temporary, filePath);
    return result;
  });
  queue = operation.catch(() => {});
  return operation;
}

export async function setAfk(guildId, userId, reason) {
  return mutate((store) => {
    store[guildId] ??= {};
    store[guildId][userId] = { reason, since: Date.now() };
    return store[guildId][userId];
  });
}

export async function removeAfk(guildId, userId) {
  return mutate((store) => {
    if (!store[guildId]?.[userId]) return false;
    delete store[guildId][userId];
    if (!Object.keys(store[guildId]).length) delete store[guildId];
    return true;
  });
}

export async function getAfk(guildId, userId) {
  await queue;
  const store = await readStore();
  return store[guildId]?.[userId] ?? null;
}
