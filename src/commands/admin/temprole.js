import { randomUUID } from 'node:crypto';
import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createTemporaryRole, getTemporaryRole, listTemporaryRoles, finishTemporaryRole } from '../../database/temporaryRoles.js';
import { scheduleTemporaryRole, cancelScheduledTemporaryRole } from '../../utils/temporaryRoles.js';

export const data = new SlashCommandBuilder()
  .setName('temprole')
  .setDescription('Assign roles that automatically expire.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addSubcommand((sub) => sub.setName('add').setDescription('Give a member a temporary role.')
    .addUserOption((option) => option.setName('user').setDescription('Member receiving the role.').setRequired(true))
    .addRoleOption((option) => option.setName('role').setDescription('Role to assign.').setRequired(true))
    .addStringOption((option) => option.setName('duration').setDescription('Duration: 10m, 2h, 3d (max 30 days).').setRequired(true).setMaxLength(12))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for the assignment.').setMaxLength(300)))
  .addSubcommand((sub) => sub.setName('list').setDescription('List active temporary roles in this server.'))
  .addSubcommand((sub) => sub.setName('remove').setDescription('End an active temporary role assignment early.')
    .addStringOption((option) => option.setName('id').setDescription('Assignment ID from /temprole list.').setRequired(true).setMaxLength(16)));

function parseDuration(value) {
  const match = /^(\d+)(m|h|d)$/i.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1]);
  const duration = amount * { m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2].toLowerCase()];
  return Number.isSafeInteger(duration) && duration >= 60_000 && duration <= 30 * 86_400_000 ? duration : null;
}

export async function execute(interaction, client) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Temporary roles can only be managed inside a server.', ephemeral: true });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) {
    await interaction.reply({ content: 'You need Manage Roles permission.', ephemeral: true });
    return;
  }
  const action = interaction.options.getSubcommand();
  if (action === 'remove') {
    const id = interaction.options.getString('id', true).trim();
    const record = await getTemporaryRole(id);
    if (!record || record.guildId !== interaction.guildId || record.status !== 'active') {
      await interaction.reply({ content: 'No active temporary role assignment was found with that ID in this server.', ephemeral: true });
      return;
    }
    const moderator = await interaction.guild.members.fetch(interaction.user.id);
    const role = await interaction.guild.roles.fetch(record.roleId).catch(() => null);
    const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
    if (role && (role.position >= moderator.roles.highest.position || role.position >= botMember.roles.highest.position)) {
      await interaction.reply({ content: 'Your highest role and my highest role must both be above the assigned role to remove it.', ephemeral: true });
      return;
    }
    await interaction.deferReply({ ephemeral: true });
    try {
      const member = await interaction.guild.members.fetch(record.userId).catch(() => null);
      if (member && role && member.roles.cache.has(role.id)) {
        await member.roles.remove(role, `Temporary role assignment ended by ${interaction.user.tag}`);
      }
      cancelScheduledTemporaryRole(record.id);
      await finishTemporaryRole(record.id, 'cancelled');
      await interaction.editReply(member && role
        ? `Temporary assignment \`\${record.id}\` ended. <@&\${record.roleId}> was removed from <@\${record.userId}> if it was still assigned.`
        : `Temporary assignment \`\${record.id}\` ended. The member or role no longer exists, so no role change was needed.`);
    } catch (error) {
      console.error(`Could not remove temporary role assignment (${record.id}):`, error);
      await interaction.editReply('I could not end that assignment. Check my permissions and role hierarchy; the expiry timer remains active.');
    }
    return;
  }
  if (action === 'list') {
    const records = await listTemporaryRoles(interaction.guildId);
    await interaction.reply({
      content: records.length
        ? records.slice(0, 20).map((item) => `• <@${item.userId}> — <@&${item.roleId}> — expires <t:${Math.floor(new Date(item.expiresAt).getTime() / 1000)}:R> — \`${item.id}\``).join('\n')
        : 'There are no active temporary role assignments.',
      ephemeral: true,
    });
    return;
  }

  const user = interaction.options.getUser('user', true);
  const role = interaction.options.getRole('role', true);
  const duration = parseDuration(interaction.options.getString('duration', true));
  if (!duration) {
    await interaction.reply({ content: 'Use a duration from 1 minute to 30 days, such as **10m**, **2h**, or **3d**.', ephemeral: true });
    return;
  }
  const [member, moderator] = await Promise.all([
    interaction.guild.members.fetch(user.id).catch(() => null),
    interaction.guild.members.fetch(interaction.user.id),
  ]);
  const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
  if (!member) {
    await interaction.reply({ content: 'That user is not a member of this server.', ephemeral: true });
    return;
  }
  if (role.id === interaction.guild.id || role.managed || role.position >= moderator.roles.highest.position) {
    await interaction.reply({ content: 'You cannot assign that role because it is managed or is at/above your highest role.', ephemeral: true });
    return;
  }
  if (role.position >= botMember.roles.highest.position || !botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await interaction.reply({ content: 'My highest role must be above the target role, and I need Manage Roles permission.', ephemeral: true });
    return;
  }
  if (member.roles.cache.has(role.id)) {
    await interaction.reply({ content: 'That member already has this role. Remove it first before creating a timed assignment.', ephemeral: true });
    return;
  }
  await interaction.deferReply({ ephemeral: true });
  let assigned = false;
  try {
    await member.roles.add(role, interaction.options.getString('reason') || `Temporary role assigned by ${interaction.user.tag}`);
    assigned = true;
    const record = {
      id: randomUUID().replaceAll('-', '').slice(0, 8),
      guildId: interaction.guildId,
      userId: user.id,
      roleId: role.id,
      moderatorId: interaction.user.id,
      reason: interaction.options.getString('reason') || 'No reason provided',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + duration).toISOString(),
      status: 'active',
    };
    const created = await createTemporaryRole(record);
    if (!created) {
      await member.roles.remove(role, 'Duplicate temporary role assignment prevented').catch(() => {});
      assigned = false;
      await interaction.editReply('An active temporary assignment already exists for this member and role. Use /temprole list, then /temprole remove if you need to replace it.');
      return;
    }
    await scheduleTemporaryRole(client, record);
    await interaction.editReply(`Assigned <@&${role.id}> to <@${user.id}> until <t:${Math.floor(new Date(record.expiresAt).getTime() / 1000)}:F>. Assignment ID: \`${record.id}\`.`);
  } catch (error) {
    if (assigned) await member.roles.remove(role, 'Temporary role record creation failed').catch(() => {});
    console.error('Temporary role assignment failed:', error);
    await interaction.editReply('I could not complete the temporary role assignment. Check my permissions and role hierarchy.');
  }
}
