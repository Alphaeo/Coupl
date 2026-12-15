import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { c, f, s } from '@/lib/ui';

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
    else if (signUp && !data.session) setMsg('Compte créé : confirme ton adresse via le mail reçu, puis connecte-toi.');
  }

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 12 }}>
        <View style={{ marginBottom: 32, gap: 8 }}>
          <Text style={{ fontFamily: f.display, fontSize: 56, color: c.accent, letterSpacing: -2 }}>Duo</Text>
          <Text style={[s.text, { color: c.muted, fontSize: 18 }]}>Le budget, la maison et l’agenda, à deux.</Text>
        </View>
        <TextInput style={s.input} placeholder="Adresse e-mail" placeholderTextColor={c.muted}
          autoCapitalize="none" keyboardType="email-address" autoComplete="email"
          value={email} onChangeText={setEmail} />
        <TextInput style={s.input} placeholder="Mot de passe" placeholderTextColor={c.muted}
          secureTextEntry autoComplete={signUp ? 'new-password' : 'current-password'}
          value={password} onChangeText={setPassword} />
        {msg && <Text style={s.error}>{msg}</Text>}
        <Pressable style={[s.button, busy && { opacity: 0.5 }]} disabled={busy} onPress={submit}>
          <Text style={s.buttonText}>{signUp ? 'Créer mon compte' : 'Se connecter'}</Text>
        </Pressable>
        <Text style={s.link} onPress={() => { setSignUp(!signUp); setMsg(null); }}>
          {signUp ? 'J’ai déjà un compte' : 'Pas encore de compte ? En créer un'}
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
