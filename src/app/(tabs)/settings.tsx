import { Share, Text, View } from 'react-native';
import { useCouple } from '@/lib/couple';
import { supabase } from '@/lib/supabase';
import { s } from '@/lib/ui';

export default function Settings() {
  const couple = useCouple();
  return (
    <View style={s.screen}>
      <Text style={s.label}>Vous</Text>
      <Text style={[s.h1, { marginBottom: 32 }]}>
        {couple.me.name}{couple.partner ? ` & ${couple.partner.name}` : ''}
      </Text>
      {!couple.partner && (
        <>
          <Text style={s.label}>{"Code d'invitation"}</Text>
          <Text style={[s.h1, { letterSpacing: 6 }]}>{couple.inviteCode}</Text>
          <Text style={s.link} onPress={() => Share.share({ message: `Rejoins-moi sur Duo avec le code ${couple.inviteCode}` })}>
            Partager le code
          </Text>
          <Text style={s.link} onPress={couple.reload}>Mon/ma partenaire a rejoint</Text>
        </>
      )}
      <Text style={[s.link, { marginTop: 'auto' }]} onPress={() => supabase.auth.signOut()}>Se déconnecter</Text>
    </View>
  );
}
