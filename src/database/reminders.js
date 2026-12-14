import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(directory, 'reminders.json');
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

export async function createReminder(reminder) {
  return mutate((records) => {
    records.push(reminder);
    return reminder;
  });
}

export async function getReminder(id) {
  await queue;
  return (await readStore()).find((item) => item.id === id) ?? null;
}

export async function listReminders(guildId, userId) {
  await queue;
  return (await readStore())
    .filter((item) => item.guildId === guildId && item.userId === userId && item.status === 'active')
    .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
}

export async function listActiveReminders() {
  await queue;
  return (await readStore()).filter((item) => item.status === 'active');
}

export async function cancelReminder(id, guildId, userId) {
  return mutate((records) => {
    const item = records.find((entry) => entry.id === id && entry.guildId === guildId && entry.userId === userId && entry.status === 'active');
    if (!item) return null;
    item.status = 'cancelled';
    item.cancelledAt = new Date().toISOString();
    return item;
  });
}

export async function completeReminder(id, status = 'sent') {
  return mutate((records) => {
    const item = records.find((entry) => entry.id === id && entry.status === 'active');
    if (!item) return null;
    item.status = status;
    item.completedAt = new Date().toISOString();
    return item;
  });
}
