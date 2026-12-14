import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';

const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;

export const data = new SlashCommandBuilder()
  .setName('purge')
  .setDescription('Delete recent and older messages from this channel.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
  .addIntegerOption((option) => option
    .setName('amount')
    .setDescription('Number of messages to remove (1–100).')
    .setMinValue(1)
    .setMaxValue(100)
    .setRequired(true));

export async function execute(interaction) {
  if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({
      embeds: [errorEmbed('You need Manage Messages permission to use this command.')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (!interaction.appPermissions?.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({
      embeds: [errorEmbed('AURORA needs Manage Messages permission in this channel.')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const channel = interaction.channel;
  if (!channel?.messages?.fetch || !channel.bulkDelete) {
    await interaction.reply({
      embeds: [errorEmbed('This channel does not support message purging.')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const amount = interaction.options.getInteger('amount', true);

  try {
    const messages = await channel.messages.fetch({ limit: amount });
    const cutoff = Date.now() - FOURTEEN_DAYS;
    const recent = messages.filter((message) => message.createdTimestamp > cutoff);
    const older = messages.filter((message) => message.createdTimestamp <= cutoff);

    let deletedCount = 0;
    let failedCount = 0;

    // Discord's bulk-delete endpoint requires at least two messages and rejects
    // messages older than 14 days. Delete eligible messages in bulk where possible.
    if (recent.size >= 2) {
      try {
        const deleted = await channel.bulkDelete(recent, true);
        deletedCount += deleted.size;
      } catch (error) {
        console.error('AURORA purge bulk-delete failed:', error);
        // Fall back to individual deletion if the bulk request fails.
        for (const message of recent.values()) {
          try {
            await message.delete();
            deletedCount += 1;
          } catch (deleteError) {
            failedCount += 1;
            console.error('AURORA purge individual delete failed:', deleteError);
          }
        }
      }
    } else {
      for (const message of recent.values()) {
        try {
          await message.delete();
          deletedCount += 1;
        } catch (error) {
          failedCount += 1;
          console.error('AURORA purge recent delete failed:', error);
        }
      }
    }

    // Older messages must be deleted one at a time. discord.js handles
    // Discord's REST rate limits while these requests are sent sequentially.
    for (const message of older.values()) {
      try {
        await message.delete();
        deletedCount += 1;
      } catch (error) {
        failedCount += 1;
        console.error('AURORA purge old-message delete failed:', error);
      }
    }

    const details = [
      `Deleted **${deletedCount}** message(s).`,
      older.size ? `Included **${older.size}** message(s) older than 14 days.` : null,
      failedCount ? `Could not delete **${failedCount}** message(s); check channel permissions and bot role access.` : null,
      messages.size < amount ? `Only **${messages.size}** message(s) were available in the recent channel history.` : null,
    ].filter(Boolean).join('\\n');

    await interaction.editReply({
      embeds: [createEmbed({
        title: 'Messages purged',
        description: details,
        color: failedCount ? 0xF0BD69 : 0x43C99A,
      })],
    });
  } catch (error) {
    console.error('AURORA purge command failed:', error);
    await interaction.editReply({
      embeds: [errorEmbed('Purge failed while reading or deleting channel messages. Check AURORA’s View Channel, Read Message History and Manage Messages permissions.')],
    });
  }
}
