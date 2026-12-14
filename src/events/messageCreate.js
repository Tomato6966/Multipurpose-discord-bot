import { Events, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

const INVITE_PATTERN = /(?:https?:\\/\\/)?(?:www\\.)?(?:discord\\.gg\\/[a-z0-9-]+|discord(?:app)?\\.com\\/invite\\/[a-z0-9-]+)/i;

export const name = Events.MessageCreate;

export async function execute(message) {
  if (!message.guild || message.author.bot || !message.member) return;
  if (!INVITE_PATTERN.test(message.content)) return;

  try {
    const settings = await getGuildSettings(message.guild.id);
    if (!settings.inviteFilterEnabled) return;

    // Members with Manage Guild permission are trusted to post invite links.
    if (message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return;

    const botMember = message.guild.members.me;
    if (!botMember?.permissionsIn(message.channel).has(PermissionFlagsBits.ManageMessages)) return;

    await message.delete();

    try {
      await message.author.send({
        embeds: [createEmbed({
          title: 'AURORA | Invite Link Removed',
          description: `Your Discord invite link was removed in **${message.guild.name}** because invite links are filtered there.`,
          color: 0xFEE75C,
        })],
      });
    } catch {
      // DMs may be disabled; the moderation action remains successful.
    }

    if (settings.modLogChannelId) {
      const logChannel = await message.guild.channels.fetch(settings.modLogChannelId).catch(() => null);
      if (logChannel?.isTextBased() && logChannel.isSendable()) {
        await logChannel.send({
          embeds: [createEmbed({
            title: 'AutoMod | Invite Removed',
            description: `Removed a Discord invite link posted by <@${message.author.id}> in <#${message.channelId}>.`,
            color: 0xFEE75C,
          })],
          allowedMentions: { parse: [] },
        });
      }
    }
  } catch (error) {
    console.error(`AURORA invite filter failed in guild ${message.guild.id}:`, error);
  }
}
