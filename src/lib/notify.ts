import 'expo-sqlite/localStorage/install';
import * as Notifications from 'expo-notifications';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { kindOf } from './appointments';
import { t } from './i18n';
import type { CalendarEvent } from './supabase';

// Local notifications only (they work in Expo Go); remote push needs a real build.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

const listeners = new Set<() => void>();
let enabled = localStorage.getItem('notif') === 'on';
export const useNotifEnabled = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => enabled);

// Returns false when the OS permission is refused.
export async function setNotifEnabled(on: boolean): Promise<boolean> {
  if (on) {
    // Android 13+: the permission prompt only appears once a channel exists.
    if (Platform.OS === 'android') {
      // eslint-disable-next-line import/namespace -- re-exported enum the import plugin can't follow
      await Notifications.setNotificationChannelAsync('default', { name: 'Coupl', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return false;
  }
  enabled = on;
  localStorage.setItem('notif', on ? 'on' : 'off');
  listeners.forEach((f) => f());
  return true;
}

const at = (date: Date) => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'default' }) as const;

// Rebuilds every reminder from scratch: the simplest way to follow edits and deletions made on either phone.
// Deadlines: document expiries and end of contract commitments, reminded 30 and 7 days ahead at 9:00.
export type Deadline = { title: string; day: string };

export async function syncReminders(appointments: CalendarEvent[], deadlines: Deadline[] = []) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) return;
  const now = new Date();
  for (const e of appointments.slice(0, 40)) {
    const start = new Date(`${e.day}T${e.at ?? '09:00:00'}`);
    const eve = new Date(start);
    eve.setDate(eve.getDate() - 1);
    eve.setHours(19, 0, 0, 0);
    const body = [kindOf(e.kind)?.label, e.at?.slice(0, 5), e.place].filter(Boolean).join(' · ');
    if (eve > now) {
      await Notifications.scheduleNotificationAsync({ content: { title: t('remindTomorrow', { title: e.title }), body }, trigger: at(eve) });
    }
    const hourBefore = new Date(start.getTime() - 3600_000);
    if (e.at && hourBefore > now) {
      await Notifications.scheduleNotificationAsync({ content: { title: t('remindSoon', { title: e.title }), body }, trigger: at(hourBefore) });
    }
  }
  for (const d of deadlines.slice(0, 40)) {
    for (const days of [30, 7]) {
      const when = new Date(`${d.day}T09:00:00`);
      when.setDate(when.getDate() - days);
      if (when > now) {
        await Notifications.scheduleNotificationAsync({ content: { title: t('remindDeadline', { title: d.title, n: days }), body: d.day.split('-').reverse().join('/') }, trigger: at(when) });
      }
    }
  }
  // Monthly recap, 1st of the month at 10:00.
  await Notifications.scheduleNotificationAsync({
    content: { title: t('recapReadyTitle'), body: t('recapReadyBody'), data: { url: '/recap' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day: 1, hour: 10, minute: 0, channelId: 'default' },
  });
  // Weekly summary, Sunday 19:00 (weekday 1 = Sunday). Tapping it opens /summary.
  await Notifications.scheduleNotificationAsync({
    content: { title: t('weekReadyTitle'), body: t('weekReadyBody'), data: { url: '/summary' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 19, minute: 0, channelId: 'default' },
  });
}
