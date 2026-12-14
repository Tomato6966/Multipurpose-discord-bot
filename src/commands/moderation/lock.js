import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('lock')
  .setDescription('Prevent @everyone from sending messages in a text channel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
  .addChannelOption((option) => option.setName('channel').setDescription('Channel to lock; defaults to this channel.').addChannelTypes(ChannelType.GuildText).setRequired(false))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for locking.').setMaxLength(300).setRequired(false));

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
  const reason = interaction.options.getString('reason') || 'Channel locked by moderator';
  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }, { reason });
  await interaction.reply({ embeds: [createEmbed({ title: 'Channel locked', description: `<#${channel.id}> is now locked.\n\n**Reason**\n${reason}`, color: 0xF0788C })] });
}
