import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.resolve(root, '../../data');
const dataFile = path.join(dataDirectory, 'guild-settings.json');
let cache;
let writeQueue = Promise.resolve();

const defaults = Object.freeze({
  welcomeChannelId: null,
  welcomeMessage: null,
  goodbyeChannelId: null,
  goodbyeMessage: null,
  modLogChannelId: null,
  logChannelId: null,
  verificationChannelId: null,
  suggestionChannelId: null,
  verifiedRoleId: null,
  autoRoleId: null,
  inviteFilterEnabled: false,
  antiSpamEnabled: false,
  linkFilterEnabled: false,
  mentionSpamEnabled: false,
  allowedLinkDomains: [],
  antiSpamThreshold: 5,
  antiSpamWindowSeconds: 5,
  mentionSpamLimit: 5,
  autoModExcludedChannelIds: [],
  autoModExcludedRoleIds: [],
  levelsEnabled: false,
  levelCooldownSeconds: 60,
  levelMinXp: 15,
  levelMaxXp: 25,
  levelRewards: {},
});

async function loadStore() {
  if (cache) return cache;
  await mkdir(dataDirectory, { recursive: true });
  try {
    const parsed = JSON.parse(await readFile(dataFile, 'utf8'));
    cache = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    cache = {};
  }
  return cache;
}
async function persist() {
  const snapshot = JSON.stringify(cache, null, 2);
  writeQueue = writeQueue.then(async () => {
    const temporary = `${dataFile}.tmp`;
    await writeFile(temporary, snapshot, 'utf8');
    await rename(temporary, dataFile);
  });
  return writeQueue;
}
export async function getGuildSettings(guildId) {
  const store = await loadStore();
  const current = store[guildId] ?? {};
  return { ...defaults, ...current, levelRewards: { ...(current.levelRewards ?? {}) }, allowedLinkDomains: [...(current.allowedLinkDomains ?? [])], autoModExcludedChannelIds: [...(current.autoModExcludedChannelIds ?? [])], autoModExcludedRoleIds: [...(current.autoModExcludedRoleIds ?? [])] };
}
export async function updateGuildSetting(guildId, key, value) {
  if (!Object.hasOwn(defaults, key)) throw new TypeError(`Unsupported guild setting: ${key}`);
  const store = await loadStore();
  const current = store[guildId] ?? {};
  store[guildId] = { ...defaults, ...current, [key]: value, updatedAt: new Date().toISOString() };
  await persist();
  return { ...store[guildId], levelRewards: { ...(store[guildId].levelRewards ?? {}) }, allowedLinkDomains: [...(store[guildId].allowedLinkDomains ?? [])], autoModExcludedChannelIds: [...(store[guildId].autoModExcludedChannelIds ?? [])], autoModExcludedRoleIds: [...(store[guildId].autoModExcludedRoleIds ?? [])] };
}
export async function resetGuildSetting(guildId, key) {
  if (!Object.hasOwn(defaults, key)) throw new TypeError(`Unsupported guild setting: ${key}`);
  const store = await loadStore();
  const current = store[guildId] ?? {};
  store[guildId] = { ...defaults, ...current, [key]: defaults[key], updatedAt: new Date().toISOString() };
  await persist();
  return { ...store[guildId], levelRewards: { ...(store[guildId].levelRewards ?? {}) }, allowedLinkDomains: [...(store[guildId].allowedLinkDomains ?? [])], autoModExcludedChannelIds: [...(store[guildId].autoModExcludedChannelIds ?? [])], autoModExcludedRoleIds: [...(store[guildId].autoModExcludedRoleIds ?? [])] };
}
export const GUILD_SETTING_DEFAULTS = defaults;
