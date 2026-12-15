import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useCouple } from '@/lib/couple';
import { parseCents } from '@/lib/money';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

const CATEGORIES = ['Courses', 'Logement', 'Sorties', 'Transport', 'Maison', 'Autre'];

export default function AddExpense() {
  const couple = useCouple();
  const members = [couple.me, couple.partner].filter((m) => !!m);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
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
      setCategory(data.category);
      setNote(data.note ?? '');
      setPaidBy(data.paid_by);
    });
  }, [id]);

  async function save() {
    const cents = parseCents(amount);
    if (!cents) return setError('Montant invalide.');
    const fields = { paid_by: paidBy, amount_cents: cents, category, note: note.trim() || null };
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

  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} style={{
      paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, marginRight: 8, marginBottom: 8,
      backgroundColor: on ? c.accent : 'transparent', borderWidth: 1, borderColor: on ? c.accent : c.line,
    }}>
      <Text style={{ color: on ? '#fff' : c.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 24 }}
      contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      {id && <Stack.Screen options={{ title: 'Modifier la dépense' }} />}
      <TextInput style={[s.input, { fontSize: 40 }]} placeholder="0,00 €" placeholderTextColor={c.muted}
        keyboardType="decimal-pad" autoFocus={!id} value={amount} onChangeText={setAmount} />
      <TextInput style={s.input} placeholder="Note (optionnel)" placeholderTextColor={c.muted}
        value={note} onChangeText={setNote} />
      <Text style={[s.label, { marginBottom: 8 }]}>Catégorie</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
        {CATEGORIES.map((cat) => <Chip key={cat} label={cat} on={cat === category} onPress={() => setCategory(cat)} />)}
      </View>
      <Text style={[s.label, { marginBottom: 8 }]}>Payé par</Text>
      <View style={{ flexDirection: 'row', marginBottom: 24 }}>
        {members.map((m) => <Chip key={m.user_id} label={m.name} on={m.user_id === paidBy} onPress={() => setPaidBy(m.user_id)} />)}
      </View>
      {error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.button} onPress={save}>
        <Text style={s.buttonText}>Enregistrer</Text>
      </Pressable>
      {id && <Text style={[s.link, { color: c.danger }]} onPress={remove}>Supprimer</Text>}
    </ScrollView>
  );
}
