import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const directory = path.resolve(root, '../../data');
const file = path.join(directory, 'warnings.json');
let store;
let queue = Promise.resolve();

async function load() {
  if (store) return store;
  await mkdir(directory, { recursive: true });
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'));
    store = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    store = {};
  }
  return store;
}

async function save() {
  const snapshot = JSON.stringify(store, null, 2);
  queue = queue.then(async () => {
    const temporary = `${file}.tmp`;
    await writeFile(temporary, snapshot, 'utf8');
    await rename(temporary, file);
  });
  return queue;
}

export async function addWarning(guildId, userId, warning) {
  const data = await load();
  const key = `${guildId}:${userId}`;
  const list = data[key] ?? [];
  const entry = {
    id: Math.max(0, ...list.map((item) => item.id)) + 1,
    reason: warning.reason,
    moderatorId: warning.moderatorId,
    createdAt: new Date().toISOString(),
  };
  data[key] = [...list, entry];
  await save();
  return entry;
}

export async function getWarnings(guildId, userId) {
  const data = await load();
  return [...(data[`${guildId}:${userId}`] ?? [])];
}

export async function removeWarning(guildId, userId, warningId) {
  const data = await load();
  const key = `${guildId}:${userId}`;
  const list = data[key] ?? [];
  const entry = list.find((warning) => warning.id === warningId);
  if (!entry) return null;
  data[key] = list.filter((warning) => warning.id !== warningId);
  await save();
  return entry;
}
