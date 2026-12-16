import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import IconBubble from '@/components/IconBubble';
import { nameOf, useCouple } from '@/lib/couple';
import { isoDay } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { euros, parseCents } from '@/lib/money';
import { supabase, type Category, type Recurring } from '@/lib/supabase';
import { c, s, type IconName } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

// Recurring expenses: a nightly pg_cron job (supabase/005_v5.sql) turns them into real expenses.
export default function RecurringScreen() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('recurring').select('*').order('day'), []);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*').order('created_at'), []);
  const { rows } = useLive<Recurring>('recurring', query);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [paidBy, setPaidBy] = useState(couple.me.user_id);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    const cents = parseCents(amount);
    const d = Number(day);
    if (!label.trim()) return setError(t('needLabel'));
    if (!cents) return setError(t('badAmount'));
    if (!Number.isInteger(d) || d < 1 || d > 31) return setError(t('badDay'));
    // Day already passed this month: start next month (it was probably entered by hand already).
    const today = new Date();
    const { error } = await supabase.from('recurring').insert({
      couple_id: couple.coupleId, label: label.trim(), amount_cents: cents, category_id: categoryId,
      paid_by: paidBy, day: d, last_on: d < today.getDate() ? isoDay(today) : null,
    });
    if (error) return setError(error.message);
    setLabel(''); setAmount(''); setDay(''); setError(null);
  }

  const catOf = (id: string | null) => cats.find((k) => k.id === id);
  const members = [couple.me, couple.partner].filter((m) => !!m);

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      <View style={[s.card, { gap: 0 }]}>
        {rows.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{t('recurringEmpty')}</Text>}
        {rows.map((r, i) => (
          <Pressable key={r.id} style={[s.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}
            onLongPress={() => supabase.from('recurring').delete().eq('id', r.id).then()}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <IconBubble name={(catOf(r.category_id)?.icon ?? 'repeat-outline') as IconName} />
              <View style={{ flex: 1 }}>
                <Text style={s.strong} numberOfLines={1}>{r.label}</Text>
                <Text style={s.muted}>{t('everyMonthOn', { d: r.day })} · {nameOf(couple, r.paid_by)}</Text>
              </View>
            </View>
            <Text style={s.num}>{euros(r.amount_cents)}</Text>
          </Pressable>
        ))}
      </View>
      {rows.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('recurringHint')}</Text>}

      <View style={s.card}>
        <TextInput style={s.input} placeholder={t('labelPh')} placeholderTextColor={c.muted} value={label} onChangeText={setLabel} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput style={[s.input, { flex: 1 }]} placeholder={`${t('amount')} (€)`} placeholderTextColor={c.muted}
            keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
          <TextInput style={[s.input, { flex: 1 }]} placeholder={t('dayPh')} placeholderTextColor={c.muted}
            keyboardType="number-pad" maxLength={2} value={day} onChangeText={setDay} />
        </View>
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
