import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { getGuildSettings } from '../../database/guildSettings.js';
import { createEmbed, errorEmbed, successEmbed, THEME } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('verify-panel')
  .setDescription('Post the member verification panel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ embeds: [errorEmbed('Run this command inside a server.')], flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ embeds: [errorEmbed('Manage Server permission is required to post the verification panel.')], flags: MessageFlags.Ephemeral });
    return;
  }

  const settings = await getGuildSettings(interaction.guildId);
  if (!settings.verificationChannelId || !settings.verifiedRoleId) {
    await interaction.reply({ embeds: [errorEmbed('Set the verification channel and verified-member role in /setup first.')], flags: MessageFlags.Ephemeral });
    return;
  }

  const channel = await interaction.guild.channels.fetch(settings.verificationChannelId).catch(() => null);
  if (!channel?.isTextBased() || !channel.isSendable()) {
    await interaction.reply({ embeds: [errorEmbed('The configured verification channel is unavailable or cannot receive messages.')], flags: MessageFlags.Ephemeral });
    return;
  }

  await channel.send({
    embeds: [createEmbed({
      title: 'Verify Your Membership',
      description: 'Complete verification to receive your member role and unlock server access.',
      color: THEME.brand,
      fields: [{ name: 'Next step', value: 'Select **Verify** below. Your role will be assigned automatically.' }],
    })],
    components: [new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('aurora_verify').setLabel('Verify').setStyle(ButtonStyle.Success),
    )],
  });

  await interaction.reply({
    embeds: [successEmbed(`Verification panel posted in <#${channel.id}>.`, 'Panel published')],
    flags: MessageFlags.Ephemeral,
  });
}
