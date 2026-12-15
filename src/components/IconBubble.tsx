import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { c, type IconName } from '@/lib/ui';

export default function IconBubble({ name, color = c.accent, size = 40 }:
  { name: IconName; color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: `${color}1A`,
      alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={size * 0.5} color={color} />
    </View>
  );
}
