import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Chip from '@/components/Chip';
import Logo from '@/components/Logo';
import { getLang, LANGS, setLang, t } from '@/lib/i18n';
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
    else if (signUp && !data.session) setMsg(t('confirmEmail'));
  }

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 12 }}>
        <View style={{ marginBottom: 32, gap: 14 }}>
          <Logo size={44} />
          <Text style={[s.text, { color: c.muted, fontSize: 18 }]}>{t('tagline')}</Text>
        </View>
        <TextInput style={s.input} placeholder={t('email')} placeholderTextColor={c.muted}
          autoCapitalize="none" keyboardType="email-address" autoComplete="email"
          value={email} onChangeText={setEmail} />
        <TextInput style={s.input} placeholder={t('password')} placeholderTextColor={c.muted}
          secureTextEntry autoComplete={signUp ? 'new-password' : 'current-password'}
          value={password} onChangeText={setPassword} />
        {msg && <Text style={s.error}>{msg}</Text>}
        <Pressable style={[s.button, busy && { opacity: 0.5 }]} disabled={busy} onPress={submit}>
          <Text style={s.buttonText}>{signUp ? t('signUp') : t('signIn')}</Text>
        </Pressable>
        <Text style={s.link} onPress={() => { setSignUp(!signUp); setMsg(null); }}>
          {signUp ? t('toSignIn') : t('toSignUp')}
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 8 }}>
          {LANGS.map((l) => <Chip key={l.code} label={l.label} on={getLang() === l.code} onPress={() => setLang(l.code)} />)}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
