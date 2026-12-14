import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { closePoll } from '../../database/polls.js';
import { renderPollMessage } from '../../utils/poll.js';

export const data = new SlashCommandBuilder()
  .setName('poll-end')
  .setDescription('End a poll you created, or any poll if you manage messages.')
  .addStringOption((option) => option.setName('poll_id').setDescription('The poll ID shown in the poll footer.').setRequired(true).setMinLength(12).setMaxLength(12));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
    return;
  }

  const pollId = interaction.options.getString('poll_id');
  const { getPoll } = await import('../../database/polls.js');
  const existing = await getPoll(pollId);
  if (!existing || existing.guildId !== interaction.guildId) {
    await interaction.reply({ content: 'That poll could not be found in this server.', ephemeral: true });
    return;
  }
  if (existing.ended) {
    await interaction.reply({ content: 'That poll has already ended.', ephemeral: true });
    return;
  }

  const canManage = interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages);
  if (existing.creatorId !== interaction.user.id && !canManage) {
    await interaction.reply({ content: 'Only the poll creator or a member with Manage Messages can end this poll.', ephemeral: true });
    return;
  }

  const poll = await closePoll(pollId);
  const channel = await interaction.guild.channels.fetch(poll.channelId).catch(() => null);
  const message = await channel?.messages?.fetch(poll.messageId).catch(() => null);
  if (!message) {
    await interaction.reply({ content: 'Poll data was closed, but its message could not be found.', ephemeral: true });
    return;
  }

  await message.edit({ embeds: [renderPollMessage(poll)], components: [] });
  await interaction.reply({ content: 'Poll ended. Final results are now displayed.', ephemeral: true });
}
