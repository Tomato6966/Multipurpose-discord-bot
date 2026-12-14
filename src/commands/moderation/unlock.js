import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('unlock')
  .setDescription('Restore @everyone message access in a text channel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
  .addChannelOption((option) => option.setName('channel').setDescription('Channel to unlock; defaults to this channel.').addChannelTypes(ChannelType.GuildText).setRequired(false));

export async function execute(interaction) {
  if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ content: 'You need Manage Channels permission.', flags: MessageFlags.Ephemeral });
    return;
  }
  const channel = interaction.options.getChannel('channel') ?? interaction.channel;
  if (!channel?.isTextBased() || !channel.permissionOverwrites) {
    await interaction.reply({ content: 'Choose a supported text channel.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.appPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ content: 'I need Manage Channels permission.', flags: MessageFlags.Ephemeral });
    return;
  }
  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null }, { reason: 'Channel unlocked by moderator' });
  await interaction.reply({ embeds: [createEmbed({ title: 'AURORA | Channel Unlocked', description: ` <#${channel.id}> is now unlocked.`, color: 0x57F287 })] });
}
