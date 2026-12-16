import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Animated, Linking, Pressable, ScrollView, Share, Switch, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Chip from '@/components/Chip';
import Logo from '@/components/Logo';
import { colorOf, PERSON_COLORS, useCouple } from '@/lib/couple';
import { tick } from '@/lib/feedback';
import { getLang, LANGS, setLang, t } from '@/lib/i18n';
import type { Split } from '@/lib/money';
import { setNotifEnabled, useNotifEnabled } from '@/lib/notify';
import { supabase, type CoupleSettings } from '@/lib/supabase';
import { c, f, getThemePref, s, setThemePref, type IconName, type ThemePref } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

const PRIVACY_URL = 'https://github.com/Alphaeo/Coupl/blob/master/PRIVACY.md';

function Item({ icon, label, sub, onPress, danger, badge }:
  { icon: IconName; label: string; sub?: string; onPress?: () => void; danger?: boolean; badge?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={20} color={danger ? c.danger : c.accent} />
      <View style={{ flex: 1 }}>
        <Text style={[s.text, danger && { color: c.danger }]}>{label}</Text>
        {sub && <Text style={s.muted}>{sub}</Text>}
      </View>
      {badge
        ? <Text style={{ fontFamily: f.bodyBold, fontSize: 12, color: c.accent, backgroundColor: c.accentSoft,
            paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' }}>{badge}</Text>
        : onPress && !danger && <Ionicons name="chevron-forward" size={18} color={c.muted} />}
    </Pressable>
  );
}

// Side panel sliding in from the right over a dimmed backdrop (route presented as a transparent modal).
export default function Menu() {
  const couple = useCouple();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const panel = Math.min(360, width * 0.86);
  const [x] = useState(() => new Animated.Value(panel));
  const [name, setName] = useState(couple.me.name);
  const [saved, setSaved] = useState(false);
  const notif = useNotifEnabled();
  const [notifDenied, setNotifDenied] = useState(false);
  const settingsQuery = useCallback(() => supabase.from('couples').select('split_mode, split_pct, split_owner, settled_at'), []);
  const { rows: [split] } = useLive<CoupleSettings>('couples', settingsQuery);
  const myPct = split ? (split.split_owner === couple.me.user_id ? split.split_pct : 100 - split.split_pct) : 50;
  const [pct, setPct] = useState<string | null>(null); // null = show the saved value

  const saveSplit = (fields: Partial<Split>) => supabase.from('couples').update(fields).eq('id', couple.coupleId).then();
  function savePct() {
    const n = Number(pct);
    if (pct !== null && Number.isInteger(n) && n >= 0 && n <= 100) saveSplit({ split_mode: 'custom', split_pct: n, split_owner: couple.me.user_id });
    setPct(null);
  }

  useEffect(() => {
    Animated.timing(x, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  }, [x]);
  const close = () => Animated.timing(x, { toValue: panel, duration: 160, useNativeDriver: true }).start(() => router.back());

  async function saveName() {
    if (!name.trim() || name.trim() === couple.me.name) return;
    const { error } = await supabase.from('members').update({ name: name.trim() }).eq('user_id', couple.me.user_id);
    if (!error) { setSaved(true); couple.reload?.(); }
  }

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

  const invite = () => Share.share({ message: t('invite', { c: couple.inviteCode }) });

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(13,27,46,0.4)' }} onPress={close} accessibilityLabel={t('closeMenu')} />
      <Animated.View style={[s.floating, { position: 'absolute', right: 0, top: 0, bottom: 0, width: panel,
        backgroundColor: c.bg, transform: [{ translateX: x }] }]}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, gap: 16 }}
          keyboardShouldPersistTaps="handled">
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
                <Text style={[s.hero, { letterSpacing: 6, color: c.accent }]}>{couple.inviteCode}</Text>
                <Pressable style={s.button} onPress={invite}><Text style={s.buttonText}>{t('shareCode')}</Text></Pressable>
                <Text style={s.link} onPress={couple.reload}>{t('refresh')}</Text>
              </>
            )}
          </View>

          <Text style={s.label}>{t('settings')}</Text>
          <View style={s.card}>
            <Text style={s.strong}>{t('myName')}</Text>
            <TextInput style={s.input} value={name} onChangeText={(v) => { setName(v); setSaved(false); }}
              onEndEditing={saveName} returnKeyType="done" />
            {saved && <Text style={[s.muted, { color: c.success }]}>{t('nameSaved')}</Text>}
            <Text style={s.strong}>{t('myColor')}</Text>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              {PERSON_COLORS.map((col) => {
                const on = colorOf(couple, couple.me.user_id) === col;
                return (
                  <Pressable key={col} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={col}
                    onPress={() => { tick(); supabase.from('members').update({ color: col }).eq('user_id', couple.me.user_id).then(() => couple.reload?.()); }}
                    style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: col, alignItems: 'center', justifyContent: 'center',
                      borderWidth: on ? 3 : 0, borderColor: c.surface, outlineWidth: on ? 2 : 0, outlineColor: col }}>
                    {on && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
                  </Pressable>
                );
              })}
            </View>
            <Text style={s.strong}>{t('language')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {LANGS.map((l) => <Chip key={l.code} label={l.label} on={getLang() === l.code} onPress={() => setLang(l.code)} />)}
            </View>
            <Text style={s.strong}>{t('theme')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([['system', 'themeSystem', 'phone-portrait-outline'], ['light', 'themeLight', 'sunny-outline'], ['dark', 'themeDark', 'moon-outline']] as const)
                .map(([p, label, icon]) => <Chip key={p} icon={icon} label={t(label)} on={getThemePref() === p} onPress={() => setThemePref(p as ThemePref)} />)}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.strong}>{t('notifications')}</Text>
                <Text style={s.muted}>{t('notifDesc')}</Text>
              </View>
              <Switch value={notif} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.surface}
                onValueChange={(on) => setNotifEnabled(on).then((ok) => setNotifDenied(!ok))} />
            </View>
            {notifDenied && <Text style={s.error}>{t('notifDenied')}</Text>}
          </View>

          <View style={s.card}>
            <Text style={s.strong}>{t('split')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([['equal', 'splitEqual'], ['income', 'splitIncome'], ['custom', 'splitCustom']] as const).map(([mode, label]) => (
                <Chip key={mode} label={t(label)} on={split?.split_mode === mode} onPress={() => saveSplit(
                  mode === 'custom' ? { split_mode: mode, split_pct: myPct, split_owner: couple.me.user_id } : { split_mode: mode })} />
              ))}
            </View>
            {split?.split_mode === 'custom' && (
              <TextInput style={s.input} keyboardType="number-pad" maxLength={3} placeholder={t('myPartPh')} placeholderTextColor={c.muted}
                value={pct ?? String(myPct)} onChangeText={setPct} onEndEditing={savePct} />
            )}
            {split?.split_mode === 'custom' && <Text style={s.muted}>{t('splitInfo', { p: myPct })}</Text>}
          </View>
          <View style={[s.card, { paddingVertical: 4, gap: 0 }]}>
            {couple.partner && <Item icon="key-outline" label={t('coupleCode', { c: couple.inviteCode })} onPress={invite} />}
            <Item icon="shield-outline" label={t('privacy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
            <Item icon="log-out-outline" label={t('signOut')} danger onPress={() => supabase.auth.signOut()} />
            <Item icon="trash-outline" label={t('deleteAccount')} danger onPress={deleteAccount} />
          </View>

          <Text style={s.label}>{t('services')}</Text>
          <View style={[s.card, { paddingVertical: 4, gap: 0 }]}>
            <Item icon="sparkles-outline" label={t('weekSummary')} onPress={() => { router.back(); router.push('/summary'); }} />
            <Item icon="calendar-number-outline" label={t('recapMenu')} onPress={() => { router.back(); router.push('/recap'); }} />
            <Item icon="repeat-outline" label={t('recurring')} onPress={() => { router.back(); router.push('/recurring'); }} />
            <Item icon="folder-open-outline" label={t('documents')} sub={t('documentsDesc')} onPress={() => { router.back(); router.push('/documents'); }} />
            <Item icon="chatbubble-ellipses-outline" label={t('advisor')} sub={t('advisorDesc')}
              onPress={() => { router.back(); router.push('/chat'); }} />
            <Item icon="pricetags-outline" label={t('offers')} sub={t('offersSoon')} badge={t('soon')} />
          </View>

          <Text style={[s.muted, { textAlign: 'center' }]}>{t('version', { v: Constants.expoConfig?.version ?? '' })}</Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}
