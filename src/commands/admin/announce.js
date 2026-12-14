import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('announce')
  .setDescription('Publish an announcement embed in a server channel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addChannelOption((option) => option.setName('channel').setDescription('Where to publish the announcement.')
    .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement).setRequired(true))
  .addStringOption((option) => option.setName('message').setDescription('Announcement text.')
    .setMinLength(1).setMaxLength(4000).setRequired(true))
  .addStringOption((option) => option.setName('title').setDescription('Optional announcement title.').setMaxLength(256))
  .addBooleanOption((option) => option.setName('everyone').setDescription('Mention @everyone (requires permission).'));

export async function execute(interaction) {
  if (!interaction.inGuild()) return interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({ content: 'You need Manage Server permission to publish announcements.', ephemeral: true });
  }

  const channel = interaction.options.getChannel('channel', true);
  const message = interaction.options.getString('message', true).trim();
  const title = interaction.options.getString('title');
  const everyone = interaction.options.getBoolean('everyone') ?? false;
  const botPermissions = channel.permissionsFor(interaction.guild.members.me);
  if (!botPermissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
    return interaction.reply({ content: 'I need View Channel, Send Messages, and Embed Links in the selected channel.', ephemeral: true });
  }
  if (everyone && (!interaction.memberPermissions.has(PermissionFlagsBits.MentionEveryone) || !botPermissions.has(PermissionFlagsBits.MentionEveryone))) {
    return interaction.reply({ content: 'Both you and I need Mention Everyone permission to use the @everyone option.', ephemeral: true });
  }

  const embed = createEmbed({
    title: title || 'Server Announcement',
    description: message,
    color: 0x5865F2,
  }).setAuthor({ name: interaction.guild.name, iconURL: interaction.guild.iconURL() ?? undefined });

  await channel.send({
    content: everyone ? '@everyone' : undefined,
    embeds: [embed],
    allowedMentions: everyone ? { parse: ['everyone'] } : { parse: [] },
  });

  await interaction.reply({ content: `Announcement published in <#${channel.id}>.`, ephemeral: true });
}
