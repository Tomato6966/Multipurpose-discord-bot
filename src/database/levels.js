import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(root, 'levels.json');
const cooldowns = new Map();
let queue = Promise.resolve();

export function xpForNextLevel(level) {
  return 100 + (level * 50);
}

export function levelFromXp(xp) {
  let level = 0;
  let remaining = xp;
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level += 1;
  }
  return { level, currentXp: remaining, requiredXp: xpForNextLevel(level) };
}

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
    const result = await callback(store);
    await mkdir(root, { recursive: true });
    const temp = `${filePath}.tmp`;
    await writeFile(temp, JSON.stringify(store, null, 2), 'utf8');
    await rename(temp, filePath);
    return result;
  });
  queue = operation.catch(() => {});
  return operation;
}

export async function addMessageXp(guildId, userId) {
  const key = `${guildId}:${userId}`;
  const now = Date.now();
  if (now - (cooldowns.get(key) ?? 0) < 60000) return null;
  cooldowns.set(key, now);

  return mutate((store) => {
    const guild = store[guildId] ?? {};
    const user = guild[userId] ?? { xp: 0, messages: 0 };
    const before = levelFromXp(user.xp);
    const gain = 15 + Math.floor(Math.random() * 11);
    user.xp += gain;
    user.messages += 1;
    const after = levelFromXp(user.xp);
    guild[userId] = user;
    store[guildId] = guild;
    return { xp: user.xp, messages: user.messages, level: after.level, leveledUp: after.level > before.level };
  });
}

export async function getLevelProfile(guildId, userId) {
  await queue;
  const store = await readStore();
  const user = store[guildId]?.[userId] ?? { xp: 0, messages: 0 };
  return { ...user, ...levelFromXp(user.xp) };
}

export async function getLevelLeaderboard(guildId, limit = 10) {
  await queue;
  const store = await readStore();
  return Object.entries(store[guildId] ?? {})
    .map(([userId, user]) => ({ userId, ...user, ...levelFromXp(user.xp) }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, limit);
}
