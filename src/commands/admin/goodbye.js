import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../../database/guildSettings.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('goodbye')
  .setDescription('Configure automatic member departure messages.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) =>
    subcommand
      .setName('set')
      .setDescription('Set the channel for goodbye messages.')
      .addChannelOption((option) =>
        option
          .setName('channel')
          .setDescription('Text channel where goodbye messages will be sent')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
          .setRequired(true),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand.setName('disable').setDescription('Disable automatic goodbye messages.'),
  )
  .addSubcommand((subcommand) =>
    subcommand.setName('status').setDescription('Show the current goodbye configuration.'),
  );

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission to configure goodbye messages.', flags: MessageFlags.Ephemeral });
    return;
  }

  const action = interaction.options.getSubcommand();

  if (action === 'set') {
    const channel = interaction.options.getChannel('channel', true);
    const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
    const permissions = channel.permissionsFor(botMember);
    if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
      await interaction.reply({
        content: 'I need View Channel, Send Messages, and Embed Links permissions in that channel.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await updateGuildSetting(interaction.guildId, 'goodbyeChannelId', channel.id);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Goodbye Messages Enabled',
        description: `Member departure messages will be sent in <#${channel.id}>.`,
        color: 0x57F287,
      })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (action === 'disable') {
    await updateGuildSetting(interaction.guildId, 'goodbyeChannelId', null);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Goodbye Messages Disabled',
        description: 'Automatic member departure messages are now disabled.',
        color: 0xFEE75C,
      })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const settings = await getGuildSettings(interaction.guildId);
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Goodbye Configuration',
      description: settings.goodbyeChannelId
        ? `Status: **Enabled**\nChannel: <#${settings.goodbyeChannelId}>`
        : 'Status: **Disabled**',
    })],
    flags: MessageFlags.Ephemeral,
  });
}
