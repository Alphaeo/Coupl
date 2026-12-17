import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import EmptyState from '@/components/EmptyState';
import PersonTag from '@/components/PersonTag';
import Progress from '@/components/Progress';
import { colorOf, useCouple, type Couple } from '@/lib/couple';
import { done as doneFeedback } from '@/lib/feedback';
import { locale, t } from '@/lib/i18n';
import { euros, parseCents } from '@/lib/money';
import { supabase, type Goal, type GoalDeposit } from '@/lib/supabase';
import { c, s } from '@/lib/ui';
import { itemMenu, save } from '@/lib/undo';
import { useLive } from '@/lib/useLive';

// Months left until the due date, counting the current one (min 1).
const monthsUntil = (iso: string) => {
  const d = new Date(iso + 'T00:00'), now = new Date();
  return Math.max(1, (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth() + 1);
};

function GoalCard({ goal, deposits, couple }: { goal: Goal; deposits: GoalDeposit[]; couple: Couple }) {
  const [custom, setCustom] = useState('');
  const mine = deposits.filter((d) => d.goal_id === goal.id);
  const saved = mine.reduce((sum, d) => sum + d.amount_cents, 0);
  const people = [couple.me, couple.partner].filter((m) => !!m);
  const reached = saved >= goal.target_cents;

  const deposit = (cents: number | null) => {
    if (!cents) return;
    doneFeedback();
    save(supabase.from('goal_deposits').insert({ couple_id: couple.coupleId, goal_id: goal.id, member_id: couple.me.user_id, amount_cents: cents }));
    setCustom('');
  };

  return (
    <Pressable style={s.card} onLongPress={() => itemMenu('goals', goal, goal.name, { linked: async () => [{ table: 'goal_deposits', rows: mine }] })}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <Text style={[s.h2, { flex: 1 }]} numberOfLines={2}>{goal.name}</Text>
        {goal.due_on && (
          <Text style={s.muted}>{t('dueOn', { d: new Date(goal.due_on + 'T00:00').toLocaleDateString(locale(), { month: 'short', year: 'numeric' }) })}</Text>
        )}
      </View>
      <Text style={s.hero}>{euros(saved)}</Text>
      {/* One segment per person, in their colour, so each one's share is visible. */}
      <View style={{ height: 10, borderRadius: 5, backgroundColor: c.accentSoft, overflow: 'hidden', flexDirection: 'row' }}>
        {people.map((p) => {
          const part = mine.filter((d) => d.member_id === p.user_id).reduce((sum, d) => sum + d.amount_cents, 0);
          return <View key={p.user_id} style={{ width: `${Math.max(0, Math.min(part / goal.target_cents, 1)) * 100}%`, backgroundColor: colorOf(couple, p.user_id) ?? c.accent }} />;
        })}
      </View>
      <Progress ratio={saved / goal.target_cents} color={reached ? c.success : c.accent} height={4} />
      <Text style={s.muted}>
        {reached ? t('goalReached') : t('savedOf', { saved: euros(saved), target: euros(goal.target_cents) })}
        {!reached && goal.due_on ? ` · ${t('perMonthNeeded', { x: euros(Math.ceil((goal.target_cents - saved) / monthsUntil(goal.due_on))) })}` : ''}
      </Text>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        {people.map((p) => (
          <View key={p.user_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <PersonTag couple={couple} userId={p.user_id} />
            <Text style={s.muted}>{euros(mine.filter((d) => d.member_id === p.user_id).reduce((sum, d) => sum + d.amount_cents, 0))}</Text>
          </View>
        ))}
      </View>
      {!reached && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {[2000, 5000, 10000].map((v) => <Chip key={v} icon="add" label={euros(v)} on={false} onPress={() => deposit(v)} />)}
          <TextInput style={[s.input, { flex: 1, minWidth: 110, paddingVertical: 8 }]} keyboardType="decimal-pad"
            placeholder={t('depositPh')} placeholderTextColor={c.muted} value={custom} onChangeText={setCustom}
            onSubmitEditing={() => deposit(parseCents(custom))} returnKeyType="done" />
        </View>
      )}
    </Pressable>
  );
}

export default function Goals() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('goals').select('*').order('created_at'), []);
  const depQuery = useCallback(() => supabase.from('goal_deposits').select('*'), []);
  const { rows: goals, loaded } = useLive<Goal>('goals', query);
  const { rows: deposits } = useLive<GoalDeposit>('goal_deposits', depQuery);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [due, setDue] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function add() {
    const cents = parseCents(target);
    if (!name.trim()) return setError(t('needLabel'));
    if (!cents) return setError(t('badAmount'));
    const m = due.trim().match(/^(\d{1,2})\/(\d{4})$/);
    if (due.trim() && (!m || +m[1] < 1 || +m[1] > 12)) return setError(t('badDue'));
    const { error } = await supabase.from('goals').insert({
      couple_id: couple.coupleId, name: name.trim(), target_cents: cents,
      due_on: m ? `${m[2]}-${m[1].padStart(2, '0')}-01` : null,
    });
    if (error) return setError(error.message);
    doneFeedback();
    setName(''); setTarget(''); setDue(''); setError(null);
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      {loaded && goals.length === 0 && <View style={s.card}><EmptyState icon="airplane-outline" text={t('goalsEmpty')} /></View>}
      {goals.map((g) => <GoalCard key={g.id} goal={g} deposits={deposits} couple={couple} />)}
      {goals.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('goalHint')}</Text>}

      <View style={s.card}>
        <Text style={s.label}>{t('newGoal')}</Text>
        <TextInput style={s.input} placeholder={t('goalNamePh')} placeholderTextColor={c.muted} value={name} onChangeText={setName} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput style={[s.input, { flex: 1 }]} placeholder={t('goalTargetPh')} placeholderTextColor={c.muted}
            keyboardType="decimal-pad" value={target} onChangeText={setTarget} />
          <TextInput style={[s.input, { flex: 1 }]} placeholder={t('goalDuePh')} placeholderTextColor={c.muted}
            keyboardType="numbers-and-punctuation" value={due} onChangeText={setDue} />
        </View>
        {error && <Text style={s.error}>{error}</Text>}
        <Pressable style={s.button} onPress={add}><Text style={s.buttonText}>{t('createGoal')}</Text></Pressable>
      </View>
    </ScrollView>
  );
}
