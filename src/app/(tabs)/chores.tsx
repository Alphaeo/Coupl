import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import ChoreRow, { CATEGORIES, isDone } from '@/components/ChoreRow';
import Chip from '@/components/Chip';
import EmptyState from '@/components/EmptyState';
import IconBubble from '@/components/IconBubble';
import Progress from '@/components/Progress';
import Skeleton from '@/components/Skeleton';
import { useCouple } from '@/lib/couple';
import { done as doneFeedback, tick } from '@/lib/feedback';
import { t as tr, tk } from '@/lib/i18n';
import { supabase, type Chore, type Grocery } from '@/lib/supabase';
import { removeWithUndo, save } from '@/lib/undo';
import { c, f, s } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

// Shared shopping list: type several items at once, one per line.
function GroceryList({ items, coupleId }: { items: Grocery[]; coupleId: string }) {
  const [text, setText] = useState('');
  async function add() {
    const rows = text.split('\n').map((x) => x.trim()).filter(Boolean).map((item) => ({ couple_id: coupleId, item }));
    if (!rows.length) return;
    const { error } = await supabase.from('groceries').insert(rows);
    if (!error) { setText(''); doneFeedback(); }
  }
  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <View style={[s.card, { gap: 0 }]}>
      <Text style={[s.label, { marginBottom: 4 }]}>{tr('groceries')}</Text>
      {items.length === 0 && <EmptyState icon="basket-outline" text={tr('groceriesEmpty')} />}
      {sorted.map((g, i) => (
        <Pressable key={g.id} style={[s.row, i === sorted.length - 1 && { borderBottomWidth: 0 }]}
          onPress={() => { tick(); save(supabase.from('groceries').update({ done: !g.done }).eq('id', g.id)); }}
          onLongPress={() => removeWithUndo('groceries', g, g.item)}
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
        <Text style={s.link} onPress={() => save(supabase.from('groceries').delete().eq('done', true))}>{tr('clearDone')}</Text>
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
  const [rotate, setRotate] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);

  async function add() {
    if (!title.trim()) return;
    const { error } = await supabase.from('chores').insert({
      couple_id: couple.coupleId, title: title.trim(), category, weekly, rotate: weekly && rotate,
      assigned_to: weekly && rotate ? couple.me.user_id : null,
    });
    if (!error) { setTitle(''); doneFeedback(); }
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
        <Progress ratio={weeklies.length ? weekDone / weeklies.length : 0} color={c.onAccent} track="rgba(255,255,255,0.25)" />
        {weeklies.length === 0
          ? <Text style={{ fontFamily: f.body, color: c.onAccent, opacity: 0.9 }}>
              {tr('weeklyEmpty')}
            </Text>
          : weeklies.map((ch, i) => <ChoreRow key={ch.id} ch={ch} couple={couple} onAccent last={i === weeklies.length - 1} />)}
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
        {others.map((ch, i) => <ChoreRow key={ch.id} ch={ch} couple={couple} last={i === others.length - 1} />)}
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
        {weekly && couple.partner && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.text}>{tr('rotate')}</Text>
              <Text style={s.muted}>{tr('rotateDesc')}</Text>
            </View>
            <Switch value={rotate} onValueChange={setRotate} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.surface} />
          </View>
        )}
        <Pressable style={s.button} onPress={add}><Text style={s.buttonText}>{tr('addChore')}</Text></Pressable>
      </View>
      <Text style={[s.muted, { textAlign: 'center' }]}>{tr('tapHint')}</Text>
    </ScrollView>
  );
}
