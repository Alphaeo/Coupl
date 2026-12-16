import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import EmptyState from '@/components/EmptyState';
import IconBubble from '@/components/IconBubble';
import PersonTag from '@/components/PersonTag';
import Skeleton from '@/components/Skeleton';
import { kindOf } from '@/lib/appointments';
import { nameOf, useCouple } from '@/lib/couple';
import { isoDay } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { supabase, type CalendarEvent } from '@/lib/supabase';
import { itemMenu } from '@/lib/undo';
import { c, f, s } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

const longDate = (iso: string) =>
  new Date(iso + 'T00:00').toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });

function relative(iso: string) {
  const days = Math.round((new Date(iso + 'T00:00').getTime() - new Date(isoDay(new Date()) + 'T00:00').getTime()) / 86400000);
  return days === 0 ? t('today') : days === 1 ? t('tomorrow') : t('inDays', { n: days });
}

// Upcoming appointments; shown inside the Agenda tab (header = the segment switch).
export default function Appointments({ header }: { header?: ReactNode }) {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('events').select('*').not('kind', 'is', null)
    .gte('day', isoDay(new Date())).order('day').order('at', { nullsFirst: true }), []);
  const { rows, loaded } = useLive<CalendarEvent>('events', query);
  const [next, ...later] = rows;
  const forWho = (e: CalendarEvent) => (e.who ? t('forWho', { p: nameOf(couple, e.who) }) : t('forUs'));

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      {header}
      {!loaded && <View style={s.card}><Skeleton rows={2} /></View>}

      {loaded && !next && (
        <View style={s.card}>
          <EmptyState icon="medkit-outline" title={t('noAppt')} text={t('apptEmpty')}>
            <Pressable style={[s.button, { alignSelf: 'stretch' }]} onPress={() => router.push('/appointment')}>
              <Text style={s.buttonText}>{t('addAppt')}</Text>
            </Pressable>
          </EmptyState>
        </View>
      )}

      {next && (
        <View style={[s.card, { backgroundColor: c.accent, borderColor: c.accent }]}>
          <Text style={[s.label, { color: c.onAccent, opacity: 0.8 }]}>{t('nextAppt')} · {relative(next.day)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)',
              alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={kindOf(next.kind)!.icon} size={24} color={c.onAccent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.h2, { color: c.onAccent }]} numberOfLines={2}>{next.title}</Text>
              <Text style={{ fontFamily: f.body, color: c.onAccent, opacity: 0.9 }}>{kindOf(next.kind)!.label} · {forWho(next)}</Text>
            </View>
          </View>
          <View style={{ gap: 6 }}>
            <Text style={{ fontFamily: f.bodyBold, color: c.onAccent }}>
              {longDate(next.day)}{next.at ? t('atTime', { t: next.at.slice(0, 5) }) : ''}
            </Text>
            {next.place && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="location-outline" size={16} color={c.onAccent} />
                <Text style={{ fontFamily: f.body, color: c.onAccent }}>{next.place}</Text>
              </View>
            )}
            {next.notes && <Text style={{ fontFamily: f.body, color: c.onAccent, opacity: 0.85 }}>{next.notes}</Text>}
          </View>
        </View>
      )}

      {later.length > 0 && (
        <View style={[s.card, { gap: 0 }]}>
          <Text style={[s.label, { marginBottom: 4 }]}>{t('then')}</Text>
          {later.map((e, i) => (
            <Pressable key={e.id} style={[s.row, i === later.length - 1 && { borderBottomWidth: 0 }]}
              onLongPress={() => itemMenu('events', e, e.title)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <IconBubble name={kindOf(e.kind)!.icon} />
                <View style={{ flex: 1 }}>
                  <Text style={s.strong} numberOfLines={1}>{e.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <PersonTag couple={couple} userId={e.who} none={t('both')} />
                    {e.place && <Text style={s.muted} numberOfLines={1}>· {e.place}</Text>}
                  </View>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[s.num, { fontSize: 14 }]}>
                  {new Date(e.day + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}
                </Text>
                {e.at && <Text style={s.muted}>{e.at.slice(0, 5)}</Text>}
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {next && <Text style={[s.muted, { textAlign: 'center' }]}>{t('apptHint')}</Text>}
    </ScrollView>
  );
}
