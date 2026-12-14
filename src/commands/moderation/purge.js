import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('purge')
  .setDescription('Bulk-delete recent messages from this channel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
  .addIntegerOption((option) => option.setName('amount').setDescription('Number of messages to delete (1–100).').setMinValue(1).setMaxValue(100).setRequired(true));

export async function execute(interaction) {
  if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({ content: 'You need Manage Messages permission to use this command.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.appPermissions?.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({ content: 'I need Manage Messages permission in this channel.', flags: MessageFlags.Ephemeral });
    return;
  }

  const amount = interaction.options.getInteger('amount', true);
  const deleted = await interaction.channel.bulkDelete(amount, true);
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Messages Purged',
      description: `Deleted **${deleted.size}** recent message(s). Messages older than 14 days cannot be bulk-deleted.`,
      color: 0x57F287,
    })],
    flags: MessageFlags.Ephemeral,
  });
}
