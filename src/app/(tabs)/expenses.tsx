import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import IconBubble from '@/components/IconBubble';
import Skeleton from '@/components/Skeleton';
import { nameOf, useCouple } from '@/lib/couple';
import { monthStart } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { balance, euros } from '@/lib/money';
import { supabase, type Category, type Expense } from '@/lib/supabase';
import { c, s, type IconName } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

function Bar({ ratio, over }: { ratio: number; over: boolean }) {
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: c.accentSoft, overflow: 'hidden' }}>
      <View style={{ height: 6, width: `${Math.min(ratio, 1) * 100}%`, backgroundColor: over ? c.danger : c.accent }} />
    </View>
  );
}

const shortDate = (iso: string) =>
  new Date(iso + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

export default function Expenses() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('expenses').select('*')
    .gte('spent_on', monthStart()).order('spent_on', { ascending: false }).order('created_at', { ascending: false }), []);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*').order('created_at'), []);
  const { rows, loaded } = useLive<Expense>('expenses', query);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);

  const spentBy = (id: string) => rows.filter((e) => e.category_id === id).reduce((t, e) => t + e.amount_cents, 0);
  const total = rows.reduce((t, e) => t + e.amount_cents, 0);
  const planned = cats.reduce((t, k) => t + k.limit_cents, 0);
  const b = balance(rows, couple.me.user_id);
  const partner = couple.partner?.name ?? t('partner');
  const catOf = (id: string | null) => cats.find((k) => k.id === id);
  const open = (id?: string) => router.push(id ? { pathname: '/add-expense', params: { id } } : '/add-expense');

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <View style={s.card}>
        <Text style={s.label}>{t('spentMonth')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={s.hero}>{euros(total)}</Text>
          {planned > 0 && <Text style={s.muted}>/ {euros(planned)}</Text>}
        </View>
        {planned > 0 && <Bar ratio={total / planned} over={total > planned} />}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.bg, borderRadius: 8, padding: 10 }}>
          <Ionicons name="swap-horizontal" size={18} color={c.accent} />
          <Text style={s.text}>
            {b === 0 ? t('even') : b > 0 ? t('owesYou', { p: partner, x: euros(b) }) : t('youOwe', { p: partner, x: euros(-b) })}
          </Text>
        </View>
      </View>

      {cats.some((k) => k.limit_cents > 0 || spentBy(k.id) > 0) && (
        <View style={s.card}>
          <Text style={s.label}>{t('byCat')}</Text>
          {cats.filter((k) => k.limit_cents > 0 || spentBy(k.id) > 0).map((k) => {
            const spent = spentBy(k.id);
            const over = k.limit_cents > 0 && spent > k.limit_cents;
            return (
              <View key={k.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Ionicons name={k.icon as IconName} size={18} color={c.accent} />
                    <Text style={s.strong}>{k.name}</Text>
                  </View>
                  <Text style={[s.num, { fontSize: 14 }, over && { color: c.danger }]}>
                    {euros(spent)}{k.limit_cents ? <Text style={s.muted}> / {euros(k.limit_cents)}</Text> : null}
                  </Text>
                </View>
                {k.limit_cents > 0 && <Bar ratio={spent / k.limit_cents} over={over} />}
              </View>
            );
          })}
        </View>
      )}

      <View style={[s.card, { gap: 0 }]}>
        <Text style={[s.label, { marginBottom: 4 }]}>{t('latest')}</Text>
        {!loaded && <Skeleton />}
        {loaded && rows.length === 0 && (
          <View style={{ paddingVertical: 12, gap: 12 }}>
            <Text style={s.muted}>
              {t('noExpenses')}
            </Text>
            <Pressable style={s.button} onPress={() => open()}><Text style={s.buttonText}>{t('addExpense')}</Text></Pressable>
          </View>
        )}
        {rows.map((e, i) => {
          const k = catOf(e.category_id);
          return (
            <Pressable key={e.id} onPress={() => open(e.id)}
              style={({ pressed }) => [s.row, i === rows.length - 1 && { borderBottomWidth: 0 }, { opacity: pressed ? 0.6 : 1 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <IconBubble name={(k?.icon ?? 'pricetag-outline') as IconName} />
                <View style={{ flex: 1 }}>
                  <Text style={s.strong} numberOfLines={1}>{e.note || k?.name || t('noCategory')}</Text>
                  <Text style={s.muted}>{nameOf(couple, e.paid_by)} · {shortDate(e.spent_on)}</Text>
                </View>
              </View>
              <Text style={s.num}>{euros(e.amount_cents)}</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
