const cooldowns = new Map();

export function getCooldownRemaining(commandName, userId) {
  const expiresAt = cooldowns.get(commandName)?.get(userId);
  if (!expiresAt) return 0;
  const remaining = expiresAt - Date.now();
  if (remaining <= 0) {
    cooldowns.get(commandName).delete(userId);
    return 0;
  }
  return remaining;
}

export function applyCooldown(commandName, userId, durationSeconds) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return;
  let users = cooldowns.get(commandName);
  if (!users) {
    users = new Map();
    cooldowns.set(commandName, users);
  }
  users.set(userId, Date.now() + durationSeconds * 1000);
}
