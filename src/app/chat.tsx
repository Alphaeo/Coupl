import Ionicons from '@expo/vector-icons/Ionicons';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import { useCouple, type Couple } from '@/lib/couple';
import { done as doneFeedback, thud, tick } from '@/lib/feedback';
import { getLang, locale, t } from '@/lib/i18n';
import { euros } from '@/lib/money';
import { supabase } from '@/lib/supabase';
import { c, f, s, type IconName } from '@/lib/ui';

// The model answers in light markdown: drop emphasis markers and turn list dashes into bullets.
const plain = (md: string) => md.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '').replace(/^\s*[-*]\s+/gm, '• ');

// Actions proposed by the advisor (already validated by the Edge Function). Nothing runs until "Accept".
type Action =
  | { type: 'set_limit'; category: string; amount_cents: number }
  | { type: 'add_chore'; title: string; category: string; weekly: boolean }
  | { type: 'add_event'; title: string; day: string; at: string | null }
  | { type: 'add_goal'; name: string; amount_cents: number; due: string | null };
type Msg = { role: 'user' | 'assistant'; content: string; actions?: Action[] };

const ICONS: Record<Action['type'], IconName> = {
  set_limit: 'speedometer-outline', add_chore: 'checkbox-outline', add_event: 'calendar-outline', add_goal: 'airplane-outline',
};

function describe(a: Action) {
  switch (a.type) {
    case 'set_limit': return t('act.set_limit', { cat: a.category, x: euros(a.amount_cents) });
    case 'add_chore': return t('act.add_chore', { title: a.title });
    case 'add_event': return t('act.add_event', {
      title: a.title,
      d: new Date(a.day + 'T00:00').toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }) + (a.at ? ` ${a.at}` : ''),
    });
    case 'add_goal': return t('act.add_goal', { name: a.name, x: euros(a.amount_cents) });
  }
}

// Runs under the user's own RLS, like any change made by hand.
async function apply(a: Action, couple: Couple) {
  const couple_id = couple.coupleId;
  switch (a.type) {
    case 'set_limit': {
      const { data } = await supabase.from('budget_categories').select('id, name');
      const k = data?.find((x) => x.name.toLowerCase() === a.category.toLowerCase());
      return k
        ? supabase.from('budget_categories').update({ limit_cents: a.amount_cents }).eq('id', k.id)
        : supabase.from('budget_categories').insert({ couple_id, name: a.category, icon: 'pricetag-outline', limit_cents: a.amount_cents });
    }
    case 'add_chore': return supabase.from('chores').insert({ couple_id, title: a.title, category: a.category, weekly: a.weekly });
    case 'add_event': return supabase.from('events').insert({ couple_id, title: a.title, day: a.day, at: a.at });
    case 'add_goal': return supabase.from('goals').insert({ couple_id, name: a.name, target_cents: a.amount_cents, due_on: a.due });
  }
}

export default function Chat() {
  const couple = useCouple();
  const [decided, setDecided] = useState<Record<string, string>>({}); // key -> 'done' | 'ignored' | error
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<FlatList<Msg>>(null);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next: Msg[] = [...messages, { role: 'user', content: text.trim() }];
    setMessages(next);
    setInput('');
    setBusy(true);
    const { data, error } = await supabase.functions.invoke('advisor', { body: { messages: next, lang: getLang() } });
    let reply = data?.reply as string | undefined;
    const actions = (data?.actions ?? []) as Action[];
    if (error) {
      // Show the function's own message (status + body) so failures are diagnosable.
      if (error instanceof FunctionsHttpError && error.context.status === 429) reply = t('quotaAdvisor');
      else {
      const detail = error instanceof FunctionsHttpError
        ? `${error.context.status} ${await error.context.text().catch(() => '')}`
        : error.message;
      reply = t('chatError', { d: detail.slice(0, 200) });
      }
    }
    setBusy(false);
    setMessages([...next, { role: 'assistant', content: reply || t('emptyReply'), actions }]);
  }

  async function accept(key: string, a: Action) {
    const res = await apply(a, couple);
    if (res.error) { thud(); setDecided((d) => ({ ...d, [key]: res.error.message })); return; }
    doneFeedback();
    setDecided((d) => ({ ...d, [key]: 'done' }));
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior="padding" keyboardVerticalOffset={100}>
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: 20, flexGrow: 1 }}
        onContentSizeChange={() => list.current?.scrollToEnd()}
        ListEmptyComponent={
          <View style={{ flex: 1, justifyContent: 'flex-end' }}>
            <Text style={[s.h2, { marginBottom: 4 }]}>{t('chatTitle')}</Text>
            <Text style={[s.muted, { marginBottom: 16 }]}>{t('chatIntro')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[t('q1'), t('q2'), t('q3'), t('q4')].map((q) => <Chip key={q} label={q} on={false} onPress={() => send(q)} />)}
            </View>
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={{ marginBottom: 10 }}>
          <View style={{
            alignSelf: item.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%',
            backgroundColor: item.role === 'user' ? c.accent : c.surface, borderRadius: 14,
            padding: 12, borderWidth: item.role === 'user' ? 0 : 1, borderColor: c.line,
          }}>
            <Text selectable style={{ fontFamily: f.body, fontSize: 15, lineHeight: 22, color: item.role === 'user' ? c.onAccent : c.text }}>
              {item.role === 'assistant' ? plain(item.content) : item.content}
            </Text>
          </View>
          {item.actions?.map((a, i) => {
            const key = `${index}-${i}`;
            const state = decided[key];
            return (
              <View key={key} style={[s.card, { marginTop: 8, maxWidth: '85%', padding: 12, gap: 10 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name={ICONS[a.type]} size={20} color={c.accent} />
                  <Text style={[s.strong, { flex: 1, fontSize: 15 }]}>{describe(a)}</Text>
                </View>
                {!state && (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable onPress={() => accept(key, a)} style={({ pressed }) => [s.button, { flex: 1, paddingVertical: 10, opacity: pressed ? 0.7 : 1 }]}>
                      <Text style={[s.buttonText, { fontSize: 14 }]}>{t('accept')}</Text>
                    </Pressable>
                    <Pressable onPress={() => { tick(); setDecided((d) => ({ ...d, [key]: 'ignored' })); }}
                      style={({ pressed }) => [s.button, { flex: 1, paddingVertical: 10, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
                      <Text style={[s.buttonText, { fontSize: 14, color: c.accent }]}>{t('ignore')}</Text>
                    </Pressable>
                  </View>
                )}
                {state === 'done' && <Text style={[s.muted, { color: c.success }]}>✓ {t('applied')}</Text>}
                {state === 'ignored' && <Text style={s.muted}>{t('ignored')}</Text>}
                {state && state !== 'done' && state !== 'ignored' && <Text style={s.error}>{state}</Text>}
              </View>
            );
          })}
          </View>
        )}
        ListFooterComponent={busy ? <ActivityIndicator color={c.accent} style={{ alignSelf: 'flex-start' }} /> : undefined}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
        <TextInput style={[s.input, { flex: 1 }]} placeholder={t('askPh')}
          placeholderTextColor={c.muted} value={input} onChangeText={setInput}
          onSubmitEditing={() => send(input)} returnKeyType="send" />
        <Pressable onPress={() => send(input)} disabled={busy}
          style={[s.button, { paddingHorizontal: 16, paddingVertical: 12, opacity: busy ? 0.4 : 1 }]}>
          <Text style={s.buttonText}>{t('send')}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
