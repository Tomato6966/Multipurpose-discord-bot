import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const directory = path.resolve(root, '../../data');
const file = path.join(directory, 'moderation-cases.json');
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

export async function createModerationCase(guildId, entry) {
  const data = await load();
  const cases = data[guildId] ?? [];
  const record = {
    id: (cases.at(-1)?.id ?? 0) + 1,
    action: entry.action,
    targetId: entry.targetId,
    targetTag: entry.targetTag,
    moderatorId: entry.moderatorId,
    reason: entry.reason || 'No reason provided',
    duration: entry.duration ?? null,
    createdAt: new Date().toISOString(),
  };
  data[guildId] = [...cases, record];
  await save();
  return record;
}

export async function getModerationCases(guildId, { caseId, targetId, limit = 10 } = {}) {
  const data = await load();
  let cases = [...(data[guildId] ?? [])];
  if (caseId !== undefined) cases = cases.filter((entry) => entry.id === caseId);
  if (targetId) cases = cases.filter((entry) => entry.targetId === targetId);
  return cases.slice(-Math.max(1, Math.min(limit, 25))).reverse();
}
