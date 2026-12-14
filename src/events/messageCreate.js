import { Events, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';
import { addMessageXp } from '../database/levels.js';
import { getAfk, removeAfk } from '../database/afk.js';

const INVITE_PATTERN = /(?:https?:\/\/)?(?:www\.)?(?:discord\.gg\/[a-z0-9-]+|discord(?:app)?\.com\/invite\/[a-z0-9-]+)/i;
const WINDOW_MS = 5000;
const THRESHOLD = 5;
const ALERT_COOLDOWN_MS = 15000;
const windows = new Map();
const alerts = new Map();

async function logAction(message, title, description, settings) {
  if (!settings.modLogChannelId) return;
  const channel = await message.guild.channels.fetch(settings.modLogChannelId).catch(() => null);
  if (!channel?.isTextBased() || !channel.isSendable()) return;
  await channel.send({ embeds: [createEmbed({ title, description, color: 0xFEE75C })], allowedMentions: { parse: [] } });
}

export const name = Events.MessageCreate;

export async function execute(message) {
  if (!message.guild || message.author.bot || !message.member) return;
  try {
    const ownAfk = await getAfk(message.guild.id, message.author.id);
    if (ownAfk) {
      await removeAfk(message.guild.id, message.author.id);
      await message.reply({ embeds: [createEmbed({ title: 'AURORA | AFK Removed', description: `Welcome back, <@${message.author.id}>. Your AFK status has been cleared.`, color: 0x57F287 })], allowedMentions: { users: [message.author.id] } }).catch(() => {});
    }
    for (const mentioned of message.mentions.users.values()) {
      if (mentioned.bot || mentioned.id === message.author.id) continue;
      const afk = await getAfk(message.guild.id, mentioned.id);
      if (!afk) continue;
      await message.reply({ embeds: [createEmbed({ title: 'AURORA | Member Is AFK', description: `<@${mentioned.id}> is currently AFK.\n**Reason:** ${afk.reason}\n**Since:** <t:${Math.floor(afk.since / 1000)}:R>`, color: 0xFEE75C })], allowedMentions: { users: [] } }).catch(() => {});
    }

    const settings = await getGuildSettings(message.guild.id);
    const trusted = message.member.permissions.has(PermissionFlagsBits.ManageGuild);
    const botMember = message.guild.members.me;
          if (role && !role.managed && botMember?.permissions.has(PermissionFlagsBits.ManageRoles) && role.position < botMember.roles.highest.position) {
            await message.member.roles.add(role, `Reached level ${result.level}`).then(() => { rewardText = `\nRole reward: <@&${role.id}>`; }).catch((error) => console.error('Level reward assignment failed:', error));
          }
        }
        await message.channel.send({
          embeds: [createEmbed({ title: 'AURORA | Level Up', description: `<@${message.author.id}> reached **Level ${result.level}**.${rewardText}`, color: 0x57F287 })],
          allowedMentions: { users: [message.author.id], roles: rewardText ? [settings.levelRewards[String(result.level)]] : [] },
        });
      }
    }
    const botMember = message.guild.members.me;
    const canDelete = botMember?.permissionsIn(message.channel).has(PermissionFlagsBits.ManageMessages);
    if (settings.inviteFilterEnabled && !trusted && INVITE_PATTERN.test(message.content) && canDelete) {
      await message.delete();
      try {
        await message.author.send({ embeds: [createEmbed({ title: 'AURORA | Invite Link Removed', description: `Your Discord invite link was removed in **${message.guild.name}** because invite links are filtered there.`, color: 0xFEE75C })] });
      } catch {}
      await logAction(message, 'AutoMod | Invite Removed', `Removed an invite link from <@${message.author.id}> in <#${message.channelId}>.`, settings);
      return;
    }
    if (!settings.antiSpamEnabled || trusted || !canDelete) {
    if (settings.levelsEnabled && message.content.trim().length >= 3) {
      const result = await addMessageXp(message.guild.id, message.author.id, {
        cooldownSeconds: settings.levelCooldownSeconds,
        minXp: settings.levelMinXp,
        maxXp: settings.levelMaxXp,
      });
      if (result?.leveledUp) {
        let rewardText = '';
        const rewardRoleId = settings.levelRewards?.[String(result.level)];
        if (rewardRoleId) {
          const role = await message.guild.roles.fetch(rewardRoleId).catch(() => null);
          const botMember = message.guild.members.me;
          if (role && !role.managed && botMember?.permissions.has(PermissionFlagsBits.ManageRoles) && role.position < botMember.roles.highest.position) {
            await message.member.roles.add(role, `Reached level ${result.level}`).then(() => { rewardText = `\nRole reward: <@&${role.id}>`; }).catch((error) => console.error('Level reward assignment failed:', error));
          }
        }
        await message.channel.send({
          embeds: [createEmbed({ title: 'AURORA | Level Up', description: `<@${message.author.id}> reached **Level ${result.level}**.${rewardText}`, color: 0x57F287 })],
          allowedMentions: { users: [message.author.id], roles: rewardText ? [settings.levelRewards[String(result.level)]] : [] },
        });
      }
    }
      return;
    }
    const key = `${message.guild.id}:${message.author.id}`;
    const now = Date.now();
    const recent = (windows.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
    recent.push(now);
    windows.set(key, recent);
    if (recent.length < THRESHOLD) return;
    await message.delete();
    if (now - (alerts.get(key) ?? 0) < ALERT_COOLDOWN_MS) return;
    alerts.set(key, now);
    try {
      await message.author.send({ embeds: [createEmbed({ title: 'AURORA | Slow Down', description: `Your message rate in **${message.guild.name}** triggered the anti-spam filter. Please slow down.`, color: 0xFEE75C })] });
    } catch {}
    await logAction(message, 'AutoMod | Spam Detected', `Removed a rapid message from <@${message.author.id}> in <#${message.channelId}>. Threshold: ${THRESHOLD} messages / ${WINDOW_MS / 1000}s.`, settings);
    // Deleted spam messages do not earn XP.
  } catch (error) {
    console.error(`AURORA AutoMod failed in guild ${message.guild.id}:`, error);
  }
}
