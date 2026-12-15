import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

export default function SetupCouple({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function run(rpc: 'create_couple' | 'join_couple') {
    if (!name.trim()) return setError('Indique ton prénom.');
    const { error } = rpc === 'create_couple'
      ? await supabase.rpc('create_couple', { member_name: name.trim() })
      : await supabase.rpc('join_couple', { code, member_name: name.trim() });
    if (error) setError(error.message);
    else onDone();
  }

  return (
    <View style={[s.screen, { justifyContent: 'center' }]}>
      <Text style={s.h1}>Bienvenue</Text>
      <TextInput style={s.input} placeholder="Ton prénom" placeholderTextColor={c.muted}
        value={name} onChangeText={setName} />
      {error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.button} onPress={() => run('create_couple')}>
        <Text style={s.buttonText}>Créer notre espace</Text>
      </Pressable>
      <Text style={[s.label, { marginTop: 40, marginBottom: 8 }]}>Ou rejoindre avec un code</Text>
      <TextInput style={s.input} placeholder="Code d'invitation" placeholderTextColor={c.muted}
        autoCapitalize="characters" value={code} onChangeText={setCode} />
      <Text style={s.link} onPress={() => run('join_couple')}>Rejoindre</Text>
      <Text style={s.link} onPress={() => supabase.auth.signOut()}>Se déconnecter</Text>
    </View>
  );
}
