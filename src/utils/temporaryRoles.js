import { listAllActiveTemporaryRoles, finishTemporaryRole } from '../database/temporaryRoles.js';

const timers = new Map();

async function expireRole(client, record) {
  const guild = await client.guilds.fetch(record.guildId).catch(() => null);
  if (!guild) {
    await finishTemporaryRole(record.id, 'failed');
    return;
  }
  const [member, role] = await Promise.all([
    guild.members.fetch(record.userId).catch(() => null),
    guild.roles.fetch(record.roleId).catch(() => null),
  ]);
  if (!member || !role) {
    await finishTemporaryRole(record.id, 'skipped');
    return;
  }
  if (member.roles.cache.has(role.id)) {
    try {
      await member.roles.remove(role, 'Temporary role duration expired');
    } catch (error) {
      console.error(`Temporary role removal failed (${record.id}):`, error);
      await finishTemporaryRole(record.id, 'failed');
      return;
    }
  }
  await finishTemporaryRole(record.id, 'expired');
}

export async function scheduleTemporaryRole(client, record) {
  const previous = timers.get(record.id);
  if (previous) clearTimeout(previous);
  const remaining = new Date(record.expiresAt).getTime() - Date.now();
  if (remaining <= 0) {
    timers.delete(record.id);
    await expireRole(client, record);
    return;
  }
  const timer = setTimeout(() => {
    timers.delete(record.id);
    scheduleTemporaryRole(client, record).catch((error) => console.error('Temporary role scheduler failed:', error));
  }, Math.min(remaining, 2_147_000_000));
  timer.unref?.();
  timers.set(record.id, timer);
}

export function cancelScheduledTemporaryRole(id) {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
}

export async function restoreTemporaryRoles(client) {
  const records = await listAllActiveTemporaryRoles();
  for (const record of records) await scheduleTemporaryRole(client, record);
  console.log(`Restored ${records.length} temporary role assignment(s).`);
}
