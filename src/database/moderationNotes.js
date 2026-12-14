import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const directory = path.resolve(root, '../../data');
const file = path.join(directory, 'moderation-notes.json');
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
    await mkdir(directory, { recursive: true });
    const temporary = `${file}.tmp`;
    await writeFile(temporary, snapshot, 'utf8');
    await rename(temporary, file);
  });
  return queue;
}

export async function createModerationNote(guildId, { targetId, targetTag, moderatorId, note }) {
  const data = await load();
  const notes = data[guildId] ?? [];
  const record = {
    id: (notes.at(-1)?.id ?? 0) + 1,
    targetId,
    targetTag,
    moderatorId,
    note,
    createdAt: new Date().toISOString(),
  };
  data[guildId] = [...notes, record];
  await save();
  return record;
}

export async function getModerationNotes(guildId, { targetId, noteId } = {}) {
  const data = await load();
  let notes = [...(data[guildId] ?? [])];
  if (targetId) notes = notes.filter((entry) => entry.targetId === targetId);
  if (noteId !== undefined) notes = notes.filter((entry) => entry.id === noteId);
  return notes.reverse();
}

export async function deleteModerationNote(guildId, noteId) {
  const data = await load();
  const notes = data[guildId] ?? [];
  const index = notes.findIndex((entry) => entry.id === noteId);
  if (index === -1) return null;
  const [removed] = notes.splice(index, 1);
  await save();
  return removed;
}
