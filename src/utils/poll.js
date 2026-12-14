import { EmbedBuilder } from 'discord.js';
import { config } from '../config.js';

export function renderPollMessage(poll) {
  const counts = poll.options.map((_, index) => Object.values(poll.votes).filter((vote) => vote === index).length);
  const total = counts.reduce((sum, count) => sum + count, 0);
  return new EmbedBuilder()
    .setColor(poll.ended ? 0x747F8D : config.embedColor)
    .setTitle('AURORA | Community Poll')
    .setDescription(`**${poll.question}**\n\n${poll.ended ? 'Voting has ended.' : 'Select an option below to vote. Select your current choice again to remove your vote.'}`)
    .addFields(poll.options.map((option, index) => ({
      name: `${index + 1}. ${option}`,
      value: `**${counts[index]} vote(s)** · ${total ? Math.round(counts[index] / total * 100) : 0}%`,
    })))
    .setFooter({ text: `${total} vote(s) · Poll ID: ${poll.id}` })
    .setTimestamp(new Date(poll.createdAt));
}
