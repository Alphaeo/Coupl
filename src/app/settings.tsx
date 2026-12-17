import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Share, Switch, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import { colorOf, PERSON_COLORS, useCouple } from '@/lib/couple';
import { tick } from '@/lib/feedback';
import { getLang, LANGS, setLang, t } from '@/lib/i18n';
import type { Split } from '@/lib/money';
import { setNotifEnabled, useNotifEnabled } from '@/lib/notify';
import { supabase, type CoupleSettings } from '@/lib/supabase';
import { c, s, type ThemePref, getThemePref, setThemePref } from '@/lib/ui';
import { setPersonalOffers, usePersonalOffers } from '@/lib/useOffers';
import { save } from '@/lib/undo';
import { useLive } from '@/lib/useLive';

// Profile, appearance, notifications, expense split and the couple code.
export default function Settings() {
  const couple = useCouple();
  const [name, setName] = useState(couple.me.name);
  const [saved, setSaved] = useState(false);
  const notif = useNotifEnabled();
  const personalOffers = usePersonalOffers();
  const [notifDenied, setNotifDenied] = useState(false);
  const settingsQuery = useCallback(() => supabase.from('couples').select('split_mode, split_pct, split_owner, settled_at'), []);
  const { rows: [split] } = useLive<CoupleSettings>('couples', settingsQuery);
  const myPct = split ? (split.split_owner === couple.me.user_id ? split.split_pct : 100 - split.split_pct) : 50;
  const [pct, setPct] = useState<string | null>(null); // null = show the saved value

  const saveSplit = (fields: Partial<Split>) => save(supabase.from('couples').update(fields).eq('id', couple.coupleId));
  function savePct() {
    const n = Number(pct);
    if (pct !== null && Number.isInteger(n) && n >= 0 && n <= 100) saveSplit({ split_mode: 'custom', split_pct: n, split_owner: couple.me.user_id });
    setPct(null);
  }

  async function saveName() {
    if (!name.trim() || name.trim() === couple.me.name) return;
    const { error } = await supabase.from('members').update({ name: name.trim() }).eq('user_id', couple.me.user_id);
    if (!error) { setSaved(true); couple.reload?.(); }
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.strong}>{t('personalOffers')}</Text>
            <Text style={s.muted}>{t('personalOffersDesc')}</Text>
          </View>
          <Switch value={personalOffers} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.surface} onValueChange={setPersonalOffers} />
        </View>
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
      {couple.partner && (
        <Pressable onPress={() => Share.share({ message: t('invite', { c: couple.inviteCode }) })}
          style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.7 : 1 }]}>
          <Ionicons name="key-outline" size={20} color={c.accent} />
          <Text style={[s.text, { flex: 1 }]}>{t('coupleCode', { c: couple.inviteCode })}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}
