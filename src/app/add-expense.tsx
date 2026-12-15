import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import { useCouple } from '@/lib/couple';
import { parseCents } from '@/lib/money';
import { supabase, type Category } from '@/lib/supabase';
import { c, s, type IconName } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

export default function AddExpense() {
  const couple = useCouple();
  const members = [couple.me, couple.partner].filter((m) => !!m);
  const [amount, setAmount] = useState('');
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*').order('created_at'), []);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [paidBy, setPaidBy] = useState(couple.me.user_id);
  const [error, setError] = useState<string | null>(null);
  const { id } = useLocalSearchParams<{ id?: string }>();

  // Edit mode: prefill from the existing expense.
  useEffect(() => {
    if (!id) return;
    supabase.from('expenses').select('*').eq('id', id).single().then(({ data, error }) => {
      if (error) return setError(error.message);
      setAmount((data.amount_cents / 100).toFixed(2).replace('.', ','));
      setCategoryId(data.category_id);
      setNote(data.note ?? '');
      setPaidBy(data.paid_by);
    });
  }, [id]);

  async function save() {
    const cents = parseCents(amount);
    if (!cents) return setError('Montant invalide.');
    const fields = { paid_by: paidBy, amount_cents: cents, category_id: categoryId, note: note.trim() || null };
    const { error } = id
      ? await supabase.from('expenses').update(fields).eq('id', id)
      : await supabase.from('expenses').insert({ ...fields, couple_id: couple.coupleId });
    if (error) setError(error.message);
    else router.back();
  }

  async function remove() {
    const { error } = await supabase.from('expenses').delete().eq('id', id!);
    if (error) setError(error.message);
    else router.back();
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]}
      contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      {id && <Stack.Screen options={{ title: 'Modifier la dépense' }} />}
      <View style={[s.card, { alignItems: 'flex-start' }]}>
        <Text style={s.label}>Montant</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <TextInput style={[s.hero, { minWidth: 120, padding: 0 }]} placeholder="0,00" placeholderTextColor={c.line}
            keyboardType="decimal-pad" autoFocus={!id} value={amount} onChangeText={setAmount} />
          <Text style={[s.hero, { color: c.muted }]}>€</Text>
        </View>
      </View>
      <TextInput style={s.input} placeholder="Note, ex. Courses Carrefour" placeholderTextColor={c.muted}
        value={note} onChangeText={setNote} />
      <Text style={s.label}>Catégorie</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {cats.map((k) => <Chip key={k.id} icon={k.icon as IconName} label={k.name} on={k.id === categoryId} onPress={() => setCategoryId(k.id)} />)}
        {cats.length === 0 && <Text style={s.muted}>{"Aucune catégorie : crée-les dans l'onglet Budget."}</Text>}
      </View>
      <Text style={s.label}>Payé par</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {members.map((m) => <Chip key={m.user_id} icon="person-outline" label={m.name} on={m.user_id === paidBy} onPress={() => setPaidBy(m.user_id)} />)}
      </View>
      {error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.button} onPress={save}>
        <Text style={s.buttonText}>{id ? 'Enregistrer les modifications' : 'Ajouter la dépense'}</Text>
      </Pressable>
      {id && <Text style={[s.link, { color: c.danger }]} onPress={remove}>Supprimer cette dépense</Text>}
    </ScrollView>
  );
}
