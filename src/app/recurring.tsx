import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import IconBubble from '@/components/IconBubble';
import OfferCard from '@/components/OfferCard';
import { payerOf, useCouple } from '@/lib/couple';
import { daysUntil, isoDay, parseDay } from '@/lib/dates';
import { done as doneFeedback } from '@/lib/feedback';
import { locale, t, tk } from '@/lib/i18n';
import { euros, parseCents } from '@/lib/money';
import { supabase, type Category, type Recurring } from '@/lib/supabase';
import { itemMenu } from '@/lib/undo';
import { c, f, s, type IconName } from '@/lib/ui';
import { useOffers } from '@/lib/useOffers';
import { useLive } from '@/lib/useLive';

// Kind of subscription/contract: icon, and how many of the same kind start to look redundant.
const SUB_KINDS: Record<string, { icon: IconName; dup?: number }> = {
  housing: { icon: 'home-outline' }, energy: { icon: 'flash-outline' }, internet: { icon: 'wifi-outline', dup: 2 },
  phone: { icon: 'phone-portrait-outline' }, insurance: { icon: 'shield-checkmark-outline' }, video: { icon: 'tv-outline', dup: 3 },
  music: { icon: 'musical-notes-outline', dup: 2 }, cloud: { icon: 'cloud-outline', dup: 2 }, sport: { icon: 'barbell-outline' },
  transport: { icon: 'car-outline' }, credit: { icon: 'card-outline' }, other: { icon: 'ellipsis-horizontal-outline' },
};
const shortDate = (iso: string) => new Date(iso + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });

// Subscriptions, contracts and fixed charges. A nightly pg_cron job (supabase/005_v5.sql) turns them into real expenses;
// a trigger (007_v7.sql) remembers the old price when the amount is edited.
export default function RecurringScreen() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('recurring').select('*').order('day'), []);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*').order('created_at'), []);
  const { rows } = useLive<Recurring>('recurring', query);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('');
  const [kind, setKind] = useState('other');
  const [ends, setEnds] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [paidBy, setPaidBy] = useState(couple.me.user_id);
  const [error, setError] = useState<string | null>(null);
  // At most one partner offer here, and only one tied to a kind of recurring expense the couple has.
  const tip = useOffers().matched.find((m) => m.why && 'kind' in m.why);

  async function add() {
    const cents = parseCents(amount);
    const d = Number(day);
    const endsOn = ends.trim() ? parseDay(ends) : null;
    if (!label.trim()) return setError(t('needLabel'));
    if (!cents) return setError(t('badAmount'));
    if (!Number.isInteger(d) || d < 1 || d > 31) return setError(t('badDay'));
    if (ends.trim() && !endsOn) return setError(t('badDate'));
    // Day already passed this month: start next month (it was probably entered by hand already).
    const today = new Date();
    const { error } = await supabase.from('recurring').insert({
      couple_id: couple.coupleId, label: label.trim(), amount_cents: cents, category_id: categoryId,
      paid_by: paidBy, day: d, last_on: d < today.getDate() ? isoDay(today) : null, kind, ends_on: endsOn,
    });
    if (error) return setError(error.message);
    doneFeedback();
    setLabel(''); setAmount(''); setDay(''); setEnds(''); setKind('other'); setError(null);
  }

  const catOf = (id: string | null) => cats.find((k) => k.id === id);
  const members = [couple.me, couple.partner].filter((m) => !!m);
  const monthly = rows.reduce((sum, r) => sum + r.amount_cents, 0);
  const dups = Object.entries(SUB_KINDS).filter(([k, v]) => v.dup && rows.filter((r) => r.kind === k).length >= v.dup);

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      {rows.length > 0 && (
        <View style={[s.card, { flexDirection: 'row' }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t('perMonth')}</Text>
            <Text style={[s.hero, { fontSize: 30 }]}>{euros(monthly)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t('perYear')}</Text>
            <Text style={[s.hero, { fontSize: 30, color: c.muted }]}>{euros(monthly * 12)}</Text>
          </View>
        </View>
      )}

      {dups.map(([k]) => (
        <View key={k} style={[s.card, { flexDirection: 'row', alignItems: 'center', borderColor: c.warning }]}>
          <Ionicons name="bulb-outline" size={20} color={c.warning} />
          <Text style={[s.text, { flex: 1 }]}>{t('dupSubs', { n: rows.filter((r) => r.kind === k).length, k: tk(`sub.${k}`).toLowerCase() })}</Text>
        </View>
      ))}

      <View style={[s.card, { gap: 0 }]}>
        {rows.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{t('recurringEmpty')}</Text>}
        {rows.map((r, i) => {
          const rise = r.prev_amount_cents !== null && r.price_changed_on ? r.amount_cents - r.prev_amount_cents : 0;
          const left = r.ends_on ? daysUntil(r.ends_on) : null;
          return (
            <Pressable key={r.id} style={[s.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}
              onLongPress={() => itemMenu('recurring', r, r.label)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <IconBubble name={r.kind !== 'other' ? SUB_KINDS[r.kind]?.icon ?? 'repeat-outline' : (catOf(r.category_id)?.icon ?? 'repeat-outline') as IconName} />
                <View style={{ flex: 1 }}>
                  <Text style={s.strong} numberOfLines={1}>{r.label}</Text>
                  <Text style={s.muted}>{t('everyMonthOn', { d: r.day })} · {payerOf(couple, r.paid_by)}</Text>
                  {left !== null && (
                    <Text style={[s.muted, left <= 60 && { color: c.warning, fontFamily: f.bodyBold }]}>
                      {left < 0 ? t('commitmentOver') : t('commitmentUntil', { d: shortDate(r.ends_on!) })}
                    </Text>
                  )}
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.num}>{euros(r.amount_cents)}</Text>
                {rise !== 0 && (
                  <Text style={{ fontFamily: f.bodyBold, fontSize: 12, color: rise > 0 ? c.danger : c.success }}>
                    {rise > 0 ? '+' : '−'}{euros(Math.abs(rise))} · {shortDate(r.price_changed_on!)}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
      {rows.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('recurringHint')}</Text>}
      {tip && <OfferCard offer={tip.offer} why={tip.why} />}

      <View style={s.card}>
        <TextInput style={s.input} placeholder={t('labelPh')} placeholderTextColor={c.muted} value={label} onChangeText={setLabel} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput style={[s.input, { flex: 1 }]} placeholder={`${t('amount')} (€)`} placeholderTextColor={c.muted}
            keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
          <TextInput style={[s.input, { flex: 1 }]} placeholder={t('dayPh')} placeholderTextColor={c.muted}
            keyboardType="number-pad" maxLength={2} value={day} onChangeText={setDay} />
        </View>
        <Text style={s.label}>{t('type')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Object.entries(SUB_KINDS).map(([k, v]) => <Chip key={k} icon={v.icon} label={tk(`sub.${k}`)} on={kind === k} onPress={() => setKind(k)} />)}
        </View>
        <TextInput style={s.input} placeholder={t('endsOnPh')} placeholderTextColor={c.muted}
          keyboardType="numbers-and-punctuation" value={ends} onChangeText={setEnds} />
        <Text style={s.label}>{t('category')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {cats.map((k) => <Chip key={k.id} icon={k.icon as IconName} label={k.name} on={k.id === categoryId}
            onPress={() => setCategoryId(k.id === categoryId ? null : k.id)} />)}
        </View>
        <Text style={s.label}>{t('paidBy')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {members.map((m) => <Chip key={m.user_id} icon="person-outline" label={m.name} on={m.user_id === paidBy} onPress={() => setPaidBy(m.user_id)} />)}
        </View>
        {error && <Text style={s.error}>{error}</Text>}
        <Pressable style={s.button} onPress={add}><Text style={s.buttonText}>{t('addRecurring')}</Text></Pressable>
      </View>
    </ScrollView>
  );
}
