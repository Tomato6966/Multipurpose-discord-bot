import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('unlock')
  .setDescription('Restore @everyone message access in a text channel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
  .addChannelOption((option) => option.setName('channel').setDescription('Channel to unlock; defaults to this channel.').addChannelTypes(ChannelType.GuildText).setRequired(false));

export async function execute(interaction) {
  if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ embeds: [errorEmbed('You need Manage Channels permission.')], flags: MessageFlags.Ephemeral });
    return;
  }
  const channel = interaction.options.getChannel('channel') ?? interaction.channel;
  if (!channel?.isTextBased() || !channel.permissionOverwrites) {
    await interaction.reply({ embeds: [errorEmbed('Choose a supported text channel.')], flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.appPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ embeds: [errorEmbed('AURORA needs Manage Channels permission.')], flags: MessageFlags.Ephemeral });
    return;
  }
  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null }, { reason: 'Channel unlocked by moderator' });
  await interaction.reply({ embeds: [createEmbed({ title: 'Channel unlocked', description: `<#${channel.id}> is now unlocked.`, color: 0x43C99A })] });
}
