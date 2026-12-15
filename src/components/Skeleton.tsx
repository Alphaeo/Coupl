import { View } from 'react-native';
import { c } from '@/lib/ui';

// Placeholder rows shaped like a list while data loads.
export default function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View style={{ gap: 14 }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.line }} />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ height: 12, width: '60%', borderRadius: 4, backgroundColor: c.line }} />
            <View style={{ height: 10, width: '35%', borderRadius: 4, backgroundColor: c.line }} />
          </View>
        </View>
      ))}
    </View>
  );
}
