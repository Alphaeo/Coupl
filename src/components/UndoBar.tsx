import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/lib/i18n';
import { dismissUndo, undo, useUndo } from '@/lib/undo';
import { c, f, s } from '@/lib/ui';

// "Deleted · Undo" bar, above the tab bar, for 5 seconds after any deletion.
export default function UndoBar() {
  const pending = useUndo();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => dismissUndo(pending.id), 5000);
    return () => clearTimeout(timer);
  }, [pending]);
  if (!pending) return null;
  return (
    <View accessibilityLiveRegion="polite" style={[s.floating, { position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 140,
      backgroundColor: c.text, borderRadius: 10, paddingLeft: 16, flexDirection: 'row', alignItems: 'center' }]}>
      <Text style={{ flex: 1, fontFamily: f.body, color: c.bg }} numberOfLines={1}>{t('deleted', { x: pending.label })}</Text>
      <Pressable onPress={undo} hitSlop={8} style={{ padding: 14 }}>
        <Text style={{ fontFamily: f.bodyBold, color: c.bg }}>{t('undo')}</Text>
      </Pressable>
    </View>
  );
}
