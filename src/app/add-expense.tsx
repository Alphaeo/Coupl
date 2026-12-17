import Ionicons from '@expo/vector-icons/Ionicons';
import { FunctionsHttpError } from '@supabase/supabase-js';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Chip from '@/components/Chip';
import { useCouple } from '@/lib/couple';
import { isoDay } from '@/lib/dates';
import { done as doneFeedback, thud } from '@/lib/feedback';
import { locale, t } from '@/lib/i18n';
import { parseCents } from '@/lib/money';
import { isOffline, newId, queue } from '@/lib/outbox';
import { supabase, type Category } from '@/lib/supabase';
import { c, s, type IconName } from '@/lib/ui';
import { removeWithUndo } from '@/lib/undo';
import { useLive } from '@/lib/useLive';

export default function AddExpense() {
  const couple = useCouple();
  const members = [couple.me, couple.partner].filter((m) => !!m);
  const [amount, setAmount] = useState('');
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*').order('created_at'), []);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [paidBy, setPaidBy] = useState(couple.me.user_id);
  const [error, setError] = useState<string | null>(null);
  const { id, scan } = useLocalSearchParams<{ id?: string; scan?: string }>();
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [spentOn, setSpentOn] = useState<string | null>(null);

  // Photo -> scan-receipt Edge Function (Gemini reads the image) -> prefilled form, checked before saving.
  async function scanReceipt(fromLibrary = false) {
    if (!fromLibrary && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setError(t('cameraDenied'));
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.5 };
    const res = fromLibrary ? await ImagePicker.launchImageLibraryAsync(opts) : await ImagePicker.launchCameraAsync(opts);
    if (res.canceled || !res.assets[0]?.base64) return;
    setError(null);
    setScanning(true);
    const { data, error } = await supabase.functions.invoke('scan-receipt', {
      body: { image: res.assets[0].base64, categories: cats.map((k) => k.name) },
    });
    setScanning(false);
    if (error instanceof FunctionsHttpError && error.context.status === 429) { thud(); return setError(t('quotaScan')); }
    if (error || !data?.amount_cents) { thud(); return setError(t('scanFailed')); }
    setAmount((data.amount_cents / 100).toFixed(2).replace('.', ','));
    if (data.merchant) setNote(data.merchant);
    if (data.date) setSpentOn(data.date);
    const k = cats.find((x) => x.name === data.category);
    if (k) setCategoryId(k.id);
    setScanned(true);
    doneFeedback();
  }

  // Opened from Home's "Scan a receipt": go straight to the camera.
  const autoScan = useEffectEvent(() => { scanReceipt(); });
  useEffect(() => {
    if (scan !== '1' || id) return;
    const timer = setTimeout(autoScan, 300); // let the modal finish opening first
    return () => clearTimeout(timer);
  }, [scan, id]);

  // Edit mode: prefill from the existing expense.
  useEffect(() => {
    if (!id) return;
    supabase.from('expenses').select('*').eq('id', id).single().then(({ data, error }) => {
      if (error) return setError(error.message);
      setAmount((data.amount_cents / 100).toFixed(2).replace('.', ','));
      setCategoryId(data.category_id);
      setNote(data.note ?? '');
      setPaidBy(data.paid_by);
    });
  }, [id]);

  async function save() {
    const cents = parseCents(amount);
    if (!cents) return setError(t('badAmount'));
    const fields = { paid_by: paidBy, amount_cents: cents, category_id: categoryId, note: note.trim() || null,
      // Local date: the DB default (current_date) is UTC and files a late-night expense on the previous day.
      ...(spentOn || !id ? { spent_on: spentOn ?? isoDay(new Date()) } : {}) };
    const { error } = id
      ? await supabase.from('expenses').update(fields).eq('id', id)
      : await supabase.from('expenses').insert({ ...fields, couple_id: couple.coupleId });
    // No network: keep a new expense in the outbox, sent as soon as the app is back online.
    if (error && !id && isOffline(error)) queue({ ...fields, couple_id: couple.coupleId, id: newId() });
    else if (error) return setError(error.message);
    doneFeedback();
    router.back();
  }

  async function remove() {
    const { data, error } = await supabase.from('expenses').select('*').eq('id', id!).single();
    if (error) return setError(error.message);
    router.back();
    removeWithUndo('expenses', data, data.note || `${(data.amount_cents / 100).toFixed(2)} €`);
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]}
      contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      {id && <Stack.Screen options={{ title: t('editExpense') }} />}
      {!id && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => scanReceipt()} disabled={scanning}
            style={({ pressed }) => [s.button, { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
            {scanning ? <ActivityIndicator color={c.accent} /> : <Ionicons name="scan-outline" size={18} color={c.accent} />}
            <Text style={[s.buttonText, { color: c.accent }]}>{scanning ? t('scanning') : t('scanReceipt')}</Text>
          </Pressable>
          <Pressable onPress={() => scanReceipt(true)} disabled={scanning} accessibilityLabel={t('fromGallery')}
            style={({ pressed }) => [s.button, { paddingHorizontal: 16, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
            <Ionicons name="images-outline" size={18} color={c.accent} />
          </Pressable>
        </View>
      )}
      {scanned && (
        <Text style={[s.muted, { color: c.success }]}>
          {t('scanned')}{spentOn ? ` · ${new Date(spentOn + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long' })}` : ''}
        </Text>
      )}
      <View style={[s.card, { alignItems: 'flex-start' }]}>
        <Text style={s.label}>{t('amount')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <TextInput style={[s.hero, { minWidth: 120, padding: 0 }]} placeholder="0,00" placeholderTextColor={c.line}
            keyboardType="decimal-pad" autoFocus={!id && scan !== '1'} value={amount} onChangeText={setAmount} />
          <Text style={[s.hero, { color: c.muted }]}>€</Text>
        </View>
      </View>
      <TextInput style={s.input} placeholder={t('notePh')} placeholderTextColor={c.muted}
        value={note} onChangeText={setNote} />
      <Text style={s.label}>{t('category')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {cats.map((k) => <Chip key={k.id} icon={k.icon as IconName} label={k.name} on={k.id === categoryId} onPress={() => setCategoryId(k.id)} />)}
        {cats.length === 0 && <Text style={s.muted}>{t('noCats')}</Text>}
      </View>
      <Text style={s.label}>{t('paidBy')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {members.map((m) => <Chip key={m.user_id} icon="person-outline" label={m.name} on={m.user_id === paidBy} onPress={() => setPaidBy(m.user_id)} />)}
      </View>
      {error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.button} onPress={save}>
        <Text style={s.buttonText}>{id ? t('saveChanges') : t('saveExpense')}</Text>
      </Pressable>
      {id && <Text style={[s.link, { color: c.danger }]} onPress={remove}>{t('deleteExpense')}</Text>}
    </ScrollView>
  );
}
