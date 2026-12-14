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
  )
  .addSubcommand((subcommand) => subcommand.setName('message').setDescription('Set a custom goodbye message.')
    .addStringOption((option) => option.setName('text').setDescription('Use {user}, {username}, {server}, {memberCount}, and {userId}.').setRequired(true).setMinLength(5).setMaxLength(1000)))
  .addSubcommand((subcommand) => subcommand.setName('reset-message').setDescription('Restore the default goodbye message.'));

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

  if (action === 'message') {
    const message = interaction.options.getString('text', true);
    await updateGuildSetting(interaction.guildId, 'goodbyeMessage', message);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Goodbye Message Updated',
        description: message
          .replaceAll('{user}', interaction.user.toString())
          .replaceAll('{username}', interaction.user.username)
          .replaceAll('{server}', interaction.guild.name)
          .replaceAll('{memberCount}', String(Math.max(0, interaction.guild.memberCount - 1)))
          .replaceAll('{userId}', interaction.user.id),
      })],
      ephemeral: true,
    });
    return;
  }

  if (action === 'reset-message') {
    await updateGuildSetting(interaction.guildId, 'goodbyeMessage', null);
    await interaction.reply({ content: 'The default goodbye message has been restored.', ephemeral: true });
    return;
  }

  const settings = await getGuildSettings(interaction.guildId);
  if (action === 'preview') {
    const template = settings.goodbyeMessage || '**{username}** has left **{server}**.';
    const preview = template
      .replaceAll('{user}', interaction.user.toString())
      .replaceAll('{username}', interaction.user.username)
      .replaceAll('{server}', interaction.guild.name)
      .replaceAll('{memberCount}', String(Math.max(0, interaction.guild.memberCount - 1)))
      .replaceAll('{userId}', interaction.user.id);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Goodbye Preview',
        description: preview,
        color: 0xED4245,
      }).setThumbnail(interaction.user.displayAvatarURL({ size: 256 }))],
      ephemeral: true,
      allowedMentions: { parse: [] },
    });
    return;
  }
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Goodbye Configuration',
      description: `**Status:** ${settings.goodbyeChannelId ? 'Enabled' : 'Disabled'}\n**Channel:** ${settings.goodbyeChannelId ? `<#${settings.goodbyeChannelId}>` : 'Not configured'}\n**Message:**\n${settings.goodbyeMessage || 'Default goodbye message'}`,
    })],
    flags: MessageFlags.Ephemeral,
  });
}
