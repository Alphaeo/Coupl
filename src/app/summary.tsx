import { useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';
import IconBubble from '@/components/IconBubble';
import { kindOf } from '@/lib/appointments';
import { assigneeOf, nameOf, useCouple } from '@/lib/couple';
import { isoDay, monthStart, weekIndex, weekStart } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { euros } from '@/lib/money';
import { supabase, type CalendarEvent, type Category, type Chore, type Expense } from '@/lib/supabase';
import { c, s } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

// Weekly summary: spending, chores done, what's coming. Computed on the phone from the shared data.
export default function Summary() {
  const couple = useCouple();
  const monday = weekStart();
  const today = isoDay(new Date());
  const now = new Date();
  const in7 = isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7));
  const expQuery = useCallback(() => supabase.from('expenses').select('*').gte('spent_on', monthStart()), []);
  const choreQuery = useCallback(() => supabase.from('chores').select('*'), []);
  const evQuery = useCallback(() => supabase.from('events').select('*').gte('day', today).lte('day', in7).order('day'), [today, in7]);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*'), []);
  const { rows: monthExpenses } = useLive<Expense>('expenses', expQuery);
  const { rows: chores } = useLive<Chore>('chores', choreQuery);
  const { rows: events } = useLive<CalendarEvent>('events', evQuery);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);

  const people = [couple.me, couple.partner].filter((m) => !!m);
  const week = monthExpenses.filter((e) => e.spent_on >= isoDay(monday));
  const weekTotal = week.reduce((sum, e) => sum + e.amount_cents, 0);
  // ponytail: "done by" = this week's assignee; chores don't record who ticked them.
  const doneThisWeek = chores.filter((ch) => ch.done_at && new Date(ch.done_at) >= monday);
  const weeklies = chores.filter((ch) => ch.weekly);
  const left = cats.reduce((sum, k) => sum + k.limit_cents, 0) - monthExpenses.reduce((sum, e) => sum + e.amount_cents, 0);

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]}>
      <View style={[s.card, { backgroundColor: c.accent, borderColor: c.accent }]}>
        <Text style={[s.label, { color: c.onAccent, opacity: 0.8 }]}>{t('weekSpent')}</Text>
        <Text style={[s.hero, { color: c.onAccent }]}>{euros(weekTotal)}</Text>
        {people.map((p) => (
          <View key={p.user_id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[s.text, { color: c.onAccent }]}>{p.name}</Text>
            <Text style={[s.num, { color: c.onAccent }]}>
              {euros(week.filter((e) => e.paid_by === p.user_id).reduce((sum, e) => sum + e.amount_cents, 0))}
            </Text>
          </View>
        ))}
      </View>

      <View style={s.card}>
        <Text style={s.label}>{t('monthLeft')}</Text>
        <Text style={[s.h1, { color: left < 0 ? c.danger : c.text }]}>{euros(left)}</Text>
      </View>

      <View style={s.card}>
        <Text style={s.label}>{t('choresDone')}</Text>
        <Text style={s.h2}>{t('choresDoneOf', { done: doneThisWeek.filter((ch) => ch.weekly).length, total: weeklies.length })} · {t('thisWeek')}</Text>
        {people.map((p) => (
          <View key={p.user_id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={s.text}>{p.name}</Text>
            <Text style={s.num}>{doneThisWeek.filter((ch) => assigneeOf(couple, ch, weekIndex()) === p.user_id).length}</Text>
          </View>
        ))}
      </View>

      <View style={[s.card, { gap: 0 }]}>
        <Text style={[s.label, { marginBottom: 4 }]}>{t('comingUp')}</Text>
        {events.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{t('nothingComing')}</Text>}
        {events.map((e, i) => (
          <View key={e.id} style={[s.row, i === events.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <IconBubble name={kindOf(e.kind)?.icon ?? 'time-outline'} />
              <View style={{ flex: 1 }}>
                <Text style={s.strong} numberOfLines={1}>{e.title}</Text>
                <Text style={s.muted}>
                  {[new Date(e.day + 'T00:00').toLocaleDateString(locale(), { weekday: 'long', day: 'numeric' }),
                    e.at?.slice(0, 5), e.who ? nameOf(couple, e.who) : t('both')].filter(Boolean).join(' · ')}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
