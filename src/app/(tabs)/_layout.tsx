import { Tabs } from 'expo-router';
import { c } from '@/lib/ui';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShadowVisible: false,
      headerStyle: { backgroundColor: c.bg },
      tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.line },
      tabBarActiveTintColor: c.accent,
      tabBarInactiveTintColor: c.muted,
      tabBarIcon: () => null,
      tabBarIconStyle: { display: 'none' },
      tabBarLabelStyle: { fontSize: 15, fontWeight: '600' },
      tabBarLabelPosition: 'beside-icon',
    }}>
      <Tabs.Screen name="index" options={{ title: 'Budget' }} />
      <Tabs.Screen name="chores" options={{ title: 'Tâches' }} />
      <Tabs.Screen name="settings" options={{ title: 'Nous' }} />
    </Tabs>
  );
}
