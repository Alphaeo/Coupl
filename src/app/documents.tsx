import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import EmptyState from '@/components/EmptyState';
import IconBubble from '@/components/IconBubble';
import { useCouple } from '@/lib/couple';
import { daysUntil, parseDay } from '@/lib/dates';
import { done as doneFeedback, thud } from '@/lib/feedback';
import { locale, t, tk } from '@/lib/i18n';
import { newId } from '@/lib/outbox';
import { supabase, type Doc } from '@/lib/supabase';
import { itemMenu, save } from '@/lib/undo';
import { c, f, s, type IconName } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

const KINDS: Record<string, IconName> = {
  housing: 'home-outline', insurance: 'shield-checkmark-outline', warranty: 'construct-outline', vehicle: 'car-outline',
  id: 'id-card-outline', health: 'medkit-outline', tax: 'document-text-outline', other: 'folder-outline',
};
const SOON = 30; // days: expiry shown in orange from here (reminders: notify.ts)

// Shared document vault. Files live in the private "documents" bucket under <couple_id>/, readable only by the couple
// (storage policy in 007_v7.sql); they are opened through a link valid for 5 minutes.
export default function Documents() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('documents').select('*').order('expires_on', { nullsFirst: false }).order('created_at'), []);
  const { rows, loaded } = useLive<Doc>('documents', query);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('other');
  const [expires, setExpires] = useState('');
  const [file, setFile] = useState<{ uri: string; name: string; mime: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pickFile() {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
    const a = r.assets?.[0];
    if (r.canceled || !a) return;
    if ((a.size ?? 0) > 10 * 1024 * 1024) return setError(t('fileTooBig'));
    setFile({ uri: a.uri, name: a.name, mime: a.mimeType ?? 'application/octet-stream' });
    if (!title.trim()) setTitle(a.name.replace(/\.[^.]+$/, ''));
  }

  async function takePhoto() {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) return setError(t('cameraDenied'));
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!r.canceled && r.assets[0]) setFile({ uri: r.assets[0].uri, name: 'photo.jpg', mime: 'image/jpeg' });
  }

  async function add() {
    const expiresOn = expires.trim() ? parseDay(expires) : null;
    if (!title.trim()) return setError(t('needLabel'));
    if (expires.trim() && !expiresOn) return setError(t('badDate'));
    setBusy(true);
    let path: string | null = null;
    if (file) {
      path = `${couple.coupleId}/${newId()}.${file.name.split('.').pop()?.toLowerCase() ?? 'bin'}`;
      const bytes = await new File(file.uri).arrayBuffer();
      const up = await supabase.storage.from('documents').upload(path, bytes, { contentType: file.mime });
      if (up.error) { setBusy(false); return setError(up.error.message); }
    }
    const { error } = await supabase.from('documents').insert({
      couple_id: couple.coupleId, title: title.trim(), kind, expires_on: expiresOn, path, mime: file?.mime ?? null,
    });
    setBusy(false);
    if (error) return setError(error.message);
    doneFeedback();
    setTitle(''); setExpires(''); setFile(null); setKind('other'); setError(null);
  }

  async function open(d: Doc) {
    if (!d.path) return;
    const { data, error } = await supabase.storage.from('documents').createSignedUrl(d.path, 300);
    if (error) return Alert.alert(error.message);
    Linking.openURL(data.signedUrl);
  }

  // The file goes with the row, so no undo here: confirm instead.
  const remove = (d: Doc) => Alert.alert(t('deleteDocTitle', { x: d.title }), t('deleteDocBody'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('delete'), style: 'destructive', onPress: async () => {
      thud();
      if (d.path) await supabase.storage.from('documents').remove([d.path]);
      save(supabase.from('documents').delete().eq('id', d.id));
    } },
  ]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      <View style={[s.card, { gap: 0 }]}>
        {loaded && rows.length === 0 && <EmptyState icon="folder-open-outline" text={t('docsEmpty')} />}
        {rows.map((d, i) => {
          const left = d.expires_on ? daysUntil(d.expires_on) : null;
          return (
            <Pressable key={d.id} onPress={() => open(d)} onLongPress={() => itemMenu('documents', d, d.title, { onDelete: () => remove(d) })}
              style={({ pressed }) => [s.row, i === rows.length - 1 && { borderBottomWidth: 0 }, { opacity: pressed ? 0.6 : 1 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <IconBubble name={KINDS[d.kind] ?? 'folder-outline'} />
                <View style={{ flex: 1 }}>
                  <Text style={s.strong} numberOfLines={1}>{d.title}</Text>
                  <Text style={[s.muted, left !== null && left <= SOON && { color: left < 0 ? c.danger : c.warning, fontFamily: f.bodyBold }]}>
                    {left === null ? tk(`doc.${d.kind}`)
                      : left < 0 ? t('expired')
                      : t('expiresOn', { d: new Date(d.expires_on + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }), n: left })}
                  </Text>
                </View>
              </View>
              {d.path && <Ionicons name={d.mime === 'application/pdf' ? 'document-outline' : 'image-outline'} size={18} color={c.muted} />}
            </Pressable>
          );
        })}
      </View>
      {rows.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('docsHint')}</Text>}

      <View style={s.card}>
        <Text style={s.label}>{t('newDoc')}</Text>
        <TextInput style={s.input} placeholder={t('docTitlePh')} placeholderTextColor={c.muted} value={title} onChangeText={setTitle} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Object.entries(KINDS).map(([k, icon]) => <Chip key={k} icon={icon} label={tk(`doc.${k}`)} on={kind === k} onPress={() => setKind(k)} />)}
        </View>
        <TextInput style={s.input} placeholder={t('expiresPh')} placeholderTextColor={c.muted}
          keyboardType="numbers-and-punctuation" value={expires} onChangeText={setExpires} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={pickFile} style={({ pressed }) => [s.button, { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
            <Ionicons name="attach-outline" size={18} color={c.accent} />
            <Text style={[s.buttonText, { color: c.accent }]}>{t('attachFile')}</Text>
          </Pressable>
          <Pressable onPress={takePhoto} accessibilityLabel={t('takePhoto')}
            style={({ pressed }) => [s.button, { paddingHorizontal: 16, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
            <Ionicons name="camera-outline" size={18} color={c.accent} />
          </Pressable>
        </View>
        {file && <Text style={s.muted} numberOfLines={1}>{t('attached', { x: file.name })}</Text>}
        {error && <Text style={s.error}>{error}</Text>}
        <Pressable style={[s.button, busy && { opacity: 0.6 }]} onPress={add} disabled={busy}>
          {busy ? <ActivityIndicator color={c.onAccent} /> : <Text style={s.buttonText}>{t('saveDoc')}</Text>}
        </Pressable>
      </View>
    </ScrollView>
  );
}
