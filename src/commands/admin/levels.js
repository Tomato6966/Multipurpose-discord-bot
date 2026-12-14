import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../../database/guildSettings.js';

export const data = new SlashCommandBuilder()
  .setName('levels')
  .setDescription('Configure the server leveling system.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((command) => command.setName('enable').setDescription('Enable XP and level-up announcements.'))
  .addSubcommand((command) => command.setName('disable').setDescription('Disable XP earning and announcements.'))
  .addSubcommand((command) => command.setName('status').setDescription('View the current leveling configuration.'))
  .addSubcommand((command) => command.setName('configure').setDescription('Configure XP cooldown and reward range.')
    .addIntegerOption((o) => o.setName('cooldown').setDescription('Seconds between XP rewards (5–3600).').setMinValue(5).setMaxValue(3600).setRequired(true))
    .addIntegerOption((o) => o.setName('min_xp').setDescription('Minimum XP per eligible message (1–100).').setMinValue(1).setMaxValue(100).setRequired(true))
    .addIntegerOption((o) => o.setName('max_xp').setDescription('Maximum XP per eligible message (1–100).').setMinValue(1).setMaxValue(100).setRequired(true)))
  .addSubcommand((command) => command.setName('reward-add').setDescription('Assign a role when a member reaches a level.')
    .addIntegerOption((o) => o.setName('level').setDescription('Required level').setMinValue(1).setMaxValue(500).setRequired(true))
    .addRoleOption((o) => o.setName('role').setDescription('Reward role').setRequired(true)))
  .addSubcommand((command) => command.setName('reward-remove').setDescription('Remove a level reward.')
    .addIntegerOption((o) => o.setName('level').setDescription('Reward level').setMinValue(1).setMaxValue(500).setRequired(true)))
  .addSubcommand((command) => command.setName('rewards').setDescription('List configured level rewards.'));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission.', ephemeral: true });
    return;
  }
  const action = interaction.options.getSubcommand();
  const settings = await getGuildSettings(interaction.guildId);

  if (action === 'status') {
    await interaction.reply({ content: `Leveling is **${settings.levelsEnabled ? 'enabled' : 'disabled'}**. XP: **${settings.levelMinXp}–${settings.levelMaxXp}** per eligible message, cooldown **${settings.levelCooldownSeconds}s**. Configured role rewards: **${Object.keys(settings.levelRewards).length}**.`, ephemeral: true });
    return;
  }
  if (action === 'configure') {
    const cooldown = interaction.options.getInteger('cooldown', true);
    const minXp = interaction.options.getInteger('min_xp', true);
    const maxXp = interaction.options.getInteger('max_xp', true);
    if (minXp > maxXp) {
      await interaction.reply({ content: 'Minimum XP cannot be greater than maximum XP.', ephemeral: true });
      return;
    }
    await Promise.all([
      updateGuildSetting(interaction.guildId, 'levelCooldownSeconds', cooldown),
      updateGuildSetting(interaction.guildId, 'levelMinXp', minXp),
      updateGuildSetting(interaction.guildId, 'levelMaxXp', maxXp),
    ]);
    await interaction.reply({ content: `XP configuration saved: **${minXp}–${maxXp} XP** every **${cooldown} seconds**.`, ephemeral: true });
    return;
  }
  if (action === 'rewards') {
    const entries = Object.entries(settings.levelRewards).sort((a, b) => Number(a[0]) - Number(b[0]));
    await interaction.reply({
      content: entries.length ? entries.map(([level, roleId]) => `Level **${level}** → <@&${roleId}>`).join('\n') : 'No level rewards configured.',
      ephemeral: true,
    });
    return;
  }
  if (action === 'reward-add') {
    const level = interaction.options.getInteger('level', true);
    const role = interaction.options.getRole('role', true);
    const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
    if (role.id === interaction.guild.id || role.managed || role.position >= botMember.roles.highest.position || !botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      await interaction.reply({ content: 'I cannot assign that role. Check that it is not managed and is below my highest role, and that I have Manage Roles.', ephemeral: true });
      return;
    }
    const rewards = { ...settings.levelRewards, [level]: role.id };
    await updateGuildSetting(interaction.guildId, 'levelRewards', rewards);
    await interaction.reply({ content: `Level **${level}** reward set to <@&${role.id}>. Members reaching this level from now on will receive it.`, ephemeral: true });
    return;
  }
  if (action === 'reward-remove') {
    const level = interaction.options.getInteger('level', true);
    if (!Object.hasOwn(settings.levelRewards, String(level))) {
      await interaction.reply({ content: `No reward is configured for level **${level}**.`, ephemeral: true });
      return;
    }
    const rewards = { ...settings.levelRewards };
    delete rewards[level];
    await updateGuildSetting(interaction.guildId, 'levelRewards', rewards);
    await interaction.reply({ content: `Removed the reward for level **${level}**.`, ephemeral: true });
    return;
  }
  const enabled = action === 'enable';
  await updateGuildSetting(interaction.guildId, 'levelsEnabled', enabled);
  await interaction.reply({ content: `The leveling system has been **${enabled ? 'enabled' : 'disabled'}**.`, ephemeral: true });
}
