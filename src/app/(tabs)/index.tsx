import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import ChoreRow, { isDone } from '@/components/ChoreRow';
import IconBubble from '@/components/IconBubble';
import PersonTag from '@/components/PersonTag';
import Progress from '@/components/Progress';
import { kindOf } from '@/lib/appointments';
import { assigneeOf, useCouple } from '@/lib/couple';
import { isoDay, monthStart, weekIndex } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { euros } from '@/lib/money';
import { supabase, type CalendarEvent, type Category, type Chore, type Expense, type Goal, type GoalDeposit } from '@/lib/supabase';
import { c, f, s, type IconName } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

function Section({ title, href, children }: { title: string; href?: Href; children: ReactNode }) {
  return (
    <View style={[s.card, { gap: 0 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <Text style={s.label}>{title}</Text>
        {href && <Text style={[s.link, { padding: 0, fontSize: 14 }]} onPress={() => router.push(href)}>{t('seeAll')}</Text>}
      </View>
      {children}
    </View>
  );
}

function Action({ icon, label, onPress, primary }: { icon: IconName; label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.button, { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 8,
      backgroundColor: primary ? c.accent : c.accentSoft, opacity: pressed ? 0.75 : 1 }]}>
      <Ionicons name={icon} size={18} color={primary ? c.onAccent : c.accent} />
      <Text style={[s.buttonText, { color: primary ? c.onAccent : c.accent, fontSize: 15 }]}>{label}</Text>
    </Pressable>
  );
}

// Home: what matters today, at a glance; every block links to its tab.
export default function Home() {
  const couple = useCouple();
  const today = isoDay(new Date());
  const choreQuery = useCallback(() => supabase.from('chores').select('*').order('created_at'), []);
  const expQuery = useCallback(() => supabase.from('expenses').select('*').gte('spent_on', monthStart())
    .order('spent_on', { ascending: false }).order('created_at', { ascending: false }), []);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*'), []);
  const apptQuery = useCallback(() => supabase.from('events').select('*').not('kind', 'is', null)
    .gte('day', today).order('day').order('at', { nullsFirst: true }).limit(1), [today]);
  const goalQuery = useCallback(() => supabase.from('goals').select('*').order('created_at').limit(1), []);
  const depQuery = useCallback(() => supabase.from('goal_deposits').select('*'), []);
  const { rows: chores } = useLive<Chore>('chores', choreQuery);
  const { rows: expenses } = useLive<Expense>('expenses', expQuery);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);
  const { rows: [next] } = useLive<CalendarEvent>('events', apptQuery);
  const { rows: [goal] } = useLive<Goal>('goals', goalQuery);
  const { rows: deposits } = useLive<GoalDeposit>('goal_deposits', depQuery);

  const week = weekIndex();
  // My chores (or nobody's) that are still open, weekly first.
  const todo = chores.filter((ch) => !isDone(ch) && [couple.me.user_id, null].includes(assigneeOf(couple, ch, week)))
    .sort((a, b) => Number(b.weekly) - Number(a.weekly)).slice(0, 5);
  const spent = expenses.reduce((sum, e) => sum + e.amount_cents, 0);
  const planned = cats.reduce((sum, k) => sum + k.limit_cents, 0);
  const left = planned - spent;
  const now = new Date();
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const saved = goal ? deposits.filter((d) => d.goal_id === goal.id).reduce((sum, d) => sum + d.amount_cents, 0) : 0;
  const days = next ? Math.round((new Date(next.day + 'T00:00').getTime() - new Date(today + 'T00:00').getTime()) / 86400000) : 0;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <View style={{ gap: 2 }}>
        <Text style={s.h1}>{t('hello', { name: couple.me.name })}</Text>
        <Text style={[s.muted, { textTransform: 'capitalize' }]}>
          {now.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Action icon="add" label={t('add')} primary onPress={() => router.push('/add-expense')} />
        <Action icon="scan-outline" label={t('scanReceipt')} onPress={() => router.push({ pathname: '/add-expense', params: { scan: '1' } })} />
      </View>

      {now.getDate() <= 7 && (
        <Pressable onPress={() => router.push('/recap')} style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.7 : 1 }]}>
          <IconBubble name="sparkles-outline" />
          <View style={{ flex: 1 }}>
            <Text style={s.strong}>{t('recapReady', { m: new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString(locale(), { month: 'long' }) })}</Text>
            <Text style={s.muted}>{t('recapReadyBody')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.muted} />
        </Pressable>
      )}

      {planned > 0 && (
        <Pressable onPress={() => router.push('/expenses')} style={[s.card, { backgroundColor: c.accent, borderColor: c.accent, gap: 8 }]}>
          <Text style={[s.label, { color: c.onAccent, opacity: 0.8 }]}>{t('leftThisMonth')}</Text>
          <Text style={[s.hero, { color: c.onAccent }]}>{euros(left)}</Text>
          <Progress ratio={spent / planned} color={left < 0 ? c.warning : c.onAccent} track="rgba(255,255,255,0.25)" height={8} />
          {left > 0 && <Text style={{ fontFamily: f.body, color: c.onAccent, opacity: 0.9 }}>{t('perDay', { x: euros(Math.floor(left / daysLeft)) })}</Text>}
        </Pressable>
      )}

      <Section title={t('todayTodo')} href="/chores">
        {todo.length === 0
          ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
              <Ionicons name="checkmark-done-circle" size={24} color={c.success} />
              <Text style={s.muted}>{t('allDone')}</Text>
            </View>
          : todo.map((ch, i) => <ChoreRow key={ch.id} ch={ch} couple={couple} last={i === todo.length - 1} />)}
      </Section>

      <Section title={t('nextAppt')} href="/calendar">
        {next
          ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <IconBubble name={kindOf(next.kind)?.icon ?? 'calendar-outline'} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.strong} numberOfLines={1}>{next.title}</Text>
                <Text style={s.muted}>
                  {[days === 0 ? t('today') : days === 1 ? t('tomorrow') : t('inDays', { n: days }), next.at?.slice(0, 5)].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <PersonTag couple={couple} userId={next.who} none={t('both')} />
            </View>
          : <Text style={[s.muted, { paddingVertical: 8 }]}>{t('noUpcoming')}</Text>}
      </Section>

      {expenses.length > 0 && (
        <Section title={t('latest')} href="/expenses">
          {expenses.slice(0, 3).map((e, i) => (
            <View key={e.id} style={[s.row, i === Math.min(expenses.length, 3) - 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.strong} numberOfLines={1}>{e.note || cats.find((k) => k.id === e.category_id)?.name || t('noCategory')}</Text>
                <PersonTag couple={couple} userId={e.paid_by} none={t('formerMember')} />
              </View>
              <Text style={s.num}>{euros(e.amount_cents)}</Text>
            </View>
          ))}
        </Section>
      )}

      <Section title={t('goals')} href="/goals">
        {goal
          ? <View style={{ gap: 8, paddingVertical: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={s.strong}>{goal.name}</Text>
                <Text style={s.muted}>{t('savedOf', { saved: euros(saved), target: euros(goal.target_cents) })}</Text>
              </View>
              <Progress ratio={saved / goal.target_cents} color={c.success} height={8} />
            </View>
          : <Text style={[s.muted, { paddingVertical: 8 }]}>{t('goalsEmpty')}</Text>}
      </Section>
    </ScrollView>
  );
}
