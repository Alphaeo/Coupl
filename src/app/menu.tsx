import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Animated, Linking, Pressable, ScrollView, Share, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Logo from '@/components/Logo';
import MenuItem from '@/components/MenuItem';
import { useCouple } from '@/lib/couple';
import { locale, t } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

const PRIVACY_URL = 'https://github.com/Alphaeo/Coupl/blob/master/PRIVACY.md';

// Side panel sliding in from the right over a dimmed backdrop (route presented as a transparent modal).
// Short on purpose: each section opens its own page.
export default function Menu() {
  const couple = useCouple();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const panel = Math.min(360, width * 0.86);
  const [x] = useState(() => new Animated.Value(panel));

  useEffect(() => {
    Animated.timing(x, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  }, [x]);
  const close = () => Animated.timing(x, { toValue: panel, duration: 160, useNativeDriver: true }).start(() => router.back());
  // Invite codes last 48 h (009_hardening.sql); an expired one is replaced on demand.
  const [now] = useState(() => Date.now());
  const expired = !!couple.inviteExpiresAt && new Date(couple.inviteExpiresAt).getTime() < now;
  const refreshCode = async () => {
    const { error } = await supabase.rpc('refresh_invite');
    if (error) return Alert.alert(error.message);
    couple.reload?.();
  };
  const open = (href: Href) => () => { router.back(); router.push(href); };

  // Required by Google Play. The Edge Function deletes the account (and the couple if the partner already left).
  const deleteAccount = () => Alert.alert(t('deleteAccount'), t('deleteAccountBody'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('deleteForever'), style: 'destructive', onPress: async () => {
      const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
      if (error) return Alert.alert(t('deleteFailed'), error.message);
      router.back();
      supabase.auth.signOut();
    } },
  ]);

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(13,27,46,0.4)' }} onPress={close} accessibilityLabel={t('closeMenu')} />
      <Animated.View style={[s.floating, { position: 'absolute', right: 0, top: 0, bottom: 0, width: panel,
        backgroundColor: c.bg, transform: [{ translateX: x }] }]}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, gap: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Logo size={26} />
            <Pressable onPress={close} hitSlop={8} accessibilityLabel={t('closeMenu')}>
              <Ionicons name="close" size={24} color={c.text} />
            </Pressable>
          </View>

          <View style={s.card}>
            <Text style={s.label}>{t('yourCouple')}</Text>
            <Text style={s.h2}>{couple.me.name}{couple.partner ? ` & ${couple.partner.name}` : ''}</Text>
            {!couple.partner && (
              <>
                <Text style={s.muted}>{t('notJoined')}</Text>
                <Text style={[s.hero, { fontSize: 30, letterSpacing: 4, color: expired ? c.muted : c.accent }]}>{couple.inviteCode}</Text>
                {couple.inviteExpiresAt && (
                  <Text style={[s.muted, expired && { color: c.danger }]}>
                    {expired ? t('codeExpired') : t('codeValidUntil', { d: new Date(couple.inviteExpiresAt).toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }) })}
                  </Text>
                )}
                {expired
                  ? <Pressable style={s.button} onPress={refreshCode}><Text style={s.buttonText}>{t('newCode')}</Text></Pressable>
                  : <Pressable style={s.button} onPress={() => Share.share({ message: t('invite', { c: couple.inviteCode }) })}>
                      <Text style={s.buttonText}>{t('shareCode')}</Text>
                    </Pressable>}
                <Text style={s.link} onPress={couple.reload}>{t('refresh')}</Text>
              </>
            )}
          </View>

          <View style={[s.card, { paddingVertical: 4, gap: 0 }]}>
            <MenuItem icon="settings-outline" label={t('settings')} sub={t('settingsDesc')} onPress={open('/settings')} />
            <MenuItem icon="apps-outline" label={t('services')} sub={t('servicesDesc')} onPress={open('/services')} />
            <MenuItem icon="shield-outline" label={t('privacy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
          </View>

          <View style={[s.card, { paddingVertical: 4, gap: 0 }]}>
            <MenuItem icon="log-out-outline" label={t('signOut')} danger onPress={() => supabase.auth.signOut()} />
            <MenuItem icon="trash-outline" label={t('deleteAccount')} danger onPress={deleteAccount} />
          </View>

          <Text style={[s.muted, { textAlign: 'center' }]}>{t('version', { v: Constants.expoConfig?.version ?? '' })}</Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}
