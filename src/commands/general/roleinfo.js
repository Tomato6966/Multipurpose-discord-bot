import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('roleinfo')
  .setDescription('View details about a server role.')
  .addRoleOption((option) => option.setName('role').setDescription('Role to inspect.').setRequired(true));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'This command can only be used inside a server.', ephemeral: true });
    return;
  }

  const role = interaction.options.getRole('role', true);
  const permissions = role.permissions.toArray();
  const fields = [
    { name: 'Role ID', value: role.id, inline: true },
    { name: 'Color', value: role.hexColor.toUpperCase(), inline: true },
    { name: 'Position', value: String(role.position), inline: true },
    { name: 'Members', value: String(role.members.size), inline: true },
    { name: 'Mentionable', value: role.mentionable ? 'Yes' : 'No', inline: true },
    { name: 'Hoisted', value: role.hoist ? 'Yes' : 'No', inline: true },
    { name: `Permissions (${permissions.length})`, value: permissions.length ? permissions.slice(0, 30).map((permission) => `\`${permission}\``).join(', ').slice(0, 1024) : 'No special permissions.' },
    { name: 'Created', value: `<t:${Math.floor(role.createdTimestamp / 1000)}:F>` },
  ];

  const embed = createEmbed({
    title: `AURORA | Role Information`,
    description: `<@&${role.id}>`,
    fields,
    color: role.color || undefined,
  });
  await interaction.reply({ embeds: [embed] });
}
