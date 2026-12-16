import { Text, View } from 'react-native';
import { c, f } from '@/lib/ui';

const LIGHT = '#8FB0F2';

// Two interlocking rings: the left one passes over at the top crossing, under at the bottom.
export function Rings({ size = 64, a = c.accent, b = LIGHT }: { size?: number; a?: string; b?: string }) {
  const r = size / 2, w = size * 0.15, gap = r * 1.1;
  const ring = (color: string, left: number, top = 0) => (
    <View style={{ position: 'absolute', left, top, width: size, height: size, borderRadius: r, borderWidth: w, borderColor: color }} />
  );
  return (
    <View style={{ width: size + gap, height: size }}>
      {ring(b, gap)}
      {ring(a, 0)}
      {/* bottom crossing: a slice of the right ring drawn back on top */}
      <View style={{ position: 'absolute', left: r * 1.05, top: size * 0.62, width: r, height: size * 0.38, overflow: 'hidden' }}>
        {ring(b, gap - r * 1.05, -size * 0.62)}
      </View>
    </View>
  );
}

// Rings + "coupl" wordmark in Fraunces.
export default function Logo({ size = 40, onAccent }: { size?: number; onAccent?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }}>
      <Rings size={size} a={onAccent ? c.onAccent : c.accent} b={onAccent ? '#A9C2F5' : LIGHT} />
      <Text style={{ fontFamily: f.brand, fontSize: size * 1.15, color: onAccent ? c.onAccent : c.text, letterSpacing: -size * 0.04,
        includeFontPadding: false }}>
        coupl
      </Text>
    </View>
  );
}
