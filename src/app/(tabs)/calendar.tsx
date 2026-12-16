import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import IconBubble from '@/components/IconBubble';
import PersonTag from '@/components/PersonTag';
import MonthGrid from '@/components/MonthGrid';
import { kindOf } from '@/lib/appointments';
import { useCouple } from '@/lib/couple';
import { isoDay, TIME_RE } from '@/lib/dates';
import { done as doneFeedback, tick } from '@/lib/feedback';
import { locale, t } from '@/lib/i18n';
import { supabase, type CalendarEvent } from '@/lib/supabase';
import { itemMenu } from '@/lib/undo';
import { c, f, s } from '@/lib/ui';
import Appointments from '@/screens/Appointments';
import { useLive } from '@/lib/useLive';

// Two-way switch at the top of the Agenda tab.
function Segment({ value, onChange }: { value: 'cal' | 'appts'; onChange: (v: 'cal' | 'appts') => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 10, borderWidth: 1, borderColor: c.line, padding: 3 }}>
      {([['cal', t('seg.calendar')], ['appts', t('seg.appts')]] as const).map(([v, label]) => (
        <Pressable key={v} onPress={() => { tick(); onChange(v); }} accessibilityRole="tab" accessibilityState={{ selected: value === v }}
          style={{ flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: 'center', backgroundColor: value === v ? c.accent : 'transparent' }}>
          <Text style={{ fontFamily: f.bodyBold, fontSize: 14, color: value === v ? c.onAccent : c.muted }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Calendar() {
  const [mode, setMode] = useState<'cal' | 'appts'>('cal');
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
    if (!title.trim()) return setError(t('needTitle'));
    if (at && !TIME_RE.test(at)) return setError(t('badTime'));
    const { error } = await supabase.from('events').insert({
      couple_id: couple.coupleId, title: title.trim(), day: selected, at: at || null, who,
    });
    if (error) return setError(error.message);
    setTitle(''); setAt(''); setError(null);
    doneFeedback();
  }

  const segment = <Segment value={mode} onChange={setMode} />;
  if (mode === 'appts') return <Appointments header={segment} />;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {segment}
      <View style={s.card}>
        <MonthGrid month={month} onMonth={setMonth} selected={selected} onSelect={setSelected} marked={rows.map((e) => e.day)} />
      </View>

      <View style={[s.card, { gap: 0 }]}>
        <Text style={[s.label, { marginBottom: 4 }]}>
          {new Date(selected + 'T00:00').toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
        {dayEvents.length === 0 && <Text style={[s.muted, { paddingVertical: 8 }]}>{t('nothingThatDay')}</Text>}
        {dayEvents.map((e, i) => {
          const k = kindOf(e.kind);
          return (
            <Pressable key={e.id} style={[s.row, i === dayEvents.length - 1 && { borderBottomWidth: 0 }]}
              onLongPress={() => itemMenu('events', e, e.title)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <IconBubble name={k?.icon ?? 'time-outline'} />
                <View style={{ flex: 1 }}>
                  <Text style={s.strong} numberOfLines={1}>{e.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {(e.at || k) && <Text style={s.muted}>{[e.at?.slice(0, 5), k?.label].filter(Boolean).join(' · ')} ·</Text>}
                    <PersonTag couple={couple} userId={e.who} none={t('both')} />
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={s.card}>
        <Text style={s.label}>{t('addThatDay')}</Text>
        <TextInput style={s.input} placeholder={t('eventPh')} placeholderTextColor={c.muted}
          value={title} onChangeText={setTitle} />
        <TextInput style={s.input} placeholder={t('optTimePh')} placeholderTextColor={c.muted}
          keyboardType="numbers-and-punctuation" value={at} onChangeText={setAt} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip icon="people-outline" label={t('both')} on={who === null} onPress={() => setWho(null)} />
          {[couple.me, couple.partner].filter((p) => !!p).map((p) => (
            <Chip key={p.user_id} icon="person-outline" label={p.name} on={who === p.user_id} onPress={() => setWho(p.user_id)} />
          ))}
        </View>
        {error && <Text style={s.error}>{error}</Text>}
        <Pressable style={s.button} onPress={add}><Text style={s.buttonText}>{t('addToAgenda')}</Text></Pressable>
      </View>
      <Text style={[s.muted, { textAlign: 'center' }]}>{t('eventHint')}</Text>
    </ScrollView>
  );
}
