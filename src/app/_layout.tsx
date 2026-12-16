import { BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import type { Session } from '@supabase/supabase-js';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { Rings } from '@/components/Logo';
import { CoupleContext, type Couple } from '@/lib/couple';
import { t, useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { c, f, s, useScheme } from '@/lib/ui';
import Login from '@/screens/Login';
import NewPassword from '@/screens/NewPassword';
import SetupCouple from '@/screens/SetupCouple';

SplashScreen.preventAutoHideAsync();

// Shown while the session and couple load: the logo breathing slowly.
function Loading() {
  const [pulse] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View style={[s.screen, { alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View style={{ opacity: pulse }}><Rings size={72} /></Animated.View>
    </View>
  );
}

export default function RootLayout() {
  const lang = useLang();
  const scheme = useScheme();
  const [recovery, setRecovery] = useState(false);
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [couple, setCouple] = useState<Couple | null | undefined>(undefined);
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold, Manrope_500Medium, Manrope_700Bold, Fraunces_600SemiBold,
  });

  useEffect(() => { if (fontsLoaded) SplashScreen.hideAsync(); }, [fontsLoaded]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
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
    body = <Loading />;
  } else if (!session) {
    body = <Login />;
  } else if (recovery) {
    body = <NewPassword onDone={() => setRecovery(false)} />;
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
          <Stack.Screen name="add-expense" options={{ presentation: 'modal', title: t('newExpense') }} />
          <Stack.Screen name="appointment" options={{ presentation: 'modal', title: t('newAppt') }} />
          <Stack.Screen name="chat" options={{ presentation: 'modal', title: t('advisor') }} />
          <Stack.Screen name="recurring" options={{ presentation: 'modal', title: t('recurring') }} />
          <Stack.Screen name="summary" options={{ presentation: 'modal', title: t('weekSummary') }} />
          <Stack.Screen name="menu" options={{ presentation: 'transparentModal', animation: 'fade', headerShown: false,
            contentStyle: { backgroundColor: 'transparent' } }} />
        </Stack>
      </CoupleContext.Provider>
    );
  }

  // key: a language or theme change remounts the whole tree so every t() call and color re-reads.
  return <Fragment key={`${lang}-${scheme}`}>{body}<StatusBar style={scheme === 'dark' ? 'light' : 'dark'} /></Fragment>;
}
