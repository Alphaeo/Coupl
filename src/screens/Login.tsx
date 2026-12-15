import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signUp, setSignUp] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setMsg(null);
    const { data, error } = signUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (signUp && !data.session) setMsg('Vérifie ta boîte mail pour confirmer ton compte.');
  }

  return (
    <View style={[s.screen, { justifyContent: 'center' }]}>
      <Text style={[s.h1, { fontSize: 40 }]}>Duo</Text>
      <Text style={[s.muted, { marginBottom: 40 }]}>Le budget et la maison, à deux.</Text>
      <TextInput style={s.input} placeholder="Email" placeholderTextColor={c.muted}
        autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        value={email} onChangeText={setEmail} />
      <TextInput style={s.input} placeholder="Mot de passe" placeholderTextColor={c.muted}
        secureTextEntry autoComplete={signUp ? 'new-password' : 'current-password'}
        value={password} onChangeText={setPassword} />
      {msg && <Text style={s.error}>{msg}</Text>}
      <Pressable style={[s.button, busy && { opacity: 0.5 }]} disabled={busy} onPress={submit}>
        <Text style={s.buttonText}>{signUp ? 'Créer mon compte' : 'Se connecter'}</Text>
      </Pressable>
      <Text style={s.link} onPress={() => setSignUp(!signUp)}>
        {signUp ? "J'ai déjà un compte" : 'Créer un compte'}
      </Text>
    </View>
  );
}
