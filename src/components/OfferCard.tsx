import Ionicons from '@expo/vector-icons/Ionicons';
import { Linking, Pressable, Text, View } from 'react-native';
import { t, tk } from '@/lib/i18n';
import type { Offer, Why } from '@/lib/offers';
import { supabase } from '@/lib/supabase';
import { c, f, s } from '@/lib/ui';

// The click is counted (offer id only), then the partner's tracked link opens in the browser.
function openOffer(o: Offer) {
  supabase.from('offer_clicks').insert({ offer_id: o.id }).then();
  if (o.url.startsWith('https://')) Linking.openURL(o.url);
}

export default function OfferCard({ offer, why }: { offer: Offer; why: Why }) {
  return (
    <View style={s.card}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text style={s.label}>{offer.partner}</Text>
        {offer.gain && (
          <Text style={{ fontFamily: f.bodyBold, fontSize: 13, color: c.success }} numberOfLines={1}>{offer.gain}</Text>
        )}
      </View>
      <Text style={s.h2}>{offer.title}</Text>
      {offer.description && <Text style={s.text}>{offer.description}</Text>}
      {why && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="information-circle-outline" size={16} color={c.muted} />
          <Text style={[s.muted, { flex: 1 }]}>
            {'kind' in why ? t('offerWhyKind', { k: tk(`sub.${why.kind}`).toLowerCase() }) : t('offerWhyCat', { c: why.category })}
          </Text>
        </View>
      )}
      <Pressable onPress={() => openOffer(offer)} accessibilityRole="link"
        style={({ pressed }) => [s.button, { flexDirection: 'row', justifyContent: 'center', gap: 8, opacity: pressed ? 0.8 : 1 }]}>
        <Text style={s.buttonText}>{t('seeOffer')}</Text>
        <Ionicons name="open-outline" size={16} color={c.onAccent} />
      </Pressable>
      <Text style={[s.muted, { fontSize: 12 }]}>
        {t('partnerLink')}{offer.ends_on ? ` · ${t('offerUntil', { d: offer.ends_on.split('-').reverse().join('/') })}` : ''}
      </Text>
    </View>
  );
}
