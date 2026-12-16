import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Chip from '@/components/Chip';
import Logo from '@/components/Logo';
import { getLang, LANGS, setLang, t } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

type Mode = 'signIn' | 'signUp' | 'reset';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<Mode>('signIn');
  const [codeSent, setCodeSent] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const go = (m: Mode) => { setMode(m); setMsg(null); setCodeSent(false); setCode(''); };

  async function submit() {
    setBusy(true);
    setMsg(null);
    if (mode === 'reset') {
      // Recovery by one-time code (no link to open): verifyOtp signs in and fires PASSWORD_RECOVERY,
      // which the root layout answers with the new-password screen.
      if (!email.trim()) { setBusy(false); return setMsg({ text: t('needEmail') }); }
      const { error } = codeSent
        ? await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' })
        : await supabase.auth.resetPasswordForEmail(email.trim());
      setBusy(false);
      if (error) return setMsg({ text: error.message });
      if (!codeSent) { setCodeSent(true); setMsg({ text: t('codeSent', { e: email.trim() }), ok: true }); }
      return;
    }
    const { data, error } = mode === 'signUp'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg({ text: error.message });
    else if (mode === 'signUp' && !data.session) setMsg({ text: t('confirmEmail'), ok: true });
  }

  const action = mode === 'reset' ? (codeSent ? t('verifyCode') : t('sendCode')) : mode === 'signUp' ? t('signUp') : t('signIn');

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 12 }}>
        <View style={{ marginBottom: 32, gap: 14 }}>
          <Logo size={44} />
          <Text style={[s.text, { color: c.muted, fontSize: 18 }]}>{mode === 'reset' ? t('resetTitle') : t('tagline')}</Text>
        </View>
        <TextInput style={s.input} placeholder={t('email')} placeholderTextColor={c.muted}
          autoCapitalize="none" keyboardType="email-address" autoComplete="email"
          value={email} onChangeText={setEmail} editable={!(mode === 'reset' && codeSent)} />
        {mode !== 'reset' && (
          <TextInput style={s.input} placeholder={t('password')} placeholderTextColor={c.muted}
            secureTextEntry autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
            value={password} onChangeText={setPassword} />
        )}
        {mode === 'reset' && codeSent && (
          <TextInput style={[s.input, { letterSpacing: 4 }]} placeholder={t('otpPh')} placeholderTextColor={c.muted}
            keyboardType="number-pad" autoComplete="one-time-code" value={code} onChangeText={setCode} />
        )}
        {msg && <Text style={msg.ok ? s.muted : s.error}>{msg.text}</Text>}
        <Pressable style={[s.button, busy && { opacity: 0.5 }]} disabled={busy} onPress={submit}>
          <Text style={s.buttonText}>{action}</Text>
        </Pressable>
        {mode === 'reset'
          ? <Text style={s.link} onPress={() => go('signIn')}>{t('backToSignIn')}</Text>
          : (
            <>
              <Text style={s.link} onPress={() => go(mode === 'signUp' ? 'signIn' : 'signUp')}>
                {mode === 'signUp' ? t('toSignIn') : t('toSignUp')}
              </Text>
              {mode === 'signIn' && <Text style={[s.link, { color: c.muted, paddingTop: 0 }]} onPress={() => go('reset')}>{t('forgot')}</Text>}
            </>
          )}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 8 }}>
          {LANGS.map((l) => <Chip key={l.code} label={l.label} on={getLang() === l.code} onPress={() => setLang(l.code)} />)}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
