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

export async function voteSuggestion(id, userId, vote) {
  return mutate((store) => {
    const suggestion = store[id];
    if (!suggestion || suggestion.status !== 'Pending') return { status: 'closed', suggestion: suggestion ?? null };
    if (suggestion.votes[userId] === vote) delete suggestion.votes[userId];
    else suggestion.votes[userId] = vote;
    return { status: 'updated', suggestion };
  });
}

export async function updateSuggestionStatus(id, status, reviewerId) {
  return mutate((store) => {
    const suggestion = store[id];
    if (!suggestion || suggestion.status !== 'Pending') return null;
    suggestion.status = status;
    suggestion.reviewerId = reviewerId;
    suggestion.reviewedAt = new Date().toISOString();
    return suggestion;
  });
}
