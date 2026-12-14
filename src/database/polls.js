import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(root, 'polls.json');
let queue = Promise.resolve();

async function readStore() {
  try {
    const parsed = JSON.parse(await readFile(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}
async function writeStore(store) {
  await mkdir(root, { recursive: true });
  const temporaryPath = `${filePath}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(store, null, 2), 'utf8');
  await rename(temporaryPath, filePath);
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
export async function savePoll(poll) {
  return mutate((store) => { store[poll.id] = poll; return poll; });
}
export async function getPoll(id) {
  await queue;
  const store = await readStore();
  return store[id] ?? null;
}
export async function listPolls(guildId, status = 'all', limit = 10) {
  await queue;
  const store = await readStore();
  return Object.values(store)
    .filter((poll) => poll.guildId === guildId && (status === 'all' || (status === 'active' ? !poll.ended : poll.ended)))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
export async function votePoll(id, guildId, userId, optionIndex) {
  return mutate((store) => {
    const poll = store[id];
    if (!poll || poll.guildId !== guildId) return { status: 'unavailable', poll: null };
    if (poll.ended || !Number.isInteger(optionIndex) || !poll.options?.[optionIndex]) return { status: 'unavailable', poll };
    poll.votes ??= {};
    const previous = poll.votes[userId];
    if (previous === optionIndex) {
      delete poll.votes[userId];
      return { status: 'removed', poll };
    }
    poll.votes[userId] = optionIndex;
    return { status: previous === undefined ? 'added' : 'changed', poll };
  });
}
export async function closePoll(id) {
  return mutate((store) => {
    const poll = store[id];
    if (!poll || poll.ended) return null;
    poll.ended = true;
    poll.endedAt = new Date().toISOString();
    return poll;
  });
}
