import { Text, View } from 'react-native';
import { colorOf, nameOf, type Couple } from '@/lib/couple';
import { c, f } from '@/lib/ui';

// Name in the person's colour, with a dot. `none` is the label when nobody is set (e.g. "Both of us").
export default function PersonTag({ couple, userId, size = 13, none }:
  { couple: Couple; userId: string | null; size?: number; none?: string }) {
  const color = colorOf(couple, userId);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {color && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />}
      <Text style={{ fontFamily: f.bodyBold, fontSize: size, color: color ?? c.muted }}>{!userId && none ? none : nameOf(couple, userId)}</Text>
    </View>
  );
}
