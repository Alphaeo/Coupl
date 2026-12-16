import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput } from 'react-native';
import { done as doneFeedback } from '@/lib/feedback';
import { parseDay, showDay, TIME_RE } from '@/lib/dates';
import { t, type Key } from '@/lib/i18n';
import { parseCents } from '@/lib/money';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

// One edit form for every list: the fields of each table, and how to show / read them back.
type Kind = 'text' | 'optText' | 'money' | 'date' | 'time' | 'monthDay';
const FIELDS: Record<string, [column: string, label: Key, kind: Kind][]> = {
  chores: [['title', 'f.title', 'text']],
  events: [['title', 'f.title', 'text'], ['day', 'f.date', 'date'], ['at', 'f.time', 'time'], ['place', 'f.place', 'optText']],
  budget_categories: [['name', 'f.name', 'text']],
  recurring: [['label', 'f.name', 'text'], ['amount_cents', 'f.amount', 'money'], ['day', 'f.monthDay', 'monthDay'], ['ends_on', 'f.endsOn', 'date']],
  goals: [['name', 'f.name', 'text'], ['target_cents', 'f.target', 'money'], ['due_on', 'f.dueOn', 'date']],
  documents: [['title', 'f.title', 'text'], ['expires_on', 'f.expires', 'date']],
};

const show = (kind: Kind, v: unknown) => {
  if (v === null || v === undefined) return '';
  if (kind === 'money') return ((v as number) / 100).toFixed(2).replace('.', ',');
  if (kind === 'date') return showDay(v as string);
  if (kind === 'time') return (v as string).slice(0, 5);
  return String(v);
};

// Returns [value] or an error key. Optional fields (date, time, optText) accept empty.
function read(kind: Kind, text: string): [unknown] | Key {
  const v = text.trim();
  if (kind === 'text') return v ? [v] : 'needLabel';
  if (kind === 'money') { const n = parseCents(v); return n ? [n] : 'badAmount'; }
  if (kind === 'monthDay') { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 31 ? [n] : 'badDay'; }
  if (!v) return [null];
  if (kind === 'date') { const d = parseDay(v); return d ? [d] : 'badDate'; }
  if (kind === 'time') return TIME_RE.test(v) ? [v] : 'badTime';
  return [v];
}

export default function Edit() {
  const { table, id } = useLocalSearchParams<{ table: string; id: string }>();
  const fields = FIELDS[table] ?? [];
  const [values, setValues] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from(table).select('*').eq('id', id).single().then(({ data, error }) => {
      if (error) return setError(error.message);
      setValues(Object.fromEntries((FIELDS[table] ?? []).map(([col, , kind]) => [col, show(kind, data[col])])));
    });
  }, [table, id]);

  async function save() {
    const update: Record<string, unknown> = {};
    for (const [col, , kind] of fields) {
      const r = read(kind, values?.[col] ?? '');
      if (typeof r === 'string') return setError(t(r));
      update[col] = r[0];
    }
    const { error } = await supabase.from(table).update(update).eq('id', id);
    if (error) return setError(error.message);
    doneFeedback();
    router.back();
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      {values && fields.map(([col, label, kind]) => (
        <TextInput key={col} style={s.input} placeholder={t(label)} placeholderTextColor={c.muted}
          accessibilityLabel={t(label)} value={values[col]} onChangeText={(v) => setValues({ ...values, [col]: v })}
          keyboardType={kind === 'money' ? 'decimal-pad' : kind === 'monthDay' ? 'number-pad' : kind === 'date' || kind === 'time' ? 'numbers-and-punctuation' : 'default'} />
      ))}
      {error && <Text style={s.error}>{error}</Text>}
      {values && <Pressable style={s.button} onPress={save}><Text style={s.buttonText}>{t('saveChanges')}</Text></Pressable>}
    </ScrollView>
  );
}
