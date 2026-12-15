import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { useCouple } from '@/lib/couple';
import { supabase } from '@/lib/supabase';
import { c, s, type IconName } from '@/lib/ui';

function Item({ icon, label, onPress, danger, last }:
  { icon: IconName; label: string; onPress: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, last && { borderBottomWidth: 0 }, { opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={icon} size={20} color={danger ? c.danger : c.accent} />
        <Text style={[s.text, danger && { color: c.danger }]}>{label}</Text>
      </View>
      {!danger && <Ionicons name="chevron-forward" size={18} color={c.muted} />}
    </Pressable>
  );
}

export default function Menu() {
  const couple = useCouple();
  const [name, setName] = useState(couple.me.name);
  const [saved, setSaved] = useState(false);

  async function saveName() {
    if (!name.trim() || name.trim() === couple.me.name) return;
    const { error } = await supabase.from('members').update({ name: name.trim() }).eq('user_id', couple.me.user_id);
    if (!error) { setSaved(true); couple.reload?.(); }
  }

  const invite = () => Share.share({ message: `Rejoins-moi sur Duo avec le code ${couple.inviteCode}` });

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <View style={s.card}>
        <Text style={s.label}>Votre duo</Text>
        <Text style={s.h1}>{couple.me.name}{couple.partner ? ` & ${couple.partner.name}` : ''}</Text>
        {!couple.partner && (
          <>
            <Text style={s.muted}>{"Ton/ta partenaire n'a pas encore rejoint. Partage ce code :"}</Text>
            <Text style={[s.hero, { letterSpacing: 6, color: c.accent }]}>{couple.inviteCode}</Text>
            <Pressable style={s.button} onPress={invite}><Text style={s.buttonText}>Partager le code</Text></Pressable>
            <Text style={s.link} onPress={couple.reload}>Actualiser</Text>
          </>
        )}
      </View>

      <View style={s.card}>
        <Text style={s.label}>Mon prénom</Text>
        <TextInput style={s.input} value={name} onChangeText={(t) => { setName(t); setSaved(false); }}
          onEndEditing={saveName} returnKeyType="done" />
        {saved && <Text style={[s.muted, { color: c.success }]}>Prénom enregistré.</Text>}
      </View>

      <View style={[s.card, { paddingVertical: 4, gap: 0 }]}>
        <Item icon="chatbubble-ellipses-outline" label="Demander un conseil" onPress={() => { router.back(); router.push('/chat'); }} />
        {couple.partner && <Item icon="key-outline" label={`Code du duo : ${couple.inviteCode}`} onPress={invite} />}
        <Item icon="log-out-outline" label="Se déconnecter" danger last onPress={() => supabase.auth.signOut()} />
      </View>

      <Text style={[s.muted, { textAlign: 'center' }]}>Duo · version {Constants.expoConfig?.version}</Text>
    </ScrollView>
  );
}
