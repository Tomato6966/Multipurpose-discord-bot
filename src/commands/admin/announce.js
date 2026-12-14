import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed, errorEmbed, successEmbed, THEME } from '../../utils/embeds.js';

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
  if (!interaction.inGuild()) {
    await interaction.reply({ embeds: [errorEmbed('Run this command inside a server.')], flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ embeds: [errorEmbed('Manage Server permission is required to publish announcements.')], flags: MessageFlags.Ephemeral });
    return;
  }

  const channel = interaction.options.getChannel('channel', true);
  const message = interaction.options.getString('message', true).trim();
  const title = interaction.options.getString('title');
  const everyone = interaction.options.getBoolean('everyone') ?? false;
  const botPermissions = channel.permissionsFor(interaction.guild.members.me);

  if (!botPermissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
    await interaction.reply({ embeds: [errorEmbed('I need View Channel, Send Messages, and Embed Links in the selected channel.')], flags: MessageFlags.Ephemeral });
    return;
  }
  if (everyone && (!interaction.memberPermissions.has(PermissionFlagsBits.MentionEveryone) || !botPermissions.has(PermissionFlagsBits.MentionEveryone))) {
    await interaction.reply({ embeds: [errorEmbed('Both you and AURORA need Mention Everyone permission to use the @everyone option.')], flags: MessageFlags.Ephemeral });
    return;
  }

  const embed = createEmbed({
    title: title || 'Server Announcement',
    description: message,
    color: THEME.brand,
    footer: `Published by ${interaction.user.tag}`,
  }).setAuthor({ name: interaction.guild.name, iconURL: interaction.guild.iconURL() ?? undefined });

  await channel.send({
    content: everyone ? '@everyone' : undefined,
    embeds: [embed],
    allowedMentions: everyone ? { parse: ['everyone'] } : { parse: [] },
  });

  await interaction.reply({
    embeds: [successEmbed(`Announcement published in <#${channel.id}>.`, 'Announcement published')],
    flags: MessageFlags.Ephemeral,
  });
}
