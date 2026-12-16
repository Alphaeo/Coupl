import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Rings } from '@/components/Logo';
import { c, s, type IconName } from '@/lib/ui';

// Small illustration built from the logo's rings around a subject icon, then a line of text and an optional action.
export function Illustration({ icon, size = 112 }: { icon: IconName; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size * 0.86, height: size * 0.86, borderRadius: size, backgroundColor: c.accentSoft }} />
      <View style={{ position: 'absolute', top: 0, right: -size * 0.08, transform: [{ rotate: '-18deg' }], opacity: 0.9 }}>
        <Rings size={size * 0.26} />
      </View>
      <Ionicons name={icon} size={size * 0.42} color={c.accent} />
    </View>
  );
}

export default function EmptyState({ icon, title, text, children }: { icon: IconName; title?: string; text: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 12 }}>
      <Illustration icon={icon} />
      {title && <Text style={[s.h2, { textAlign: 'center' }]}>{title}</Text>}
      <Text style={[s.muted, { textAlign: 'center', maxWidth: 300 }]}>{text}</Text>
      {children}
    </View>
  );
}
