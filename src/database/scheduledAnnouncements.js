import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
const filePath = path.join(directory, 'scheduled-announcements.json');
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
export async function createScheduledAnnouncement(record) {
  return mutate((records) => { records.push(record); return record; });
}
export async function listScheduledAnnouncements(guildId) {
  await queue;
  return (await readStore()).filter((item) => item.guildId === guildId && item.status === 'active')
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
}
export async function listAllScheduledAnnouncements() {
  await queue;
  return (await readStore()).filter((item) => item.status === 'active');
}
export async function cancelScheduledAnnouncement(id, guildId) {
  return mutate((records) => {
    const item = records.find((entry) => entry.id === id && entry.guildId === guildId && entry.status === 'active');
    if (!item) return null;
    item.status = 'cancelled';
    item.finishedAt = new Date().toISOString();
    return item;
  });
}
export async function finishScheduledAnnouncement(id, status = 'sent') {
  return mutate((records) => {
    const item = records.find((entry) => entry.id === id && entry.status === 'active');
    if (!item) return null;
    item.status = status;
    item.finishedAt = new Date().toISOString();
    return item;
  });
}
