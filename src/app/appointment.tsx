import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import MonthGrid from '@/components/MonthGrid';
import { KINDS } from '@/lib/appointments';
import { useCouple } from '@/lib/couple';
import { isoDay, TIME_RE } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

export default function NewAppointment() {
  const couple = useCouple();
  const [kind, setKind] = useState('medecin');
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [day, setDay] = useState(() => isoDay(new Date()));
  const [at, setAt] = useState('');
  const [who, setWho] = useState<string | null>(couple.me.user_id);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!title.trim()) return setError('Indique avec qui, ex. Dr Martin.');
    if (at && !TIME_RE.test(at)) return setError('Heure au format 14:30.');
    const { error } = await supabase.from('events').insert({
      couple_id: couple.coupleId, kind, title: title.trim(), place: place.trim() || null,
      day, at: at || null, who, notes: notes.trim() || null,
    });
    if (error) setError(error.message);
    else router.back();
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      <Text style={s.label}>Type</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {Object.entries(KINDS).map(([k, { label, icon }]) => (
          <Chip key={k} icon={icon} label={label} on={kind === k} onPress={() => setKind(k)} />
        ))}
      </View>
      <TextInput style={s.input} placeholder="Avec qui ? ex. Dr Martin, pédiatre" placeholderTextColor={c.muted}
        value={title} onChangeText={setTitle} />
      <TextInput style={s.input} placeholder="Lieu (facultatif), ex. Cabinet rue de la Paix" placeholderTextColor={c.muted}
        value={place} onChangeText={setPlace} />

      <View style={s.card}>
        <MonthGrid month={month} onMonth={setMonth} selected={day} onSelect={setDay} />
      </View>
      <TextInput style={s.input} placeholder="Heure, ex. 14:30" placeholderTextColor={c.muted}
        keyboardType="numbers-and-punctuation" value={at} onChangeText={setAt} />

      <Text style={s.label}>Pour qui</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[couple.me, couple.partner].filter((p) => !!p).map((p) => (
          <Chip key={p.user_id} icon="person-outline" label={p.name} on={who === p.user_id} onPress={() => setWho(p.user_id)} />
        ))}
        <Chip icon="people-outline" label="Nous deux" on={who === null} onPress={() => setWho(null)} />
      </View>
      <TextInput style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]} multiline
        placeholder="Notes, ex. apporter la carte Vitale" placeholderTextColor={c.muted} value={notes} onChangeText={setNotes} />

      {error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.button} onPress={save}><Text style={s.buttonText}>Enregistrer le rendez-vous</Text></Pressable>
    </ScrollView>
  );
}
