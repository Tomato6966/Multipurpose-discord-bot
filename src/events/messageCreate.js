import { Events, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';
import { addMessageXp } from '../database/levels.js';
import { getAfk, removeAfk } from '../database/afk.js';

const INVITE_PATTERN = /(?:https?:\/\/)?(?:www\.)?(?:discord\.gg\/[a-z0-9-]+|discord(?:app)?\.com\/invite\/[a-z0-9-]+)/i;
const URL_PATTERN = /https?:\/\/[^\s<>()]+|www\.[^\s<>()]+/gi;
const MENTION_LIMIT = 5;
const DEFAULT_WINDOW_MS = 5000;
const DEFAULT_THRESHOLD = 5;
const ALERT_COOLDOWN_MS = 15000;
const windows = new Map();
const alerts = new Map();
const TRACKING_TTL_MS = 60_000;
let lastTrackingCleanup = 0;

function cleanupTracking(now) {
  if (now - lastTrackingCleanup < 30_000) return;
  lastTrackingCleanup = now;
  for (const [key, timestamps] of windows) {
    const recent = timestamps.filter((time) => now - time < TRACKING_TTL_MS);
    if (recent.length) windows.set(key, recent);
    else windows.delete(key);
  }
  for (const [key, timestamp] of alerts) {
    if (now - timestamp >= TRACKING_TTL_MS) alerts.delete(key);
  }
}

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
    const excluded = settings.autoModExcludedChannelIds.includes(message.channelId)
      || message.member.roles.cache.some((role) => settings.autoModExcludedRoleIds.includes(role.id));
    const trusted = message.member.permissions.has(PermissionFlagsBits.ManageGuild) || excluded;
    const botMember = message.guild.members.me;
    const canDelete = botMember?.permissionsIn(message.channel).has(PermissionFlagsBits.ManageMessages);

    if (!trusted && canDelete && settings.linkFilterEnabled) {
      const urls = message.content.match(URL_PATTERN) ?? [];
      const approved = new Set(settings.allowedLinkDomains.map((domain) => domain.toLowerCase()));
      const blocked = urls.some((value) => {
        try {
          const hostname = new URL(value.startsWith('www.') ? `https://${value}` : value).hostname.toLowerCase().replace(/^www\./, '');
          return ![...approved].some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
        } catch {
          return true;
        }
      });
      if (blocked) {
        await message.delete();
        await logAction(message, 'AutoMod | Link Removed', `Removed a non-allowlisted link from <@${message.author.id}> in <#${message.channelId}>.`, settings);
        return;
      }
    }

    if (!trusted && canDelete && settings.mentionSpamEnabled) {
      const uniqueMentions = new Set(message.mentions.users.keys());
      const mentionLimit = Math.min(20, Math.max(2, Number(settings.mentionSpamLimit) || MENTION_LIMIT));
      if (uniqueMentions.size >= mentionLimit || message.mentions.everyone) {
        await message.delete();
        await logAction(message, 'AutoMod | Mass Mention Removed', `Removed a mass-mention message from <@${message.author.id}> in <#${message.channelId}>. Unique user mentions: ${uniqueMentions.size}.`, settings);
        return;
      }
    }

    if (settings.inviteFilterEnabled && !trusted && INVITE_PATTERN.test(message.content) && canDelete) {
      await message.delete();
      try {
        await message.author.send({ embeds: [createEmbed({ title: 'AURORA | Invite Link Removed', description: `Your Discord invite link was removed in **${message.guild.name}** because invite links are filtered there.`, color: 0xFEE75C })] });
      } catch {}
      await logAction(message, 'AutoMod | Invite Removed', `Removed an invite link from <@${message.author.id}> in <#${message.channelId}>.`, settings);
      return;
    }

    if (settings.antiSpamEnabled && !trusted && canDelete) {
      const key = `${message.guild.id}:${message.author.id}`;
      const now = Date.now();
      const windowMs = Math.min(30, Math.max(2, Number(settings.antiSpamWindowSeconds) || DEFAULT_WINDOW_MS / 1000)) * 1000;
      const threshold = Math.min(20, Math.max(3, Number(settings.antiSpamThreshold) || DEFAULT_THRESHOLD));
      const recent = (windows.get(key) ?? []).filter((time) => now - time < windowMs);
      recent.push(now);
      windows.set(key, recent);
      if (recent.length >= threshold) {
        await message.delete();
        if (now - (alerts.get(key) ?? 0) >= ALERT_COOLDOWN_MS) {
          alerts.set(key, now);
          try {
            await message.author.send({ embeds: [createEmbed({ title: 'AURORA | Slow Down', description: `Your message rate in **${message.guild.name}** triggered the anti-spam filter. Please slow down.`, color: 0xFEE75C })] });
          } catch {}
          await logAction(message, 'AutoMod | Spam Detected', `Removed a rapid message from <@${message.author.id}> in <#${message.channelId}>. Threshold: ${threshold} messages / ${windowMs / 1000}s.`, settings);
        }
        return;
      }
    }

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
  } catch (error) {
    console.error(`AURORA AutoMod failed in guild ${message.guild.id}:`, error);
  }
}
