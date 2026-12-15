import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text } from 'react-native';
import { c, f, type IconName } from '@/lib/ui';

export default function Chip({ label, on, onPress, icon, color = c.accent }:
  { label: string; on: boolean; onPress: () => void; icon?: IconName; color?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8,
        backgroundColor: on ? color : c.surface, borderWidth: 1, borderColor: on ? color : c.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      {icon && <Ionicons name={icon} size={16} color={on ? c.onAccent : color} />}
      <Text style={{ fontFamily: f.bodyBold, fontSize: 14, color: on ? c.onAccent : c.text }}>{label}</Text>
    </Pressable>
  );
}
