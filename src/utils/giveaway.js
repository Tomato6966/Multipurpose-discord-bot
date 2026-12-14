import { EmbedBuilder } from 'discord.js';
import { randomInt } from 'node:crypto';
import { config } from '../config.js';
import { finishGiveaway, listActiveGiveaways, setGiveawayWinners } from '../database/giveaways.js';

const timers = new Map();

export function renderGiveaway(giveaway) {
  const ended = giveaway.status !== 'active';
  const entrants = giveaway.entries?.length ?? 0;
  const winners = giveaway.winnerIds?.length
    ? giveaway.winnerIds.map((id) => `<@${id}>`).join(', ')
    : 'No eligible winners';
  return new EmbedBuilder()
    .setColor(ended ? 0x747F8D : config.embedColor)
    .setTitle(ended ? 'AURORA | Giveaway Ended' : 'AURORA | Giveaway')
    .setDescription(`**Prize:** ${giveaway.prize}${giveaway.description ? `\n\n${giveaway.description}` : ''}\n\n${ended ? `**Winner(s):** ${winners}` : `**Ends:** <t:${Math.floor(new Date(giveaway.endsAt).getTime() / 1000)}:R>\n**Hosted by:** <@${giveaway.hostId}>`}`)
    .addFields(
      { name: 'Winners', value: String(giveaway.winnerCount), inline: true },
      { name: 'Entries', value: String(entrants), inline: true },
      { name: 'Giveaway ID', value: giveaway.id, inline: true },
    )
    .setTimestamp(new Date(giveaway.createdAt));
}

function pickWinners(giveaway, excluded = []) {
  const pool = [...new Set((giveaway.entries ?? []).filter((id) => !excluded.includes(id)))];
  const winners = [];
  while (pool.length && winners.length < giveaway.winnerCount) {
    winners.push(pool.splice(randomInt(pool.length), 1)[0]);
  }
  return winners;
}

async function publishEnd(client, giveaway) {
  const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);
  const message = await channel?.messages?.fetch(giveaway.messageId).catch(() => null);
  if (!message) return;
  await message.edit({ embeds: [renderGiveaway(giveaway)], components: [] }).catch(console.error);
  if (giveaway.winnerIds?.length) {
    await channel.send({
      content: `Congratulations ${giveaway.winnerIds.map((id) => `<@${id}>`).join(', ')}! You won **${giveaway.prize}**.`,
      allowedMentions: { users: giveaway.winnerIds },
    }).catch(console.error);
  } else {
    await channel.send({ content: `The giveaway for **${giveaway.prize}** ended without eligible entries.`, allowedMentions: { parse: [] } }).catch(console.error);
  }
}

export async function endGiveaway(client, id) {
  const { getGiveaway } = await import('../database/giveaways.js');
  const current = await getGiveaway(id);
  if (!current || current.status !== 'active') return null;
  const winners = pickWinners(current);
  const ended = await finishGiveaway(id, winners);
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
  if (ended) await publishEnd(client, ended);
  return ended;
}

export async function rerollGiveaway(client, giveaway) {
  const winners = pickWinners(giveaway, giveaway.winnerIds ?? []);
  const updated = await setGiveawayWinners(giveaway.id, winners);
  if (!updated) return null;
  const channel = await client.channels.fetch(updated.channelId).catch(() => null);
  if (channel && winners.length) {
    await channel.send({
      content: `New winner(s) for **${updated.prize}**: ${winners.map((id) => `<@${id}>`).join(', ')}.`,
      allowedMentions: { users: winners },
    });
  }
  return updated;
}

export async function scheduleGiveaway(client, giveaway) {
  const previous = timers.get(giveaway.id);
  if (previous) clearTimeout(previous);
  const remaining = new Date(giveaway.endsAt).getTime() - Date.now();
  if (remaining <= 0) {
    await endGiveaway(client, giveaway.id);
    return;
  }
  const timer = setTimeout(() => {
    scheduleGiveaway(client, giveaway).catch((error) => console.error('Giveaway reschedule failed:', error));
  }, Math.min(remaining, 2_147_000_000));
  timer.unref?.();
  timers.set(giveaway.id, timer);
}

export async function restoreGiveaways(client) {
  const active = await listActiveGiveaways();
  for (const giveaway of active) await scheduleGiveaway(client, giveaway);
  console.log(`Restored ${active.length} active giveaway(s).`);
}
