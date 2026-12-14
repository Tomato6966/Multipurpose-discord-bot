import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(root, 'suggestions.json');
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
function mutate(callback) {
  const operation = queue.then(async () => {
    const store = await readStore();
    const result = await callback(store);
    await mkdir(root, { recursive: true });
    const temporary = `${filePath}.tmp`;
    await writeFile(temporary, JSON.stringify(store, null, 2), 'utf8');
    await rename(temporary, filePath);
    return result;
  });
  queue = operation.catch(() => {});
  return operation;
}
export async function createSuggestion(suggestion) {
  return mutate((store) => {
    store[suggestion.id] = suggestion;
    return suggestion;
  });
}
export async function voteSuggestion(id, guildId, userId, vote) {
  return mutate((store) => {
    const suggestion = store[id];
    if (!suggestion || suggestion.guildId !== guildId) return { status: 'closed', suggestion: null };
    if (suggestion.status !== 'Pending') return { status: 'closed', suggestion };
    suggestion.votes ??= {};
    if (suggestion.votes[userId] === vote) delete suggestion.votes[userId];
    else suggestion.votes[userId] = vote;
    return { status: 'updated', suggestion };
  });
}
export async function updateSuggestionStatus(id, guildId, status, reviewerId) {
  return mutate((store) => {
    const suggestion = store[id];
    if (!suggestion || suggestion.guildId !== guildId || suggestion.status !== 'Pending') return null;
    suggestion.status = status;
    suggestion.reviewerId = reviewerId;
    suggestion.reviewedAt = new Date().toISOString();
    return suggestion;
  });
}
export async function listSuggestions(guildId, status = 'all', limit = 10) {
  await queue;
  const store = await readStore();
  return Object.values(store)
    .filter((item) => item.guildId === guildId && (status === 'all' || item.status.toLowerCase() === status))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
export async function getSuggestionStats(guildId) {
  await queue;
  const items = Object.values(await readStore()).filter((item) => item.guildId === guildId);
  return {
    total: items.length,
    pending: items.filter((item) => item.status === 'Pending').length,
    approved: items.filter((item) => item.status === 'Approved').length,
    rejected: items.filter((item) => item.status === 'Rejected').length,
    votes: items.reduce((sum, item) => sum + Object.keys(item.votes ?? {}).length, 0),
  };
}
