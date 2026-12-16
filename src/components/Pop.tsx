import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated } from 'react-native';

// Springs its child when `on` flips (not on first render): a checkmark that bounces when ticked.
export default function Pop({ on, children }: { on: boolean; children: ReactNode }) {
  const [v] = useState(() => new Animated.Value(1));
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    v.setValue(0.6);
    Animated.spring(v, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }).start();
  }, [on, v]);
  return <Animated.View style={{ transform: [{ scale: v }] }}>{children}</Animated.View>;
}
