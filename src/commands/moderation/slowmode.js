import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('slowmode')
  .setDescription('Set the message slowmode for a text channel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
  .addIntegerOption((option) => option.setName('seconds').setDescription('Delay in seconds (0 disables slowmode).').setMinValue(0).setMaxValue(21600).setRequired(true))
  .addChannelOption((option) => option.setName('channel').setDescription('Channel to update; defaults to this channel.').addChannelTypes(ChannelType.GuildText).setRequired(false));

export async function execute(interaction) {
  if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ content: 'You need Manage Channels permission.', flags: MessageFlags.Ephemeral });
    return;
  }
  const channel = interaction.options.getChannel('channel') ?? interaction.channel;
  if (!channel?.setRateLimitPerUser) {
    await interaction.reply({ content: 'Choose a supported text channel.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.appPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ content: 'I need Manage Channels permission.', flags: MessageFlags.Ephemeral });
    return;
  }
  const seconds = interaction.options.getInteger('seconds', true);
  await channel.setRateLimitPerUser(seconds, 'Slowmode changed by moderator');
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Slowmode Updated',
      description: seconds === 0 ? `Slowmode disabled in <#${channel.id}>.` : `Slowmode set to **${seconds} seconds** in <#${channel.id}>.`,
      color: 0x57F287,
    })],
  });
}
