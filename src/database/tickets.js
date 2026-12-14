import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const directory = path.resolve(root, '../../data');
const file = path.join(directory, 'tickets.json');
let cache;
let loadPromise;
let queue = Promise.resolve();

async function load() {
  if (cache) return cache;
  if (!loadPromise) {
    loadPromise = (async () => {
      await mkdir(directory, { recursive: true });
      try {
        const parsed = JSON.parse(await readFile(file, 'utf8'));
        cache = Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        cache = [];
      }
      return cache;
    })().catch((error) => {
      loadPromise = null;
      throw error;
    });
  }
  return loadPromise;
}

function mutate(callback) {
  const operation = queue.then(async () => {
    const records = await load();
    const result = await callback(records);
    const temporary = `${file}.tmp`;
    await writeFile(temporary, JSON.stringify(records, null, 2), 'utf8');
    await rename(temporary, file);
    return result;
  });
  queue = operation.catch(() => {});
  return operation;
}

async function readRecords() {
  await queue;
  return load();
}

export async function findOpenTicket(guildId, userId) {
  return (await readRecords()).find((ticket) => ticket.guildId === guildId && ticket.userId === userId && ticket.status === 'open') ?? null;
}
export async function findTicketByChannel(channelId) {
  return (await readRecords()).find((ticket) => ticket.channelId === channelId) ?? null;
}
export async function listTicketsForGuild(guildId, status = 'all', limit = 10) {
  return (await readRecords())
    .filter((ticket) => ticket.guildId === guildId && (status === 'all' || ticket.status === status))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
export async function getTicketStats(guildId) {
  const records = (await readRecords()).filter((ticket) => ticket.guildId === guildId);
  return {
    total: records.length,
    open: records.filter((ticket) => ticket.status === 'open').length,
    closed: records.filter((ticket) => ticket.status === 'closed').length,
    claimed: records.filter((ticket) => ticket.status === 'open' && ticket.assignedTo).length,
    unclaimed: records.filter((ticket) => ticket.status === 'open' && !ticket.assignedTo).length,
  };
}
export async function createTicket(record) {
  return mutate((records) => {
    const existing = records.find((ticket) => ticket.guildId === record.guildId && ticket.userId === record.userId && ticket.status === 'open');
    if (existing) return { created: false, ticket: existing };
    const ticket = { ...record, status: 'open', assignedTo: null, createdAt: new Date().toISOString(), closedAt: null, closeReason: null };
    records.push(ticket);
    return { created: true, ticket };
  });
}
export async function closeTicket(channelId, closedBy, reason = null) {
  return mutate((records) => {
    const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
    if (!ticket) return null;
    ticket.status = 'closed';
    ticket.closedAt = new Date().toISOString();
    ticket.closedBy = closedBy;
    ticket.closeReason = reason;
    return ticket;
  });
}
export async function reopenTicket(channelId, reopenedBy) {
  return mutate((records) => {
    const ticket = records.find((item) => item.channelId === channelId && item.status === 'closed');
    if (!ticket) return null;
    ticket.status = 'open';
    ticket.closedAt = null;
    ticket.closedBy = null;
    ticket.closeReason = null;
    ticket.reopenedBy = reopenedBy;
    ticket.reopenedAt = new Date().toISOString();
    return ticket;
  });
}
export async function updateTicketParticipant(channelId, userId, action) {
  return mutate((records) => {
    const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
    if (!ticket) return null;
    ticket.participants ??= [];
    if (action === 'add' && !ticket.participants.includes(userId)) ticket.participants.push(userId);
    if (action === 'remove') ticket.participants = ticket.participants.filter((id) => id !== userId);
    return ticket;
  });
}
export async function claimTicket(channelId, staffId) {
  return mutate((records) => {
    const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
    if (!ticket) return null;
    if (ticket.assignedTo && ticket.assignedTo !== staffId) return { conflict: true, ticket };
    ticket.assignedTo = staffId;
    return { conflict: false, ticket };
  });
}
export async function unclaimTicket(channelId, staffId) {
  return mutate((records) => {
    const ticket = records.find((item) => item.channelId === channelId && item.status === 'open');
    if (!ticket) return null;
    if (!ticket.assignedTo) return { unclaimed: false, ticket };
    if (ticket.assignedTo !== staffId) return { conflict: true, ticket };
    ticket.assignedTo = null;
    return { unclaimed: true, ticket };
  });
}
export async function deleteTicketRecord(channelId) {
  return mutate((records) => {
    const index = records.findIndex((item) => item.channelId === channelId);
    if (index === -1) return null;
    return records.splice(index, 1)[0];
  });
}
