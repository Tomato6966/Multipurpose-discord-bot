import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('permissions')
  .setDescription('Inspect a member effective permissions in a channel.')
  .addUserOption((option) => option.setName('user').setDescription('Member to inspect.').setRequired(true))
  .addChannelOption((option) => option.setName('channel').setDescription('Channel to inspect (defaults to this channel).'));

const labels = {
  Administrator: 'Administrator',
  ManageGuild: 'Manage Server',
  ManageChannels: 'Manage Channels',
  ManageRoles: 'Manage Roles',
  ManageMessages: 'Manage Messages',
  ModerateMembers: 'Timeout Members',
  KickMembers: 'Kick Members',
  BanMembers: 'Ban Members',
  MentionEveryone: 'Mention Everyone',
  ViewAuditLog: 'View Audit Log',
  ManageWebhooks: 'Manage Webhooks',
  ManageNicknames: 'Manage Nicknames',
  SendMessages: 'Send Messages',
  EmbedLinks: 'Embed Links',
  AttachFiles: 'Attach Files',
  ReadMessageHistory: 'Read Message History',
  Connect: 'Connect to Voice',
  Speak: 'Speak',
};

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'This command can only be used inside a server.', ephemeral: true });
    return;
  }

  const user = interaction.options.getUser('user', true);
  const channel = interaction.options.getChannel('channel') ?? interaction.channel;
  const member = await interaction.guild.members.fetch(user.id).catch(() => null);
  if (!member) {
    await interaction.reply({ content: 'That user is not a member of this server.', ephemeral: true });
    return;
  }

  const permissions = channel.permissionsFor(member);
  if (!permissions) {
    await interaction.reply({ content: 'I could not calculate permissions for that channel.', ephemeral: true });
    return;
  }

  const granted = permissions.toArray();
  const selected = Object.entries(labels)
    .map(([key, label]) => [key, label, PermissionFlagsBits[key]])
    .filter(([key, label, flag]) => flag !== undefined)
    .map(([key, label, flag]) => `${permissions.has(flag) ? '✓' : '✕'} ${label}`);

  const embed = createEmbed({
    title: 'AURORA | Effective Permissions',
    description: `**Member:** <@${user.id}>\n**Channel:** <#${channel.id}>\n**Granted permissions:** ${granted.length}`,
    fields: [{ name: 'Permission overview', value: selected.join('\n').slice(0, 1024) }],
  });
  await interaction.reply({ embeds: [embed], ephemeral: true });
}
