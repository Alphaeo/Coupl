import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import IconBubble from '@/components/IconBubble';
import Progress from '@/components/Progress';
import Skeleton from '@/components/Skeleton';
import { useCouple } from '@/lib/couple';
import { tk, t } from '@/lib/i18n';
import { euros, parseCents } from '@/lib/money';
import { supabase, type Category, type Member, type Recurring } from '@/lib/supabase';
import { c, f, s, type IconName } from '@/lib/ui';
import { itemMenu, save } from '@/lib/undo';
import { useLive } from '@/lib/useLive';

// Suggested names are created in the current language; once created they are the couple's own text.
const SUGGESTIONS: [IconName, string][] = [
  ['home-outline', 'home'], ['cart-outline', 'groceries'], ['car-outline', 'transport'],
  ['flash-outline', 'energy'], ['phone-portrait-outline', 'subs'], ['wine-outline', 'outings'],
  ['medkit-outline', 'health'], ['airplane-outline', 'holidays'], ['gift-outline', 'gifts'],
  ['trending-up-outline', 'savings'],
];

// Amount field that saves when editing ends.
function AmountInput({ cents, onSave, editable = true }:
  { cents: number; onSave: (cents: number) => void; editable?: boolean }) {
  const [text, setText] = useState(cents ? (cents / 100).toString().replace('.', ',') : '');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 10,
      backgroundColor: editable ? c.bg : 'transparent' }}>
      <TextInput
        style={[s.num, { minWidth: 70, textAlign: 'right', paddingVertical: 8, color: editable ? c.text : c.muted }]}
        keyboardType="decimal-pad" placeholder="0" placeholderTextColor={c.muted} editable={editable}
        value={text} onChangeText={setText}
        onEndEditing={() => onSave(text.trim() ? parseCents(text) ?? cents : 0)} />
      <Text style={s.muted}>€</Text>
    </View>
  );
}

export default function Budget() {
  const couple = useCouple();
  const membersQuery = useCallback(() => supabase.from('members').select('user_id, name, salary_cents'), []);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*').order('created_at'), []);
  const { rows: members } = useLive<Member>('members', membersQuery);
  const { rows: cats, loaded } = useLive<Category>('budget_categories', catQuery);
  const recQuery = useCallback(() => supabase.from('recurring').select('*'), []);
  const { rows: recurring } = useLive<Recurring>('recurring', recQuery);
  const weekend = [0, 6].includes(new Date().getDay());
  const [name, setName] = useState('');

  const income = members.reduce((t, m) => t + m.salary_cents, 0);
  const planned = cats.reduce((t, k) => t + k.limit_cents, 0);
  const left = income - planned;
  const suggestions = SUGGESTIONS.map(([icon, k]) => [icon, tk(`sug.${k}`)] as const)
    .filter(([, n]) => !cats.some((k) => k.name === n));

  const addCategory = (icon: IconName, n: string) => {
    if (!n.trim()) return;
    save(supabase.from('budget_categories').insert({ couple_id: couple.coupleId, name: n.trim(), icon }));
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={[s.card, { backgroundColor: c.accent, borderColor: c.accent }]}>
        <Text style={[s.label, { color: c.onAccent, opacity: 0.8 }]}>{t('leftToPlan')}</Text>
        <Text style={[s.hero, { color: c.onAccent }]}>{euros(left)}</Text>
        <Progress ratio={income ? planned / income : 0} color={left < 0 ? c.warning : c.onAccent} track="rgba(255,255,255,0.25)" height={8} />
        <Text style={{ fontFamily: f.body, color: c.onAccent, opacity: 0.9 }}>
          {left < 0 ? t('overIncome', { x: euros(-left) }) : t('plannedOf', { a: euros(planned), b: euros(income) })}
        </Text>
      </View>

      {weekend && (
        <Pressable onPress={() => router.push('/summary')} style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.7 : 1 }]}>
          <IconBubble name="sparkles-outline" />
          <View style={{ flex: 1 }}>
            <Text style={s.strong}>{t('weekSummary')}</Text>
            <Text style={s.muted}>{t('summaryTeaser')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.muted} />
        </Pressable>
      )}

      <View style={s.card}>
        <Text style={s.label}>{t('income')}</Text>
        {members.map((m) => (
          <View key={m.user_id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={s.strong}>{m.name}{m.user_id === couple.me.user_id ? t('youSuffix') : ''}</Text>
            <AmountInput key={m.salary_cents} cents={m.salary_cents} editable={m.user_id === couple.me.user_id}
              onSave={(v) => save(supabase.from('members').update({ salary_cents: v }).eq('user_id', m.user_id))} />
          </View>
        ))}
      </View>

      <View style={[s.card, { gap: 0 }]}>
        <Text style={[s.label, { marginBottom: 4 }]}>{t('caps')}</Text>
        {!loaded && <Skeleton />}
        {loaded && cats.length === 0 && (
          <Text style={[s.muted, { paddingVertical: 8 }]}>{t('capsEmpty')}</Text>
        )}
        {cats.map((k, i) => (
          <Pressable key={k.id} style={[s.row, i === cats.length - 1 && { borderBottomWidth: 0 }]}
            onLongPress={() => itemMenu('budget_categories', k, k.name, { linked: async () => {
              // Deleting a category detaches its expenses and recurring items: undo re-attaches them.
              const [e, r] = await Promise.all([supabase.from('expenses').select('*').eq('category_id', k.id), supabase.from('recurring').select('*').eq('category_id', k.id)]);
              return [{ table: 'expenses', rows: e.data ?? [] }, { table: 'recurring', rows: r.data ?? [] }];
            } })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <IconBubble name={k.icon as IconName} />
              <Text style={s.strong} numberOfLines={1}>{k.name}</Text>
            </View>
            <AmountInput key={k.limit_cents} cents={k.limit_cents}
              onSave={(v) => save(supabase.from('budget_categories').update({ limit_cents: v }).eq('id', k.id))} />
          </Pressable>
        ))}
      </View>

      <Pressable onPress={() => router.push('/goals')} style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.7 : 1 }]}>
        <IconBubble name="airplane-outline" color={c.success} />
        <View style={{ flex: 1 }}>
          <Text style={s.strong}>{t('goals')}</Text>
          <Text style={s.muted} numberOfLines={2}>{t('goalsEmpty')}</Text>
        </View>
        <Text style={[s.link, { padding: 0 }]}>{t('manage')}</Text>
      </Pressable>

      <Pressable onPress={() => router.push('/recurring')} style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.7 : 1 }]}>
        <IconBubble name="repeat-outline" />
        <View style={{ flex: 1 }}>
          <Text style={s.strong}>{t('recurring')}</Text>
          <Text style={s.muted} numberOfLines={2}>
            {recurring.length ? t('recurringDesc', { x: euros(recurring.reduce((sum, r) => sum + r.amount_cents, 0)) }) : t('recurringEmpty')}
          </Text>
        </View>
        <Text style={[s.link, { padding: 0 }]}>{t('manage')}</Text>
      </Pressable>

      {suggestions.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={s.label}>{t('addCat')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {suggestions.map(([icon, n]) => <Chip key={n} icon={icon} label={n} on={false} onPress={() => addCategory(icon, n)} />)}
          </View>
        </View>
      )}
      <TextInput style={s.input} placeholder={t('otherCatPh')} placeholderTextColor={c.muted}
        value={name} onChangeText={setName} returnKeyType="done"
        onSubmitEditing={() => { addCategory('pricetag-outline', name); setName(''); }} />
      {cats.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('catHint')}</Text>}
    </ScrollView>
  );
}
