import { ScrollView, Text, View } from 'react-native';
import EmptyState from '@/components/EmptyState';
import OfferCard from '@/components/OfferCard';
import Skeleton from '@/components/Skeleton';
import { t } from '@/lib/i18n';
import { useOffers } from '@/lib/useOffers';
import { s } from '@/lib/ui';

// Partner offers: the ones matching the couple's spending first, then the rest.
export default function Offers() {
  const { matched, loaded, personal } = useOffers();
  const forYou = matched.filter((m) => m.why);
  const others = matched.filter((m) => !m.why);
  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]}>
      {!loaded && <View style={s.card}><Skeleton /></View>}
      {loaded && matched.length === 0 && <View style={s.card}><EmptyState icon="pricetags-outline" text={t('offersEmpty')} /></View>}
      {forYou.length > 0 && <Text style={s.label}>{t('offersForYou')}</Text>}
      {forYou.map((m) => <OfferCard key={m.offer.id} offer={m.offer} why={m.why} />)}
      {others.length > 0 && <Text style={s.label}>{forYou.length ? t('offersOthers') : t('offersAll')}</Text>}
      {others.map((m) => <OfferCard key={m.offer.id} offer={m.offer} why={null} />)}
      {loaded && matched.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{personal ? t('offersHowPersonal') : t('offersHowOff')}</Text>}
    </ScrollView>
  );
}
