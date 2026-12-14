import { createEmbed, THEME } from './embeds.js';

export function renderPollMessage(poll) {
  const votes = poll.votes ?? {};
  const counts = poll.options.map((_, index) => Object.values(votes).filter((vote) => vote === index).length);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const fields = poll.options.map((option, index) => {
    const percent = total ? Math.round(counts[index] / total * 100) : 0;
    const bar = '▰'.repeat(Math.round(percent / 10)) + '▱'.repeat(10 - Math.round(percent / 10));
    return { name: `${index + 1}. ${option}`, value: `${bar}  **${percent}%**  ·  ${counts[index]} vote(s)` };
  });
  return createEmbed({
    title: poll.ended ? 'Poll results' : 'Community poll',
    description: `**${poll.question}**\n\n${poll.ended ? 'Voting has closed.' : 'Choose an option below to cast your vote. Select your choice again to remove it.'}`,
    color: poll.ended ? THEME.muted : THEME.brand,
    fields,
    footer: `${total} votes • Poll ID ${poll.id}`,
    timestamp: new Date(poll.createdAt),
  });
}
