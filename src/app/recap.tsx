import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Rings } from '@/components/Logo';
import { colorOf, payerOf, useCouple } from '@/lib/couple';
import { isoDay } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { euros } from '@/lib/money';
import { supabase, type Category, type Expense, type GoalDeposit } from '@/lib/supabase';
import { c, f, s, type IconName } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

// Each page's content rises in when the page comes into view.
function Reveal({ active, children }: { active: boolean; children: ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active) return v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [active, v]);
  return (
    <Animated.View style={{ gap: 12, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

const Big = ({ children, on }: { children: ReactNode; on?: boolean }) =>
  <Text style={[s.hero, { fontSize: 52, lineHeight: 58, color: on ? c.onAccent : c.text }]}>{children}</Text>;
const Line = ({ children, on }: { children: ReactNode; on?: boolean }) =>
  <Text style={{ fontFamily: f.body, fontSize: 18, lineHeight: 26, color: on ? c.onAccent : c.muted }}>{children}</Text>;
const Kicker = ({ icon, children, on }: { icon: IconName; children: ReactNode; on?: boolean }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Ionicons name={icon} size={18} color={on ? c.onAccent : c.accent} />
    <Text style={[s.label, { color: on ? c.onAccent : c.accent }]}>{children}</Text>
  </View>
);

// Monthly "wrapped": last month told in a few full-screen pages.
export default function Recap() {
  const couple = useCouple();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [range] = useState(() => {
    const d = new Date();
    return { prev: new Date(d.getFullYear(), d.getMonth() - 2, 1), start: new Date(d.getFullYear(), d.getMonth() - 1, 1), end: new Date(d.getFullYear(), d.getMonth(), 1) };
  });
  const from = isoDay(range.start), to = isoDay(range.end), prevFrom = isoDay(range.prev);
  const expQuery = useCallback(() => supabase.from('expenses').select('*').gte('spent_on', prevFrom).lt('spent_on', to), [prevFrom, to]);
  const evQuery = useCallback(() => supabase.from('events').select('id').gte('day', from).lt('day', to), [from, to]);
  const depQuery = useCallback(() => supabase.from('goal_deposits').select('*').gte('created_at', range.start.toISOString()).lt('created_at', range.end.toISOString()), [range]);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*'), []);
  const { rows: all, loaded } = useLive<Expense>('expenses', expQuery);
  const { rows: events } = useLive<{ id: string }>('events', evQuery);
  const { rows: deposits } = useLive<GoalDeposit>('goal_deposits', depQuery);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);

  const month = all.filter((e) => e.spent_on >= from);
  const sum = (xs: { amount_cents: number }[]) => xs.reduce((n, e) => n + e.amount_cents, 0);
  const total = sum(month);
  const before = sum(all.filter((e) => e.spent_on < from));
  const change = before ? Math.round(((total - before) / before) * 100) : null;
  const byCat = cats.map((k) => ({ k, v: sum(month.filter((e) => e.category_id === k.id)) })).sort((a, b) => b.v - a.v);
  const top = byCat[0]?.v ? byCat[0] : null;
  const biggest = [...month].sort((a, b) => b.amount_cents - a.amount_cents)[0];
  const people = [couple.me, couple.partner].filter((m) => !!m);
  const saved = sum(deposits);
  const name = range.start.toLocaleDateString(locale(), { month: 'long' });
  const next = range.end.toLocaleDateString(locale(), { month: 'long' });

  const pages: { on?: boolean; body: ReactNode }[] = [
    { on: true, body: <>
      <Rings size={64} a={c.onAccent} />
      <Big on>{t('recapTitle', { m: name })}</Big>
      <Line on>{couple.me.name}{couple.partner ? ` & ${couple.partner.name}` : ''} · {t('recapSwipe')}</Line>
    </> },
    { body: <>
      <Kicker icon="wallet-outline">{t('recapSpent')}</Kicker>
      <Big>{euros(total)}</Big>
      <Line>{total === 0 ? t('recapNoExpense') : change === null ? t('recapCount', { n: month.length })
        : t(change > 0 ? 'recapMore' : 'recapLess', { p: Math.abs(change), m: range.prev.toLocaleDateString(locale(), { month: 'long' }) })}</Line>
    </> },
    ...(top ? [{ on: true, body: <>
      <Kicker on icon={top.k.icon as IconName}>{t('recapTopCat')}</Kicker>
      <Big on>{top.k.name}</Big>
      <Line on>{t('recapTopCatLine', { x: euros(top.v), p: Math.round((top.v / total) * 100) })}</Line>
    </> }] : []),
    ...(biggest ? [{ body: <>
      <Kicker icon="flame-outline">{t('recapBiggest')}</Kicker>
      <Big>{euros(biggest.amount_cents)}</Big>
      <Line>{[biggest.note || cats.find((k) => k.id === biggest.category_id)?.name,
        new Date(biggest.spent_on + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long' }),
        payerOf(couple, biggest.paid_by)].filter(Boolean).join(' · ')}</Line>
    </> }] : []),
    ...(total && people.length > 1 ? [{ body: <>
      <Kicker icon="people-outline">{t('recapWhoPaid')}</Kicker>
      {people.map((p) => {
        const v = sum(month.filter((e) => e.paid_by === p.user_id));
        return (
          <View key={p.user_id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[s.strong, { fontSize: 20 }]}>{p.name}</Text>
              <Text style={[s.num, { fontSize: 20 }]}>{euros(v)}</Text>
            </View>
            <View style={{ height: 14, borderRadius: 7, backgroundColor: c.accentSoft, overflow: 'hidden' }}>
              <View style={{ width: `${(v / total) * 100}%`, height: '100%', backgroundColor: colorOf(couple, p.user_id) ?? c.accent }} />
            </View>
          </View>
        );
      })}
    </> }] : []),
    { on: true, body: <>
      <Kicker on icon="sparkles-outline">{t('recapMoments')}</Kicker>
      {saved > 0 && <Big on>{t('recapSaved', { x: euros(saved) })}</Big>}
      <Line on>{t('recapEvents', { n: events.length })}</Line>
      <Line on>{t('recapNext', { m: next })}</Line>
      <Pressable onPress={() => router.back()} style={[s.button, { backgroundColor: c.onAccent, marginTop: 12 }]}>
        <Text style={[s.buttonText, { color: c.accent }]}>{t('recapDone')}</Text>
      </Pressable>
    </> },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: pages[page]?.on ? c.accent : c.bg }}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {pages.map((p, i) => (
          <View key={i} style={{ width, padding: 28, paddingTop: insets.top + 72, backgroundColor: p.on ? c.accent : c.bg }}>
            {loaded && <Reveal active={page === i}>{p.body}</Reveal>}
          </View>
        ))}
      </ScrollView>
      <View style={{ position: 'absolute', top: insets.top + 16, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {pages.map((_, i) => (
          <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: pages[page]?.on ? c.onAccent : c.accent, opacity: i <= page ? 1 : 0.3 }} />
        ))}
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel={t('close')} style={{ marginLeft: 12 }}>
          <Ionicons name="close" size={24} color={pages[page]?.on ? c.onAccent : c.text} />
        </Pressable>
      </View>
    </View>
  );
}
