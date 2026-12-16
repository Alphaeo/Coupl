import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import IconBubble from '@/components/IconBubble';
import Skeleton from '@/components/Skeleton';
import { nameOf, useCouple } from '@/lib/couple';
import { isoDay } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { balance, euros, myShare } from '@/lib/money';
import { supabase, type Category, type CoupleSettings, type Expense, type Member } from '@/lib/supabase';
import { c, f, s, type IconName } from '@/lib/ui';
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

const monthOf = (offset: number) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() - offset, 1); };

// Six bars, oldest left; tapping one opens that month.
function MonthChart({ totals, selected, onSelect }: { totals: number[]; selected: number; onSelect: (offset: number) => void }) {
  const max = Math.max(...totals, 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 120 }}>
      {totals.map((v, i) => {
        const offset = totals.length - 1 - i;
        const on = offset === selected;
        return (
          <Pressable key={offset} onPress={() => onSelect(offset)} style={{ flex: 1, alignItems: 'center', gap: 6 }}
            accessibilityRole="button" accessibilityLabel={`${monthOf(offset).toLocaleDateString(locale(), { month: 'long' })} ${euros(v)}`}>
            <View style={{ width: '100%', height: Math.max(4, (v / max) * 90), borderRadius: 6,
              backgroundColor: on ? c.accent : c.accentSoft }} />
            <Text style={{ fontFamily: on ? f.bodyBold : f.body, fontSize: 12, color: on ? c.text : c.muted }}>
              {monthOf(offset).toLocaleDateString(locale(), { month: 'short' }).replace('.', '')}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Expenses() {
  const couple = useCouple();
  const [offset, setOffset] = useState(0); // 0 = this month
  const first = monthOf(offset);
  const monthName = first.toLocaleDateString(locale(), { month: 'long', year: 'numeric' });

  const query = useCallback(() => {
    const start = monthOf(offset);
    return supabase.from('expenses').select('*').gte('spent_on', isoDay(start))
      .lte('spent_on', isoDay(new Date(start.getFullYear(), start.getMonth() + 1, 0)))
      .order('spent_on', { ascending: false }).order('created_at', { ascending: false });
  }, [offset]);
  const chartFrom = isoDay(monthOf(5));
  const chartQuery = useCallback(() => supabase.from('expenses').select('id, amount_cents, spent_on').gte('spent_on', chartFrom), [chartFrom]);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*').order('created_at'), []);
  const settingsQuery = useCallback(() => supabase.from('couples').select('split_mode, split_pct, split_owner, settled_at'), []);
  const membersQuery = useCallback(() => supabase.from('members').select('user_id, name, salary_cents'), []);
  const { rows, loaded } = useLive<Expense>('expenses', query);
  const { rows: recent } = useLive<Pick<Expense, 'id' | 'amount_cents' | 'spent_on'>>('expenses', chartQuery);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);
  const { rows: [settings] } = useLive<CoupleSettings>('couples', settingsQuery);
  const { rows: members } = useLive<Member>('members', membersQuery);

  // Balance covers every expense since the last "we're even", whatever the month.
  const settledAt = settings?.settled_at;
  const openQuery = useCallback(() => {
    const q = supabase.from('expenses').select('*');
    return settledAt ? q.gt('created_at', settledAt) : q;
  }, [settledAt]);
  const { rows: open } = useLive<Expense>('expenses', openQuery);

  const salary = (id?: string) => members.find((m) => m.user_id === id)?.salary_cents ?? 0;
  const share = settings ? myShare(settings, couple.me.user_id, salary(couple.me.user_id), salary(couple.partner?.user_id)) : 0.5;
  const b = balance(open, couple.me.user_id, share);

  const totals = Array.from({ length: 6 }, (_, i) => {
    const m = isoDay(monthOf(5 - i)).slice(0, 7);
    return recent.filter((e) => e.spent_on.startsWith(m)).reduce((sum, e) => sum + e.amount_cents, 0);
  });
  const spentBy = (id: string) => rows.filter((e) => e.category_id === id).reduce((sum, e) => sum + e.amount_cents, 0);
  const total = rows.reduce((sum, e) => sum + e.amount_cents, 0);
  const planned = cats.reduce((sum, k) => sum + k.limit_cents, 0);
  const partner = couple.partner?.name ?? t('partner');
  const catOf = (id: string | null) => cats.find((k) => k.id === id);
  const openExpense = (id?: string) => router.push(id ? { pathname: '/add-expense', params: { id } } : '/add-expense');

  const settle = () => Alert.alert(t('settleUp'), t('settleConfirm'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('confirm'), onPress: () => {
      // ponytail: client clock; an expense created in the same seconds could land on the wrong side.
      supabase.from('couples').update({ settled_at: new Date().toISOString() }).eq('id', couple.coupleId).then();
    } },
  ]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <View style={s.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={s.label}>{offset === 0 ? t('spentMonth') : t('spentIn', { m: monthName })}</Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {[1, -1].map((n) => (
              <Pressable key={n} onPress={() => setOffset(offset + n)} disabled={offset + n < 0} hitSlop={8}
                accessibilityLabel={n > 0 ? t('prevMonth') : t('nextMonth')}
                style={{ width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: c.accentSoft, opacity: offset + n < 0 ? 0.35 : 1 }}>
                <Ionicons name={n > 0 ? 'chevron-back' : 'chevron-forward'} size={16} color={c.accent} />
              </Pressable>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={s.hero}>{euros(total)}</Text>
          {planned > 0 && <Text style={s.muted}>/ {euros(planned)}</Text>}
        </View>
        {planned > 0 && <Bar ratio={total / planned} over={total > planned} />}
      </View>

      <View style={s.card}>
        <Text style={s.label}>{t('sixMonths')}</Text>
        <MonthChart totals={totals} selected={offset} onSelect={setOffset} />
      </View>

      <View style={s.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconBubble name="swap-horizontal" />
          <View style={{ flex: 1 }}>
            <Text style={s.strong}>
              {b === 0 ? t('even') : b > 0 ? t('owesYou', { p: partner, x: euros(b) }) : t('youOwe', { p: partner, x: euros(-b) })}
            </Text>
            <Text style={s.muted}>
              {[settings && settings.split_mode !== 'equal' ? t('splitInfo', { p: Math.round(share * 100) }) : null,
                settledAt ? t('sinceDate', { d: shortDate(isoDay(new Date(settledAt))) }) : null].filter(Boolean).join(' · ') || t('splitEqual')}
            </Text>
          </View>
        </View>
        {b !== 0 && (
          <Pressable onPress={settle} style={({ pressed }) => [s.button, { backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
            <Text style={[s.buttonText, { color: c.accent }]}>{t('settleUp')}</Text>
          </Pressable>
        )}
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
        <Text style={[s.label, { marginBottom: 4 }]}>{offset === 0 ? t('latest') : t('expensesOf', { m: monthName })}</Text>
        {!loaded && <Skeleton />}
        {loaded && rows.length === 0 && offset > 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{t('noExpensesMonth')}</Text>}
        {loaded && rows.length === 0 && offset === 0 && (
          <View style={{ paddingVertical: 12, gap: 12 }}>
            <Text style={s.muted}>{t('noExpenses')}</Text>
            <Pressable style={s.button} onPress={() => openExpense()}><Text style={s.buttonText}>{t('addExpense')}</Text></Pressable>
          </View>
        )}
        {rows.map((e, i) => {
          const k = catOf(e.category_id);
          return (
            <Pressable key={e.id} onPress={() => openExpense(e.id)}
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
