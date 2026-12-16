import { router, type Href } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import MenuItem from '@/components/MenuItem';
import { t } from '@/lib/i18n';
import { s } from '@/lib/ui';

const go = (href: Href) => () => router.push(href);

// Everything Coupl does on top of the daily tabs.
export default function Services() {
  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: 40 }]}>
      <Text style={s.label}>{t('svcFollow')}</Text>
      <View style={[s.card, { paddingVertical: 4, gap: 0 }]}>
        <MenuItem icon="sparkles-outline" label={t('weekSummary')} onPress={go('/summary')} />
        <MenuItem icon="calendar-number-outline" label={t('recapMenu')} onPress={go('/recap')} />
      </View>
      <Text style={s.label}>{t('svcTools')}</Text>
      <View style={[s.card, { paddingVertical: 4, gap: 0 }]}>
        <MenuItem icon="chatbubble-ellipses-outline" label={t('advisor')} sub={t('advisorDesc')} onPress={go('/chat')} />
        <MenuItem icon="folder-open-outline" label={t('documents')} sub={t('documentsDesc')} onPress={go('/documents')} />
        <MenuItem icon="pricetags-outline" label={t('offers')} sub={t('offersDesc')} onPress={go('/offers')} />
      </View>
    </ScrollView>
  );
}
