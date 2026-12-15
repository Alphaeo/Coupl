import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

export default function SetupCouple({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function run(rpc: 'create_couple' | 'join_couple') {
    if (!name.trim()) return setError('Indique ton prénom pour que ton/ta partenaire te reconnaisse.');
    if (rpc === 'join_couple' && !code.trim()) return setError('Entre le code reçu de ton/ta partenaire.');
    const { error } = rpc === 'create_couple'
      ? await supabase.rpc('create_couple', { member_name: name.trim() })
      : await supabase.rpc('join_couple', { code, member_name: name.trim() });
    if (error) setError(error.message);
    else onDone();
  }

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={[s.content, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>Bienvenue sur Duo</Text>
        <TextInput style={s.input} placeholder="Ton prénom" placeholderTextColor={c.muted} value={name} onChangeText={setName} />
        {error && <Text style={s.error}>{error}</Text>}

        <View style={s.card}>
          <Text style={s.h2}>Premier de vous deux ?</Text>
          <Text style={s.muted}>Crée votre espace, puis partage le code d’invitation.</Text>
          <Pressable style={s.button} onPress={() => run('create_couple')}>
            <Text style={s.buttonText}>Créer notre espace</Text>
          </Pressable>
        </View>

        <View style={s.card}>
          <Text style={s.h2}>Tu as reçu un code ?</Text>
          <TextInput style={[s.input, { letterSpacing: 4 }]} placeholder="Ex. 4F9A2C" placeholderTextColor={c.muted}
            autoCapitalize="characters" value={code} onChangeText={setCode} />
          <Text style={s.link} onPress={() => run('join_couple')}>Rejoindre l’espace</Text>
        </View>

        <Text style={[s.link, { color: c.muted }]} onPress={() => supabase.auth.signOut()}>Se déconnecter</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
