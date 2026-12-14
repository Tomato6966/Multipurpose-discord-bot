import { listAllScheduledAnnouncements, finishScheduledAnnouncement } from '../database/scheduledAnnouncements.js';
import { createEmbed } from './embeds.js';
import { PermissionFlagsBits } from 'discord.js';

const timers = new Map();

async function publish(client, record) {
  const guild = await client.guilds.fetch(record.guildId).catch(() => null);
  const channel = guild ? await guild.channels.fetch(record.channelId).catch(() => null) : null;
  if (!channel?.isTextBased() || !channel.isSendable()) {
    await finishScheduledAnnouncement(record.id, 'failed');
    return;
  }
  const me = guild.members.me ?? await guild.members.fetchMe().catch(() => null);
  const permissions = me ? channel.permissionsFor(me) : null;
  const required = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks];
  if (!permissions?.has(required) || (record.everyone && !permissions.has(PermissionFlagsBits.MentionEveryone))) {
    await finishScheduledAnnouncement(record.id, 'failed');
    return;
  }
  const embed = createEmbed({
    title: record.title || 'Server Announcement',
    description: record.message,
    color: 0x5865F2,
  }).setAuthor({ name: guild.name, iconURL: guild.iconURL() ?? undefined });
  const sent = await channel.send({
    content: record.everyone ? '@everyone' : undefined,
    embeds: [embed],
    allowedMentions: record.everyone ? { parse: ['everyone'] } : { parse: [] },
  }).catch((error) => {
    console.error(`Scheduled announcement delivery failed (${record.id}):`, error);
    return null;
  });
  await finishScheduledAnnouncement(record.id, sent ? 'sent' : 'failed');
}

export async function scheduleAnnouncement(client, record) {
  const previous = timers.get(record.id);
  if (previous) clearTimeout(previous);
  const remaining = new Date(record.scheduledAt).getTime() - Date.now();
  if (remaining <= 0) {
    timers.delete(record.id);
    await publish(client, record);
    return;
  }
  const timer = setTimeout(() => {
    timers.delete(record.id);
    scheduleAnnouncement(client, record).catch((error) => console.error('Announcement scheduler failed:', error));
  }, Math.min(remaining, 2_147_000_000));
  timer.unref?.();
  timers.set(record.id, timer);
}
export function cancelAnnouncementTimer(id) {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
}
export async function restoreScheduledAnnouncements(client) {
  const records = await listAllScheduledAnnouncements();
  for (const record of records) await scheduleAnnouncement(client, record);
  console.log(`Restored ${records.length} scheduled announcement(s).`);
}
