import Ionicons from '@expo/vector-icons/Ionicons';
import * as Notifications from 'expo-notifications';
import { router, Tabs } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isoDay } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { syncReminders, useNotifEnabled } from '@/lib/notify';
import { supabase, type CalendarEvent } from '@/lib/supabase';
import { useLive } from '@/lib/useLive';
import { c, f, s, type IconName } from '@/lib/ui';

const TABS: { name: string; title: 'tab.budget' | 'tab.expenses' | 'tab.chores' | 'tab.calendar' | 'tab.appointments'; icon: IconName; add?: '/add-expense' | '/appointment' }[] = [
  { name: 'index', title: 'tab.budget', icon: 'wallet-outline' },
  { name: 'expenses', title: 'tab.expenses', icon: 'receipt-outline', add: '/add-expense' },
  { name: 'chores', title: 'tab.chores', icon: 'checkbox-outline' },
  { name: 'calendar', title: 'tab.calendar', icon: 'calendar-outline' },
  { name: 'appointments', title: 'tab.appointments', icon: 'medkit-outline', add: '/appointment' },
];

function HeaderButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={6}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? c.accentSoft : 'transparent' })}>
      <Ionicons name={icon} size={24} color={c.text} />
    </Pressable>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const notif = useNotifEnabled();
  const query = useCallback(() => supabase.from('events').select('*').not('kind', 'is', null)
    .gte('day', isoDay(new Date())).order('day'), []);
  const { rows: appointments, loaded } = useLive<CalendarEvent>('events', query);

  // Keep local reminders in step with the shared appointments (and the on/off setting).
  useEffect(() => { if (loaded) syncReminders(appointments); }, [appointments, loaded, notif]);

  // A tapped notification may carry a route (the weekly summary).
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (url === '/summary') router.push('/summary');
    });
    return () => sub.remove();
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Tabs screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: c.bg },
        headerTitleAlign: 'left',
        headerTitleStyle: { fontFamily: f.display, fontSize: 28, color: c.text },
        sceneStyle: { backgroundColor: c.bg },
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 62 + insets.bottom, paddingTop: 6 },
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: f.bodyBold, fontSize: 11 },
      }}>
        {TABS.map((tab) => (
          <Tabs.Screen key={tab.name} name={tab.name} options={{
            title: t(tab.title),
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={(focused ? tab.icon.replace('-outline', '') : tab.icon) as IconName} size={22} color={color as string} />
            ),
            headerRight: () => (
              <View style={{ flexDirection: 'row', gap: 4, marginRight: 12 }}>
                {tab.add && <HeaderButton icon="add" label={t('add')} onPress={() => router.push(tab.add!)} />}
                <HeaderButton icon="menu" label={t('openMenu')} onPress={() => router.push('/menu')} />
              </View>
            ),
          }} />
        ))}
      </Tabs>
      <Pressable
        accessibilityLabel={t('openAdvisor')}
        onPress={() => router.push('/chat')}
        style={({ pressed }) => [s.floating, {
          position: 'absolute', right: 20, bottom: insets.bottom + 62 + 16,
          width: 56, height: 56, borderRadius: 16, backgroundColor: c.accent,
          alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.95 : 1 }],
        }]}>
        <Ionicons name="chatbubble-ellipses" size={24} color={c.onAccent} />
      </Pressable>
    </View>
  );
}
