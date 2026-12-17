import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Logo from '@/components/Logo';
import { t, tk } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

export default function SetupCouple({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function run(rpc: 'create_couple' | 'join_couple') {
    if (!name.trim()) return setError(t('needName'));
    if (rpc === 'join_couple' && !code.trim()) return setError(t('needCode'));
    const { data, error } = rpc === 'create_couple'
      ? await supabase.rpc('create_couple', { member_name: name.trim() })
      : await supabase.rpc('join_couple', { code, member_name: name.trim() });
    if (error) return setError(error.message);
    // join_couple returns null on success, otherwise why: invalid, expired, full, too_many, already.
    if (rpc === 'join_couple' && data) return setError(tk(`join.${data}`));
    onDone();
  }

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={[s.content, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled">
        <Logo size={32} />
        <Text style={s.h1}>{t('welcome')}</Text>
        <TextInput style={s.input} placeholder={t('yourName')} placeholderTextColor={c.muted} value={name} onChangeText={setName} />
        {error && <Text style={s.error}>{error}</Text>}

        <View style={s.card}>
          <Text style={s.h2}>{t('firstTitle')}</Text>
          <Text style={s.muted}>{t('firstBody')}</Text>
          <Pressable style={s.button} onPress={() => run('create_couple')}>
            <Text style={s.buttonText}>{t('create')}</Text>
          </Pressable>
        </View>

        <View style={s.card}>
          <Text style={s.h2}>{t('gotCode')}</Text>
          <TextInput style={[s.input, { letterSpacing: 4 }]} placeholder={t('codePh')} placeholderTextColor={c.muted}
            autoCapitalize="characters" value={code} onChangeText={setCode} />
          <Text style={s.link} onPress={() => run('join_couple')}>{t('join')}</Text>
        </View>

        <Text style={[s.link, { color: c.muted }]} onPress={() => supabase.auth.signOut()}>{t('signOut')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
