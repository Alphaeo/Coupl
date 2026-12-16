import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';
import { isoDay, monthGrid } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { c, f, s } from '@/lib/ui';

const cell = { width: `${100 / 7}%` } as const;

// Month calendar. `month` is the 1st of the shown month; `marked` = ISO days with a dot.
export default function MonthGrid({ month, onMonth, selected, onSelect, marked = [] }: {
  month: Date; onMonth: (d: Date) => void;
  selected: string; onSelect: (iso: string) => void; marked?: string[];
}) {
  const y = month.getFullYear(), m = month.getMonth();
  const today = isoDay(new Date());
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text style={[s.h2, { textTransform: 'capitalize' }]}>
          {month.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}
        </Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {[-1, 1].map((n) => (
            <Pressable key={n} onPress={() => onMonth(new Date(y, m + n, 1))} hitSlop={8}
              accessibilityLabel={n < 0 ? t('prevMonth') : t('nextMonth')}
              style={{ width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
                backgroundColor: c.accentSoft }}>
              <Ionicons name={n < 0 ? 'chevron-back' : 'chevron-forward'} size={18} color={c.accent} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from(t('weekdays')).map((d, i) => (
          <Text key={i} style={[s.label, cell, { textAlign: 'center', marginBottom: 6 }]}>{d}</Text>
        ))}
        {monthGrid(y, m).map((d, i) => {
          if (!d) return <View key={i} style={cell} />;
          const iso = isoDay(new Date(y, m, d));
          const on = iso === selected;
          return (
            <Pressable key={i} onPress={() => onSelect(iso)} style={[cell, { aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }]}>
              <View style={{ width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                backgroundColor: on ? c.accent : 'transparent',
                borderWidth: iso === today && !on ? 1 : 0, borderColor: c.accent }}>
                <Text style={{ fontFamily: on || iso === today ? f.bodyBold : f.body, fontSize: 15,
                  color: on ? c.onAccent : c.text, fontVariant: ['tabular-nums'] }}>{d}</Text>
              </View>
              <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2,
                backgroundColor: marked.includes(iso) ? c.accent : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
