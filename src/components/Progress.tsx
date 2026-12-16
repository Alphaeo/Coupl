import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { c } from '@/lib/ui';

// Progress bar that eases to its value (scaleX from the left, on the native driver).
export default function Progress({ ratio, color = c.accent, track = c.accentSoft, height = 6 }:
  { ratio: number; color?: string; track?: string; height?: number }) {
  const [v] = useState(() => new Animated.Value(0));
  const to = Math.max(0, Math.min(ratio, 1));
  useEffect(() => {
    Animated.timing(v, { toValue: to, duration: 450, useNativeDriver: true }).start();
  }, [v, to]);
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={{ height, backgroundColor: color, transformOrigin: 'left', transform: [{ scaleX: v }] }} />
    </View>
  );
}
