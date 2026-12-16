import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';
import { c, f, s, type IconName } from '@/lib/ui';

// One row of the side panel and of the Services page.
export default function MenuItem({ icon, label, sub, onPress, danger, badge }:
  { icon: IconName; label: string; sub?: string; onPress?: () => void; danger?: boolean; badge?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={20} color={danger ? c.danger : c.accent} />
      <View style={{ flex: 1 }}>
        <Text style={[s.text, danger && { color: c.danger }]}>{label}</Text>
        {sub && <Text style={s.muted}>{sub}</Text>}
      </View>
      {badge
        ? <Text style={{ fontFamily: f.bodyBold, fontSize: 12, color: c.accent, backgroundColor: c.accentSoft,
            paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' }}>{badge}</Text>
        : onPress && !danger && <Ionicons name="chevron-forward" size={18} color={c.muted} />}
    </Pressable>
  );
}
