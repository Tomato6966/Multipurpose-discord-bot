import { listActiveReminders, completeReminder } from '../database/reminders.js';

const timers = new Map();

async function deliverReminder(client, reminder) {
  const channel = await client.channels.fetch(reminder.channelId).catch(() => null);
  if (!channel?.isTextBased() || !channel.isSendable()) {
    await completeReminder(reminder.id, 'failed');
    return;
  }
  const sent = await channel.send({
    content: `<@\${reminder.userId}> reminder: **\${reminder.message}**`,
    allowedMentions: { users: [reminder.userId] },
  }).catch((error) => {
    console.error(`Reminder delivery failed (\${reminder.id}):`, error);
    return null;
  });
  await completeReminder(reminder.id, sent ? 'sent' : 'failed');
}

export async function scheduleReminder(client, reminder) {
  const previous = timers.get(reminder.id);
  if (previous) clearTimeout(previous);
  const remaining = new Date(reminder.dueAt).getTime() - Date.now();
  if (remaining <= 0) {
    timers.delete(reminder.id);
    await deliverReminder(client, reminder);
    return;
  }
  const timer = setTimeout(() => {
    timers.delete(reminder.id);
    deliverReminder(client, reminder).catch((error) => console.error('Reminder scheduler failed:', error));
  }, Math.min(remaining, 2_147_000_000));
  timer.unref?.();
  timers.set(reminder.id, timer);
}

export function cancelScheduledReminder(id) {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
}

export async function restoreReminders(client) {
  const reminders = await listActiveReminders();
  for (const reminder of reminders) await scheduleReminder(client, reminder);
  console.log(`Restored ${reminders.length} active reminder(s).`);
}
