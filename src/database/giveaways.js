import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(root, 'giveaways.json');
let queue = Promise.resolve();

async function readStore() {
  try {
    const value = JSON.parse(await readFile(filePath, 'utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}
async function writeStore(store) {
  await mkdir(root, { recursive: true });
  const temporary = `${filePath}.tmp`;
  await writeFile(temporary, JSON.stringify(store, null, 2), 'utf8');
  await rename(temporary, filePath);
}
function mutate(callback) {
  const operation = queue.then(async () => {
    const store = await readStore();
    const result = await callback(store);
    await writeStore(store);
    return result;
  });
  queue = operation.catch(() => {});
  return operation;
}
export async function createGiveaway(giveaway) {
  return mutate((store) => {
    store[giveaway.id] = giveaway;
    return giveaway;
  });
}
export async function getGiveaway(id) {
  await queue;
  return (await readStore())[id] ?? null;
}
export async function listGiveaways(guildId, status = 'all', limit = 10) {
  await queue;
  return Object.values(await readStore())
    .filter((item) => item.guildId === guildId && (status === 'all' || item.status === status))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit);
}
export async function listActiveGiveaways() {
  await queue;
  return Object.values(await readStore()).filter((item) => item.status === 'active');
}
export async function toggleGiveawayEntry(id, userId) {
  return mutate((store) => {
    const item = store[id];
    if (!item || item.status !== 'active' || Date.now() >= new Date(item.endsAt).getTime()) {
      return { status: 'ended', giveaway: item ?? null };
    }
    item.entries ??= [];
    const index = item.entries.indexOf(userId);
    if (index >= 0) {
      item.entries.splice(index, 1);
      return { status: 'left', giveaway: item };
    }
    item.entries.push(userId);
    return { status: 'joined', giveaway: item };
  });
}
export async function finishGiveaway(id, winnerIds = []) {
  return mutate((store) => {
    const item = store[id];
    if (!item || item.status !== 'active') return null;
    item.status = 'ended';
    item.endedAt = new Date().toISOString();
    item.winnerIds = winnerIds;
    return item;
  });
}
export async function setGiveawayWinners(id, winnerIds) {
  return mutate((store) => {
    const item = store[id];
    if (!item || item.status !== 'ended') return null;
    item.winnerIds = winnerIds;
    item.rerolledAt = new Date().toISOString();
    return item;
  });
}
