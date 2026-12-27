import * as Notifications from 'expo-notifications';
import { tr } from './i18n';
import { Platform } from 'react-native';
import { reminderPlan } from './trips';

export const remindersSupported = true;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function channel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('trips', { name: tr('Trip reminders'), importance: Notifications.AndroidImportance.HIGH });
}

export async function askPermission() {
  await channel(); // Android needs a channel before it will ask.
  const current = await Notifications.getPermissionsAsync();
  return current.granted || (await Notifications.requestPermissionsAsync()).granted;
}

let queue = Promise.resolve();

// Replaces every scheduled reminder. Calls run one after another so they cannot overlap.
export function syncReminders(trips) {
  queue = queue.catch(() => {}).then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const plan = reminderPlan(trips);
    if (!plan.length) return;
    await channel();
    for (const { date, title, body } of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'trips' },
      });
    }
  });
  return queue;
}
