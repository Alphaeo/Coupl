import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import EmptyState from '@/components/EmptyState';
import IconBubble from '@/components/IconBubble';
import PersonTag from '@/components/PersonTag';
import Progress from '@/components/Progress';
import Skeleton from '@/components/Skeleton';
import { payerOf, useCouple } from '@/lib/couple';
import { done as doneFeedback } from '@/lib/feedback';
import { isoDay } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { balance, euros, myShare } from '@/lib/money';
import { usePending } from '@/lib/outbox';
import { supabase, type Category, type CoupleSettings, type Expense, type Member } from '@/lib/supabase';
import { c, f, s, type IconName } from '@/lib/ui';
import { save } from '@/lib/undo';
import { useLive } from '@/lib/useLive';

const Bar = ({ ratio, over }: { ratio: number; over: boolean }) => <Progress ratio={ratio} color={over ? c.danger : c.accent} />;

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

  // Search covers every month (server side); the person and category filters apply to what is shown.
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Expense[] | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const pending = usePending();
  useEffect(() => {
    const term = q.trim();
    const timer = setTimeout(() => {
      if (!term) return setFound(null);
      supabase.from('expenses').select('*').ilike('note', `%${term}%`).order('spent_on', { ascending: false }).limit(100)
        .then(({ data }) => setFound(data ?? []));
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);
  const shown = (found ?? rows).filter((e) => (!who || e.paid_by === who) && (!catFilter || e.category_id === catFilter));
  const filtered = found !== null || who !== null || catFilter !== null;

  // CSV (";" so spreadsheet apps in French locales split the columns) shared as text: no file, no extra package.
  const exportCsv = () => {
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = shown.map((e) => [e.spent_on, (e.amount_cents / 100).toFixed(2).replace('.', ','),
      cell(catOf(e.category_id)?.name ?? ''), cell(payerOf(couple, e.paid_by)), cell(e.note ?? '')].join(';'));
    Share.share({ title: `Coupl ${monthName}`, message: [t('csvHeader'), ...lines].join('\n') });
  };

  const settle = () => Alert.alert(t('settleUp'), t('settleConfirm'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('confirm'), onPress: () => {
      // ponytail: client clock; an expense created in the same seconds could land on the wrong side.
      doneFeedback();
      save(supabase.from('couples').update({ settled_at: new Date().toISOString() }).eq('id', couple.coupleId));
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
              <Pressable key={k.id} style={{ gap: 6, opacity: catFilter && catFilter !== k.id ? 0.45 : 1 }}
                onPress={() => setCatFilter(catFilter === k.id ? null : k.id)} accessibilityState={{ selected: catFilter === k.id }}>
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
              </Pressable>
            );
          })}
        </View>
      )}

      <TextInput style={s.input} placeholder={t('searchPh')} placeholderTextColor={c.muted} value={q} onChangeText={setQ}
        returnKeyType="search" clearButtonMode="while-editing" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[couple.me, couple.partner].filter((m) => !!m).map((m) => (
          <Chip key={m.user_id} icon="person-outline" label={m.name} on={who === m.user_id} onPress={() => setWho(who === m.user_id ? null : m.user_id)} />
        ))}
        {catFilter && <Chip icon="close" label={catOf(catFilter)?.name ?? ''} on onPress={() => setCatFilter(null)} />}
      </View>
      {pending > 0 && <Text style={[s.muted, { color: c.warning }]}>{t('pendingSync', { n: pending })}</Text>}

      <View style={[s.card, { gap: 0 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <Text style={s.label}>{found ? t('searchResults', { n: shown.length }) : offset === 0 ? t('latest') : t('expensesOf', { m: monthName })}</Text>
          {shown.length > 0 && <Text style={[s.link, { padding: 0, fontSize: 14 }]} onPress={exportCsv}>{t('exportCsv')}</Text>}
        </View>
        {filtered && shown.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{t('noMatch')}</Text>}
        {!loaded && <Skeleton />}
        {!filtered && loaded && rows.length === 0 && offset > 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{t('noExpensesMonth')}</Text>}
        {!filtered && loaded && rows.length === 0 && offset === 0 && (
          <EmptyState icon="receipt-outline" text={t('noExpenses')}>
            <Pressable style={[s.button, { alignSelf: 'stretch' }]} onPress={() => openExpense()}><Text style={s.buttonText}>{t('addExpense')}</Text></Pressable>
          </EmptyState>
        )}
        {shown.map((e, i) => {
          const k = catOf(e.category_id);
          return (
            <Pressable key={e.id} onPress={() => openExpense(e.id)}
              style={({ pressed }) => [s.row, i === shown.length - 1 && { borderBottomWidth: 0 }, { opacity: pressed ? 0.6 : 1 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <IconBubble name={(k?.icon ?? 'pricetag-outline') as IconName} />
                <View style={{ flex: 1 }}>
                  <Text style={s.strong} numberOfLines={1}>{e.note || k?.name || t('noCategory')}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <PersonTag couple={couple} userId={e.paid_by} none={t('formerMember')} />
                    <Text style={s.muted}>· {shortDate(e.spent_on)}</Text>
                  </View>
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
