import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

const RAID_WINDOW_MS = 10_000;
const RAID_JOIN_THRESHOLD = 8;
const RAID_ALERT_COOLDOWN_MS = 60_000;
const joinWindows = new Map();
const lastRaidAlert = new Map();

async function checkRaid(member, settings) {
  if (!settings.antiRaidEnabled || !settings.modLogChannelId) return;

  const guildId = member.guild.id;
  const now = Date.now();
  const recent = (joinWindows.get(guildId) ?? []).filter((timestamp) => now - timestamp < RAID_WINDOW_MS);
  recent.push(now);
  joinWindows.set(guildId, recent);

  if (recent.length < RAID_JOIN_THRESHOLD) return;
  if (now - (lastRaidAlert.get(guildId) ?? 0) < RAID_ALERT_COOLDOWN_MS) return;

  lastRaidAlert.set(guildId, now);
  const channel = await member.guild.channels.fetch(settings.modLogChannelId).catch(() => null);
  if (!channel?.isTextBased() || !channel.isSendable()) return;

  await channel.send({
    embeds: [createEmbed({
      title: 'AURORA | Possible Join Raid',
      description: `**${recent.length} accounts** joined within the last ${RAID_WINDOW_MS / 1000} seconds. Review recent joins and account ages.`,
      fields: [
        { name: 'Latest join', value: `<@!${member.id}>`, inline: true },
        { name: 'Recommended action', value: 'Review the member list and enable Discord’s native verification or security settings if needed.' },
      ],
      color: 0xED4245,
    })],
    allowedMentions: { parse: [] },
  });
}

export const name = Events.GuildMemberAdd;

export async function execute(member) {
  try {
    const settings = await getGuildSettings(member.guild.id);

    await checkRaid(member, settings);

    if (settings.welcomeChannelId) {
      const channel = await member.guild.channels.fetch(settings.welcomeChannelId).catch(() => null);
      if (channel?.isTextBased() && channel.isSendable()) {
        const embed = createEmbed({
          title: 'Welcome to the server',
          description: `Welcome <@${member.id}> to **${member.guild.name}**. You are member **#${member.guild.memberCount}**.`,
          fields: [
            { name: 'Account created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
          ],
        }).setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        await channel.send({ embeds: [embed], allowedMentions: { users: [member.id] } });
      }
    }

    if (settings.logChannelId) {
      const channel = await member.guild.channels.fetch(settings.logChannelId).catch(() => null);
      if (channel?.isTextBased() && channel.isSendable()) {
        await channel.send({
          embeds: [createEmbed({
            title: 'Member Joined',
            description: `**${member.user.tag}** (${member.id}) joined the server.`,
            color: 0x57F287,
          })],
        });
      }
    }
  } catch (error) {
    console.error(`Join event failed for guild ${member.guild.id}:`, error);
  }
}
