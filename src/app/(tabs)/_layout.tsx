import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, f, s, type IconName } from '@/lib/ui';

const TABS: { name: string; title: string; icon: IconName; add?: '/add-expense' | '/appointment' }[] = [
  { name: 'index', title: 'Budget', icon: 'wallet-outline' },
  { name: 'expenses', title: 'Dépenses', icon: 'receipt-outline', add: '/add-expense' },
  { name: 'chores', title: 'Tâches', icon: 'checkbox-outline' },
  { name: 'calendar', title: 'Agenda', icon: 'calendar-outline' },
  { name: 'appointments', title: 'Rendez-vous', icon: 'medkit-outline', add: '/appointment' },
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
        {TABS.map((t) => (
          <Tabs.Screen key={t.name} name={t.name} options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={(focused ? t.icon.replace('-outline', '') : t.icon) as IconName} size={22} color={color as string} />
            ),
            headerRight: () => (
              <View style={{ flexDirection: 'row', gap: 4, marginRight: 12 }}>
                {t.add && <HeaderButton icon="add" label="Ajouter" onPress={() => router.push(t.add!)} />}
                <HeaderButton icon="menu" label="Réglages et options" onPress={() => router.push('/menu')} />
              </View>
            ),
          }} />
        ))}
      </Tabs>
      <Pressable
        accessibilityLabel="Ouvrir le conseiller"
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
