import { BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import type { Session } from '@supabase/supabase-js';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { CoupleContext, type Couple } from '@/lib/couple';
import { supabase } from '@/lib/supabase';
import { c, f, s } from '@/lib/ui';
import Login from '@/screens/Login';
import SetupCouple from '@/screens/SetupCouple';

export default function RootLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [couple, setCouple] = useState<Couple | null | undefined>(undefined);
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold, Manrope_500Medium, Manrope_700Bold,
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session);
      setCouple(undefined); // another account may sign in: never show the previous couple
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const loadCouple = useCallback(() => {
    if (!session) return;
    Promise.all([
      supabase.from('members').select('user_id, name, couple_id, salary_cents'),
      supabase.from('couples').select('id, invite_code'),
    ]).then(([{ data: members }, { data: couples }]) => {
      const me = members?.find((m) => m.user_id === session.user.id);
      setCouple(me && couples?.[0] ? {
        coupleId: me.couple_id,
        inviteCode: couples[0].invite_code,
        me,
        partner: members!.find((m) => m.user_id !== me.user_id),
      } : null);
    });
  }, [session]);

  useEffect(() => { loadCouple(); }, [loadCouple]);

  let body;
  if (!fontsLoaded || session === undefined || (session && couple === undefined)) {
    body = <View style={[s.screen, { justifyContent: 'center' }]}><ActivityIndicator color={c.accent} /></View>;
  } else if (!session) {
    body = <Login />;
  } else if (!couple) {
    body = <SetupCouple onDone={loadCouple} />;
  } else {
    body = (
      <CoupleContext.Provider value={{ ...couple, reload: loadCouple }}>
        <Stack screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: c.bg },
          headerTitleStyle: { fontFamily: f.displayMedium, color: c.text },
          headerTintColor: c.accent,
          contentStyle: { backgroundColor: c.bg },
        }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="add-expense" options={{ presentation: 'modal', title: 'Nouvelle dépense' }} />
          <Stack.Screen name="appointment" options={{ presentation: 'modal', title: 'Nouveau rendez-vous' }} />
          <Stack.Screen name="chat" options={{ presentation: 'modal', title: 'Conseiller' }} />
          <Stack.Screen name="menu" options={{ presentation: 'modal', title: 'Réglages' }} />
        </Stack>
      </CoupleContext.Provider>
    );
  }

  return <>{body}<StatusBar style="dark" /></>;
}
