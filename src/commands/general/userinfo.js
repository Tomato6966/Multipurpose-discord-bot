import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('userinfo')
  .setDescription('View information about a user or server member.')
  .addUserOption((option) => option.setName('user').setDescription('User to inspect (defaults to you).'));

export async function execute(interaction) {
  const user = interaction.options.getUser('user') ?? interaction.user;
  const member = interaction.inGuild()
    ? await interaction.guild.members.fetch(user.id).catch(() => null)
    : null;

  const created = Math.floor(user.createdTimestamp / 1000);
  const fields = [
    { name: 'User ID', value: user.id, inline: true },
    { name: 'Account created', value: `<t:${created}:D>\n<t:${created}:R>`, inline: true },
    { name: 'Bot account', value: user.bot ? 'Yes' : 'No', inline: true },
  ];

  if (member) {
    const joined = Math.floor(member.joinedTimestamp / 1000);
    const roles = member.roles.cache
      .filter((role) => role.id !== interaction.guild.id)
      .sort((a, b) => b.position - a.position)
      .map((role) => `<@&${role.id}>`);
    fields.push(
      { name: 'Joined server', value: `<t:${joined}:D>\n<t:${joined}:R>`, inline: true },
      { name: 'Nickname', value: member.nickname ?? 'None', inline: true },
      { name: `Roles (${roles.length})`, value: roles.slice(0, 20).join(', ') || 'None' },
    );
    if (member.communicationDisabledUntilTimestamp) {
      fields.push({ name: 'Timeout ends', value: `<t:${Math.floor(member.communicationDisabledUntilTimestamp / 1000)}:F>`, inline: true });
    }
  } else if (interaction.inGuild()) {
    fields.push({ name: 'Server membership', value: 'This user is not a current member of this server.' });
  }

  const embed = createEmbed({
    title: `AURORA | User Information`,
    description: `**${user.tag}**`,
    fields,
    color: 0x5865F2,
  }).setThumbnail(user.displayAvatarURL({ size: 256 }));

  const banner = user.bannerURL?.({ size: 1024 });
  if (banner) embed.setImage(banner);

  await interaction.reply({
    embeds: [embed],
    allowedMentions: { parse: [] },
  });
}
