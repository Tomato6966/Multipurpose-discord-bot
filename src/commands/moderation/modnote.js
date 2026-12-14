import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createModerationNote, deleteModerationNote, getModerationNotes } from '../../database/moderationNotes.js';
import { createEmbed } from '../../utils/embeds.js';
import { requireModerationContext } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('modnote')
  .setDescription('Create, view, or remove private staff notes about a member.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addSubcommand((sub) => sub.setName('add').setDescription('Add a staff-only note.')
    .addUserOption((option) => option.setName('user').setDescription('Member the note is about.').setRequired(true))
    .addStringOption((option) => option.setName('note').setDescription('Private staff note.').setMinLength(1).setMaxLength(1000).setRequired(true)))
  .addSubcommand((sub) => sub.setName('list').setDescription('View notes about a member.')
    .addUserOption((option) => option.setName('user').setDescription('Member whose notes to view.').setRequired(true)))
  .addSubcommand((sub) => sub.setName('remove').setDescription('Remove a note by its ID.')
    .addIntegerOption((option) => option.setName('note_id').setDescription('Note ID to remove.').setMinValue(1).setRequired(true)));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === 'add') {
    const user = interaction.options.getUser('user', true);
    const note = interaction.options.getString('note', true).trim();
    if (!note) return interaction.reply({ content: 'A note cannot be empty.', ephemeral: true });
    const record = await createModerationNote(interaction.guildId, {
      targetId: user.id, targetTag: user.tag, moderatorId: interaction.user.id, note,
    });
    return interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Staff Note Added',
        description: `Saved note **#${record.id}** for **${user.tag}**. Only staff with access to this command can view it.`,
        color: 0x5865F2,
      })],
      ephemeral: true,
    });
  }

  if (subcommand === 'list') {
    const user = interaction.options.getUser('user', true);
    const notes = await getModerationNotes(interaction.guildId, { targetId: user.id });
    if (!notes.length) return interaction.reply({ content: `No staff notes found for ${user.tag}.`, ephemeral: true });
    const description = notes.slice(0, 10).map((entry) => {
      const timestamp = Math.floor(new Date(entry.createdAt).getTime() / 1000);
      return `**Note #${entry.id}** · <t:${timestamp}:R>\nBy: <@${entry.moderatorId}>\n${entry.note}`;
    }).join('\n\n');
    return interaction.reply({
      embeds: [createEmbed({
        title: `AURORA | Staff Notes — ${user.tag}`,
        description: description.slice(0, 4000),
        color: 0x5865F2,
      })],
      allowedMentions: { parse: [] },
      ephemeral: true,
    });
  }

  const noteId = interaction.options.getInteger('note_id', true);
  const removed = await deleteModerationNote(interaction.guildId, noteId);
  if (!removed) return interaction.reply({ content: `Staff note #${noteId} was not found.`, ephemeral: true });
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Staff Note Removed',
      description: `Removed note **#${noteId}** for member ID ${removed.targetId}.`,
      color: 0x57F287,
    })],
    ephemeral: true,
  });
}
