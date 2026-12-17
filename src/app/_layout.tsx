import { BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import type { Session } from '@supabase/supabase-js';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { Rings } from '@/components/Logo';
import UndoBar from '@/components/UndoBar';
import { CoupleContext, type Couple } from '@/lib/couple';
import { t, useLang } from '@/lib/i18n';
import { flush } from '@/lib/outbox';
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
  const [loadError, setLoadError] = useState<string | null>(null);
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
      supabase.from('members').select('*'), // '*': a column added by a migration not yet run must not break sign-in
      supabase.from('couples').select('*'),
    ]).then(([{ data: members, error: e1 }, { data: couples, error: e2 }]) => {
      // A failed query is not "no couple yet": never send someone already paired to the join screen.
      const error = e1 ?? e2;
      setLoadError(error ? error.message : null);
      if (error) return setCouple(null);
      const me = members?.find((m) => m.user_id === session.user.id);
      setCouple(me && couples?.[0] ? {
        coupleId: me.couple_id,
        inviteCode: couples[0].invite_code,
        inviteExpiresAt: couples[0].invite_expires_at,
        me,
        partner: members!.find((m) => m.user_id !== me.user_id),
      } : null);
    });
  }, [session]);

  useEffect(() => { loadCouple(); }, [loadCouple]);
  useEffect(() => { if (couple) flush(); }, [couple]); // expenses typed offline

  let body;
  if (!fontsLoaded || session === undefined || (session && couple === undefined)) {
    body = <Loading />;
  } else if (!session) {
    body = <Login />;
  } else if (recovery) {
    body = <NewPassword onDone={() => setRecovery(false)} />;
  } else if (loadError) {
    body = (
      <View style={[s.screen, { justifyContent: 'center', padding: 24, gap: 12 }]}>
        <Text style={s.h2}>{t('loadFailed')}</Text>
        <Text style={s.muted}>{loadError}</Text>
        <Pressable style={s.button} onPress={loadCouple}><Text style={s.buttonText}>{t('retry')}</Text></Pressable>
        <Text style={s.link} onPress={() => supabase.auth.signOut()}>{t('signOut')}</Text>
      </View>
    );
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
          <Stack.Screen name="goals" options={{ presentation: 'modal', title: t('goals') }} />
          <Stack.Screen name="summary" options={{ presentation: 'modal', title: t('weekSummary') }} />
          <Stack.Screen name="settings" options={{ presentation: 'modal', title: t('settings') }} />
          <Stack.Screen name="services" options={{ presentation: 'modal', title: t('services') }} />
          <Stack.Screen name="offers" options={{ presentation: 'modal', title: t('offers') }} />
          <Stack.Screen name="edit" options={{ presentation: 'modal', title: t('edit') }} />
          <Stack.Screen name="documents" options={{ presentation: 'modal', title: t('documents') }} />
          <Stack.Screen name="recap" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="menu" options={{ presentation: 'transparentModal', animation: 'fade', headerShown: false,
            contentStyle: { backgroundColor: 'transparent' } }} />
        </Stack>
        <UndoBar />
      </CoupleContext.Provider>
    );
  }

  // key: a language or theme change remounts the whole tree so every t() call and color re-reads.
  return <Fragment key={`${lang}-${scheme}`}>{body}<StatusBar style={scheme === 'dark' ? 'light' : 'dark'} /></Fragment>;
}
