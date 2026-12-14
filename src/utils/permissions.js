import { PermissionFlagsBits } from 'discord.js';
import { config } from '../config.js';

export function isOwner(userId) {
  return Boolean(config.ownerId && userId === config.ownerId);
}

export function checkUserPermissions(interaction, permissions = []) {
  if (!interaction.inGuild()) return { allowed: false, missing: permissions };
  const missing = permissions.filter((permission) => !interaction.memberPermissions?.has(permission));
  return { allowed: missing.length === 0, missing };
}

export function checkBotPermissions(interaction, permissions = []) {
  if (!interaction.inGuild()) return { allowed: false, missing: permissions };
  const missing = permissions.filter((permission) => !interaction.appPermissions?.has(permission));
  return { allowed: missing.length === 0, missing };
}

export function permissionNames(permissions = []) {
  const names = new Map([
    [PermissionFlagsBits.Administrator, 'Administrator'],
    [PermissionFlagsBits.ManageGuild, 'Manage Server'],
    [PermissionFlagsBits.ManageChannels, 'Manage Channels'],
    [PermissionFlagsBits.ManageMessages, 'Manage Messages'],
    [PermissionFlagsBits.ManageRoles, 'Manage Roles'],
    [PermissionFlagsBits.KickMembers, 'Kick Members'],
    [PermissionFlagsBits.BanMembers, 'Ban Members'],
    [PermissionFlagsBits.ModerateMembers, 'Timeout Members'],
    [PermissionFlagsBits.ViewChannel, 'View Channel'],
    [PermissionFlagsBits.SendMessages, 'Send Messages'],
    [PermissionFlagsBits.Connect, 'Connect'],
    [PermissionFlagsBits.Speak, 'Speak'],
  ]);
  return permissions.map((permission) => names.get(permission) ?? String(permission));
}
