import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const directory = path.resolve(root, '../../data');
const file = path.join(directory, 'tickets.json');
let cache;
let queue = Promise.resolve();

async function load() {
  if (cache) return cache;
  await mkdir(directory, { recursive: true });
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'));
    cache = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    cache = [];
  }
  return cache;
}

async function save() {
  const snapshot = JSON.stringify(cache, null, 2);
  queue = queue.then(async () => {
    const temporary = `${file}.tmp`;
    await writeFile(temporary, snapshot, 'utf8');
    await rename(temporary, file);
  });
  return queue;
}

export async function findOpenTicket(guildId, userId) {
  const records = await load();
  return records.find((ticket) => ticket.guildId === guildId && ticket.userId === userId && ticket.status === 'open') ?? null;
}
export async function findTicketByChannel(channelId) {
  const records = await load();
  return records.find((ticket) => ticket.channelId === channelId) ?? null;
}
export async function createTicket(record) {
  const records = await load();
  const existing = records.find((ticket) => ticket.guildId === record.guildId && ticket.userId === record.userId && ticket.status === 'open');
  if (existing) return { created: false, ticket: existing };
  const ticket = { ...record, status: 'open', assignedTo: null, createdAt: new Date().toISOString(), closedAt: null };
  records.push(ticket);
  await save();
  return { created: true, ticket };
}
export async function closeTicket(channelId, closedBy) {
  const records = await load();
  const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
  if (!ticket) return null;
  ticket.status = 'closed';
  ticket.closedAt = new Date().toISOString();
  ticket.closedBy = closedBy;
  await save();
  return ticket;
}
export async function reopenTicket(channelId) {
  const records = await load();
  const ticket = records.find((item) => item.channelId === channelId);
  if (!ticket) return null;
  ticket.status = 'open';
  ticket.closedAt = null;
  ticket.closedBy = null;
  await save();
  return ticket;
}
export async function updateTicketParticipant(channelId, userId, action) {
  const records = await load();
  const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
  if (!ticket) return null;
  ticket.participants ??= [];
  if (action === 'add' && !ticket.participants.includes(userId)) ticket.participants.push(userId);
  if (action === 'remove') ticket.participants = ticket.participants.filter((id) => id !== userId);
  await save();
  return ticket;
}
export async function claimTicket(channelId, staffId) {
  const records = await load();
  const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
  if (!ticket) return null;
  if (ticket.assignedTo && ticket.assignedTo !== staffId) return { conflict: true, ticket };
  ticket.assignedTo = staffId;
  await save();
  return { conflict: false, ticket };
}
