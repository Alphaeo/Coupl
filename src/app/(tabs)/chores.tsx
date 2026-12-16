import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import IconBubble from '@/components/IconBubble';
import Skeleton from '@/components/Skeleton';
import { nameOf, useCouple, type Couple } from '@/lib/couple';
import { weekStart } from '@/lib/dates';
import { t as tr, tk } from '@/lib/i18n';
import { supabase, type Chore, type Grocery } from '@/lib/supabase';
import { c, f, s, type IconName } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

// Each chore category gets its own muted hue so tiles are scannable at a glance.
// Keys are stored in chores.category (French codes); labels come from i18n.
const CATEGORIES: Record<string, { icon: IconName; color: string }> = {
  Cuisine: { icon: 'restaurant-outline', color: '#C9822B' },
  Ménage: { icon: 'sparkles-outline', color: '#2F7FBF' },
  Linge: { icon: 'shirt-outline', color: '#7B61C4' },
  Courses: { icon: 'basket-outline', color: '#2F855A' },
  Admin: { icon: 'document-text-outline', color: '#5F6C83' },
  Maison: { icon: 'hammer-outline', color: '#B55A3C' },
};
const cat = (name: string) => CATEGORIES[name] ?? CATEGORIES.Maison;

// Weekly chores reset every Monday; one-off chores stay done once done.
const isDone = (t: Chore) => !!t.done_at && (!t.weekly || new Date(t.done_at) >= weekStart());

function ChoreRow({ t, couple, onAccent, last }: { t: Chore; couple: Couple; onAccent?: boolean; last?: boolean }) {
  const done = isDone(t);
  const ink = onAccent ? c.onAccent : c.text;
  const toggle = () =>
    supabase.from('chores').update({ done_at: done ? null : new Date().toISOString() }).eq('id', t.id).then();
  // Tap on the name cycles who's assigned: nobody -> me -> partner -> nobody.
  const cycle = () => {
    const order = [null, couple.me.user_id, couple.partner?.user_id ?? null];
    supabase.from('chores').update({ assigned_to: order[(order.indexOf(t.assigned_to) + 1) % order.length] }).eq('id', t.id).then();
  };
  return (
    <View style={[s.row, { borderColor: onAccent ? 'rgba(255,255,255,0.2)' : c.line }, last && { borderBottomWidth: 0 }]}>
      <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={toggle}
        onLongPress={() => supabase.from('chores').delete().eq('id', t.id).then()}
        accessibilityRole="checkbox" accessibilityState={{ checked: done }}>
        <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24}
          color={onAccent ? c.onAccent : done ? c.success : cat(t.category).color} />
        <Text style={[s.text, { color: ink, flex: 1 }, done && { opacity: 0.55, textDecorationLine: 'line-through' }]}>
          {t.title}
        </Text>
      </Pressable>
      <Pressable onPress={cycle} hitSlop={6} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6,
        backgroundColor: onAccent ? 'rgba(255,255,255,0.18)' : c.accentSoft }}>
        <Text style={{ fontFamily: f.bodyBold, fontSize: 13, color: onAccent ? c.onAccent : c.accent }}>
          {t.assigned_to ? nameOf(couple, t.assigned_to) : tr('who')}
        </Text>
      </Pressable>
    </View>
  );
}

// Shared shopping list: type several items at once, one per line.
function GroceryList({ items, coupleId }: { items: Grocery[]; coupleId: string }) {
  const [text, setText] = useState('');
  async function add() {
    const rows = text.split('\n').map((x) => x.trim()).filter(Boolean).map((item) => ({ couple_id: coupleId, item }));
    if (!rows.length) return;
    const { error } = await supabase.from('groceries').insert(rows);
    if (!error) setText('');
  }
  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <View style={[s.card, { gap: 0 }]}>
      <Text style={[s.label, { marginBottom: 4 }]}>{tr('groceries')}</Text>
      {items.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{tr('groceriesEmpty')}</Text>}
      {sorted.map((g, i) => (
        <Pressable key={g.id} style={[s.row, i === sorted.length - 1 && { borderBottomWidth: 0 }]}
          onPress={() => supabase.from('groceries').update({ done: !g.done }).eq('id', g.id).then()}
          onLongPress={() => supabase.from('groceries').delete().eq('id', g.id).then()}
          accessibilityRole="checkbox" accessibilityState={{ checked: g.done }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name={g.done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={g.done ? c.success : CATEGORIES.Courses.color} />
            <Text style={[s.text, { flex: 1 }, g.done && { opacity: 0.55, textDecorationLine: 'line-through' }]}>{g.item}</Text>
          </View>
        </Pressable>
      ))}
      <TextInput style={[s.input, { marginTop: 12, minHeight: 88, textAlignVertical: 'top' }]} multiline
        placeholder={tr('groceriesPh')} placeholderTextColor={c.muted} value={text} onChangeText={setText} />
      <Pressable style={[s.button, { marginTop: 12 }]} onPress={add}><Text style={s.buttonText}>{tr('addItems')}</Text></Pressable>
      {items.some((g) => g.done) && (
        <Text style={s.link} onPress={() => supabase.from('groceries').delete().eq('done', true).then()}>{tr('clearDone')}</Text>
      )}
    </View>
  );
}

export default function Chores() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('chores').select('*').order('created_at'), []);
  const { rows, loaded } = useLive<Chore>('chores', query);
  const gQuery = useCallback(() => supabase.from('groceries').select('id, item, done').order('created_at'), []);
  const { rows: groceries } = useLive<Grocery>('groceries', gQuery);
  const toBuy = groceries.filter((g) => !g.done).length;
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Ménage');
  const [weekly, setWeekly] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);

  async function add() {
    if (!title.trim()) return;
    await supabase.from('chores').insert({ couple_id: couple.coupleId, title: title.trim(), category, weekly });
    setTitle('');
  }

  const weeklies = rows.filter((t) => t.weekly);
  const weekDone = weeklies.filter(isDone).length;
  const others = rows.filter((t) => !t.weekly && (!filter || t.category === filter))
    .sort((a, b) => Number(isDone(a)) - Number(isDone(b)));

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={[s.card, { backgroundColor: c.accent, borderColor: c.accent, gap: 8 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={[s.h2, { color: c.onAccent }]}>{tr('thisWeek')}</Text>
          <Text style={{ fontFamily: f.bodyBold, color: c.onAccent, fontVariant: ['tabular-nums'] }}>
            {weekDone}/{weeklies.length}
          </Text>
        </View>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
          <View style={{ height: 6, backgroundColor: c.onAccent, width: `${weeklies.length ? (weekDone / weeklies.length) * 100 : 0}%` }} />
        </View>
        {weeklies.length === 0
          ? <Text style={{ fontFamily: f.body, color: c.onAccent, opacity: 0.9 }}>
              {tr('weeklyEmpty')}
            </Text>
          : weeklies.map((t, i) => <ChoreRow key={t.id} t={t} couple={couple} onAccent last={i === weeklies.length - 1} />)}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {Object.entries(CATEGORIES).map(([name, { icon, color }]) => {
          const todo = rows.filter((t) => !t.weekly && t.category === name && !isDone(t)).length;
          const on = filter === name;
          return (
            <Pressable key={name} onPress={() => setFilter(on ? null : name)}
              accessibilityRole="button" accessibilityState={{ selected: on }}
              style={({ pressed }) => ({
                width: '31.5%', aspectRatio: 1.05, borderRadius: 12, padding: 12, justifyContent: 'space-between',
                backgroundColor: on ? color : c.surface, borderWidth: 1, borderColor: on ? color : c.line,
                opacity: pressed ? 0.8 : 1,
              })}>
              {on ? <Ionicons name={icon} size={24} color={c.onAccent} /> : <IconBubble name={icon} color={color} size={36} />}
              <View>
                <Text style={{ fontFamily: f.bodyBold, fontSize: 14, color: on ? c.onAccent : c.text }}>{tk(`cat.${name}`)}</Text>
                <Text style={{ fontFamily: f.body, fontSize: 12, color: on ? c.onAccent : c.muted }}>
                  {name === 'Courses' && toBuy ? tr('nToBuy', { n: toBuy }) : todo === 0 ? tr('nothingTodo') : tr('nTodo', { n: todo })}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {filter === 'Courses' && <GroceryList items={groceries} coupleId={couple.coupleId} />}

      <View style={[s.card, { gap: 0 }]}>
        <Text style={[s.label, { marginBottom: 4 }]}>{filter ? tk(`cat.${filter}`) : tr('allChores')}</Text>
        {!loaded && <Skeleton />}
        {loaded && others.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{tr('choresEmpty')}</Text>}
        {others.map((t, i) => <ChoreRow key={t.id} t={t} couple={couple} last={i === others.length - 1} />)}
      </View>

      <View style={s.card}>
        <Text style={s.label}>{tr('newChore')}</Text>
        <TextInput style={s.input} placeholder={tr('chorePh')} placeholderTextColor={c.muted}
          value={title} onChangeText={setTitle} onSubmitEditing={add} returnKeyType="done" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Object.entries(CATEGORIES).map(([name, { icon, color }]) => (
            <Chip key={name} icon={icon} label={tk(`cat.${name}`)} color={color} on={category === name} onPress={() => setCategory(name)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={s.text}>{tr('weekly')}</Text>
          <Switch value={weekly} onValueChange={setWeekly} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.surface} />
        </View>
        <Pressable style={s.button} onPress={add}><Text style={s.buttonText}>{tr('addChore')}</Text></Pressable>
      </View>
      <Text style={[s.muted, { textAlign: 'center' }]}>{tr('tapHint')}</Text>
    </ScrollView>
  );
}
