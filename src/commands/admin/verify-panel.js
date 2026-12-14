import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { getGuildSettings } from '../../database/guildSettings.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('verify-panel')
  .setDescription('Post the member verification panel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission to post the verification panel.', flags: MessageFlags.Ephemeral });
    return;
  }

  const settings = await getGuildSettings(interaction.guildId);
  if (!settings.verificationChannelId || !settings.verifiedRoleId) {
    await interaction.reply({
      content: 'Configure the verification channel and verified member role first with /setup.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const channel = await interaction.guild.channels.fetch(settings.verificationChannelId).catch(() => null);
  if (!channel?.isTextBased() || !channel.permissionsFor(interaction.guild.members.me)?.has(['ViewChannel', 'SendMessages'])) {
    await interaction.reply({ content: 'I cannot send messages in the configured verification channel.', flags: MessageFlags.Ephemeral });
    return;
  }

  await channel.send({
    embeds: [createEmbed({
      title: 'AURORA PRIME | Member Verification',
      description: 'Welcome. Press the button below to verify your membership and receive access to the server.',
      color: 0x5865F2,
    })],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('aurora_verify')
          .setLabel('Verify')
          .setStyle(ButtonStyle.Success),
      ),
    ],
  });

  await interaction.reply({
    content: `Verification panel posted in <#${channel.id}>.`,
    flags: MessageFlags.Ephemeral,
  });
}
