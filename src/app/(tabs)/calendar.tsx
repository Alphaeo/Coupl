import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import IconBubble from '@/components/IconBubble';
import MonthGrid from '@/components/MonthGrid';
import { kindOf } from '@/lib/appointments';
import { nameOf, useCouple } from '@/lib/couple';
import { isoDay, TIME_RE } from '@/lib/dates';
import { supabase, type CalendarEvent } from '@/lib/supabase';
import { c, s } from '@/lib/ui';
import { useLive } from '@/lib/useLive';


export default function Calendar() {
  const couple = useCouple();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(() => isoDay(new Date()));
  const [title, setTitle] = useState('');
  const [at, setAt] = useState('');
  const [who, setWho] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const y = month.getFullYear(), m = month.getMonth();
  const query = useCallback(() => supabase.from('events').select('*')
    .gte('day', isoDay(new Date(y, m, 1))).lte('day', isoDay(new Date(y, m + 1, 0)))
    .order('day').order('at', { nullsFirst: true }), [y, m]);
  const { rows } = useLive<CalendarEvent>('events', query);
  const dayEvents = rows.filter((e) => e.day === selected);

  async function add() {
    if (!title.trim()) return setError('Donne un titre à l’événement.');
    if (at && !TIME_RE.test(at)) return setError('Heure au format 19:30.');
    const { error } = await supabase.from('events').insert({
      couple_id: couple.coupleId, title: title.trim(), day: selected, at: at || null, who,
    });
    if (error) return setError(error.message);
    setTitle(''); setAt(''); setError(null);
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.card}>
        <MonthGrid month={month} onMonth={setMonth} selected={selected} onSelect={setSelected} marked={rows.map((e) => e.day)} />
      </View>

      <View style={[s.card, { gap: 0 }]}>
        <Text style={[s.label, { marginBottom: 4 }]}>
          {new Date(selected + 'T00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
        {dayEvents.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>Rien de prévu ce jour-là.</Text>}
        {dayEvents.map((e, i) => {
          const k = kindOf(e.kind);
          return (
            <Pressable key={e.id} style={[s.row, i === dayEvents.length - 1 && { borderBottomWidth: 0 }]}
              onLongPress={() => supabase.from('events').delete().eq('id', e.id).then()}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <IconBubble name={k?.icon ?? 'time-outline'} />
                <View style={{ flex: 1 }}>
                  <Text style={s.strong} numberOfLines={1}>{e.title}</Text>
                  <Text style={s.muted}>
                    {[e.at?.slice(0, 5), k?.label, e.who ? nameOf(couple, e.who) : 'Nous deux'].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={s.card}>
        <Text style={s.label}>Ajouter ce jour-là</Text>
        <TextInput style={s.input} placeholder="Ex. Dîner chez mes parents" placeholderTextColor={c.muted}
          value={title} onChangeText={setTitle} />
        <TextInput style={s.input} placeholder="Heure (facultatif), ex. 19:30" placeholderTextColor={c.muted}
          keyboardType="numbers-and-punctuation" value={at} onChangeText={setAt} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip icon="people-outline" label="Nous deux" on={who === null} onPress={() => setWho(null)} />
          {[couple.me, couple.partner].filter((p) => !!p).map((p) => (
            <Chip key={p.user_id} icon="person-outline" label={p.name} on={who === p.user_id} onPress={() => setWho(p.user_id)} />
          ))}
        </View>
        {error && <Text style={s.error}>{error}</Text>}
        <Pressable style={s.button} onPress={add}><Text style={s.buttonText}>Ajouter à l’agenda</Text></Pressable>
      </View>
      <Text style={[s.muted, { textAlign: 'center' }]}>Appui long sur un événement pour le supprimer</Text>
    </ScrollView>
  );
}
