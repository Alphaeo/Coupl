import { FunctionsHttpError } from '@supabase/supabase-js';
import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import { supabase } from '@/lib/supabase';
import { c, f, s } from '@/lib/ui';

// The model answers in light markdown: drop emphasis markers and turn list dashes into bullets.
const plain = (md: string) => md.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '').replace(/^\s*[-*]\s+/gm, '• ');

type Msg = { role: 'user' | 'assistant'; content: string };

const SUGGESTIONS = [
  'Où peut-on économiser ce mois-ci ?',
  'Une idée de sortie pas chère ce week-end',
  'Comment mieux répartir nos tâches ?',
  'Aide-nous à fixer nos plafonds de budget',
];

export default function Chat() {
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
    const { data, error } = await supabase.functions.invoke('advisor', { body: { messages: next } });
    let reply = data?.reply as string | undefined;
    if (error) {
      // Show the function's own message (status + body) so failures are diagnosable.
      const detail = error instanceof FunctionsHttpError
        ? `${error.context.status} ${await error.context.text().catch(() => '')}`
        : error.message;
      reply = `Oups, le conseiller ne répond pas (${detail.slice(0, 200)}).`;
    }
    setBusy(false);
    setMessages([...next, { role: 'assistant', content: reply || 'Réponse vide.' }]);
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
            <Text style={[s.h2, { marginBottom: 4 }]}>Un conseil à deux ?</Text>
            <Text style={[s.muted, { marginBottom: 16 }]}>
              Je m’appuie sur votre budget, vos tâches et votre agenda. Les suggestions restent à valider par vous.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SUGGESTIONS.map((q) => <Chip key={q} label={q} on={false} onPress={() => send(q)} />)}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{
            alignSelf: item.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%',
            backgroundColor: item.role === 'user' ? c.accent : c.surface, borderRadius: 14,
            padding: 12, marginBottom: 10, borderWidth: item.role === 'user' ? 0 : 1, borderColor: c.line,
          }}>
            <Text selectable style={{ fontFamily: f.body, fontSize: 15, lineHeight: 22, color: item.role === 'user' ? c.onAccent : c.text }}>
              {item.role === 'assistant' ? plain(item.content) : item.content}
            </Text>
          </View>
        )}
        ListFooterComponent={busy ? <ActivityIndicator color={c.accent} style={{ alignSelf: 'flex-start' }} /> : undefined}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
        <TextInput style={[s.input, { flex: 1 }]} placeholder="Votre question…"
          placeholderTextColor={c.muted} value={input} onChangeText={setInput}
          onSubmitEditing={() => send(input)} returnKeyType="send" />
        <Pressable onPress={() => send(input)} disabled={busy}
          style={[s.button, { paddingHorizontal: 16, paddingVertical: 12, opacity: busy ? 0.4 : 1 }]}>
          <Text style={s.buttonText}>Envoyer</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
