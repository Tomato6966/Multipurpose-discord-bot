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
export async function listTicketsForGuild(guildId, status = 'all', limit = 10) {
  const records = await load();
  return records
    .filter((ticket) => ticket.guildId === guildId && (status === 'all' || ticket.status === status))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
export async function getTicketStats(guildId) {
  const records = (await load()).filter((ticket) => ticket.guildId === guildId);
  return {
    total: records.length,
    open: records.filter((ticket) => ticket.status === 'open').length,
    closed: records.filter((ticket) => ticket.status === 'closed').length,
    claimed: records.filter((ticket) => ticket.status === 'open' && ticket.assignedTo).length,
    unclaimed: records.filter((ticket) => ticket.status === 'open' && !ticket.assignedTo).length,
  };
}
export async function createTicket(record) {
  const records = await load();
  const existing = records.find((ticket) => ticket.guildId === record.guildId && ticket.userId === record.userId && ticket.status === 'open');
  if (existing) return { created: false, ticket: existing };
  const ticket = { ...record, status: 'open', assignedTo: null, createdAt: new Date().toISOString(), closedAt: null, closeReason: null };
  records.push(ticket);
  await save();
  return { created: true, ticket };
}
export async function closeTicket(channelId, closedBy, reason = null) {
  const records = await load();
  const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
  if (!ticket) return null;
  ticket.status = 'closed';
  ticket.closedAt = new Date().toISOString();
  ticket.closedBy = closedBy;
  ticket.closeReason = reason;
  await save();
  return ticket;
}
export async function reopenTicket(channelId, reopenedBy) {
  const records = await load();
  const ticket = records.find((item) => item.channelId === channelId && item.status === 'closed');
  if (!ticket) return null;
  ticket.status = 'open';
  ticket.closedAt = null;
  ticket.closedBy = null;
  ticket.closeReason = null;
  ticket.reopenedBy = reopenedBy;
  ticket.reopenedAt = new Date().toISOString();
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
export async function unclaimTicket(channelId, staffId) {
  const records = await load();
  const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
  if (!ticket) return null;
  if (!ticket.assignedTo) return { unclaimed: false, ticket };
  if (ticket.assignedTo !== staffId) return { conflict: true, ticket };
  ticket.assignedTo = null;
  await save();
  return { unclaimed: true, ticket };
}
export async function deleteTicketRecord(channelId) {
  const records = await load();
  const index = records.findIndex((item) => item.channelId === channelId);
  if (index === -1) return null;
  const [ticket] = records.splice(index, 1);
  await save();
  return ticket;
}
