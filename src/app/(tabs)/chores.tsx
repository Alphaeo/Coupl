import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { nameOf, useCouple } from '@/lib/couple';
import { supabase, type Chore } from '@/lib/supabase';
import { c, s } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

export default function Chores() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('chores').select('*')
    .order('done').order('created_at', { ascending: false }), []);
  const { rows } = useLive<Chore>('chores', query);
  const [title, setTitle] = useState('');

  async function add() {
    if (!title.trim()) return;
    await supabase.from('chores').insert({ couple_id: couple.coupleId, title: title.trim() });
    setTitle('');
  }

  // Tap cycles who's assigned: nobody -> me -> partner -> nobody.
  const nextAssignee = (current: string | null) => {
    const order = [null, couple.me.user_id, couple.partner?.user_id ?? null];
    return order[(order.indexOf(current) + 1) % order.length];
  };

  return (
    <View style={s.screen}>
      <TextInput style={s.input} placeholder="Ajouter une tâche…" placeholderTextColor={c.muted}
        value={title} onChangeText={setTitle} onSubmitEditing={add} returnKeyType="done" />
      <FlatList
        data={rows}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => (
          <View style={s.row}>
            <Pressable style={{ flex: 1 }}
              onPress={() => supabase.from('chores').update({ done: !item.done }).eq('id', item.id).then()}
              onLongPress={() => supabase.from('chores').delete().eq('id', item.id).then()}>
              <Text style={[s.text, item.done && { color: c.muted, textDecorationLine: 'line-through' }]}>
                {item.title}
              </Text>
            </Pressable>
            <Text style={[s.muted, { color: c.accent }]}
              onPress={() => supabase.from('chores').update({ assigned_to: nextAssignee(item.assigned_to) }).eq('id', item.id).then()}>
              {item.assigned_to ? nameOf(couple, item.assigned_to) : 'Qui ?'}
            </Text>
          </View>
        )}
        ListEmptyComponent={<Text style={s.muted}>Rien à faire. Profitez-en.</Text>}
      />
      <Text style={[s.muted, { textAlign: 'center', paddingTop: 8 }]}>
        Toucher pour cocher · appui long pour supprimer
      </Text>
    </View>
  );
}
