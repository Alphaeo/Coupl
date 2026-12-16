import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Logo from '@/components/Logo';
import { t } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { c, s } from '@/lib/ui';

// Shown after a recovery code was accepted: the user is signed in and must set a new password.
export default function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (password.length < 6) return setError(t('passwordTooShort'));
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message);
    else onDone();
  }

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 12 }}>
        <Logo size={32} />
        <Text style={[s.h1, { marginTop: 16 }]}>{t('newPasswordTitle')}</Text>
        <TextInput style={s.input} placeholder={t('newPassword')} placeholderTextColor={c.muted}
          secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword} />
        {error && <Text style={s.error}>{error}</Text>}
        <Pressable style={[s.button, busy && { opacity: 0.5 }]} disabled={busy} onPress={save}>
          <Text style={s.buttonText}>{t('savePassword')}</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
