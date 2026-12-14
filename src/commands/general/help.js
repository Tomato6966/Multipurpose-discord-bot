import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Explore AURORA commands and features.');

const groups = [
  { name: 'Getting started', commands: ['help', 'about', 'ping', 'setup', 'config'] },
  { name: 'Moderation', commands: ['warn', 'warnings', 'unwarn', 'ban', 'unban', 'kick', 'timeout', 'untimeout', 'softban', 'purge', 'lock', 'unlock', 'slowmode', 'case', 'modnote', 'modstats', 'role', 'nickname'] },
  { name: 'Server management', commands: ['automod', 'autorole', 'welcome', 'goodbye', 'verify-panel', 'announce', 'scheduleannounce', 'temprole', 'levels'] },
  { name: 'Community', commands: ['ticket', 'poll', 'poll-end', 'polls', 'suggest', 'suggestions', 'giveaway', 'remind', 'afk', 'rank', 'leaderboard'] },
  { name: 'Information', commands: ['serverinfo', 'userinfo', 'avatar', 'membercount', 'channelinfo', 'roleinfo', 'permissions', 'owner'] },
];

export async function execute(interaction, client) {
  const available = new Set(client.commands.keys());
  const fields = groups.map((group) => {
    const commands = group.commands.filter((name) => available.has(name));
    return commands.length ? {
      name: group.name,
      value: commands.map((name) => `\`/${name}\``).join('  ·  '),
      inline: false,
    } : null;
  }).filter(Boolean);
  const grouped = new Set(groups.flatMap((group) => group.commands));
  const other = [...available].filter((name) => !grouped.has(name)).sort();
  if (other.length) fields.push({ name: 'More', value: other.map((name) => `\`/${name}\``).join('  ·  ') });
  const embed = createEmbed({
    title: 'Command directory',
    description: 'AURORA PRIME brings moderation, server management and community tools together. Select a command below to get started.',
    fields,
    footer: `${available.size} commands available • Use /command for details`,
  });
  await interaction.reply({ embeds: [embed], ephemeral: true });
}
