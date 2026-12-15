import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { nameOf, useCouple } from '@/lib/couple';
import { balance, euros } from '@/lib/money';
import { supabase, type Expense } from '@/lib/supabase';
import { s } from '@/lib/ui';
import { useLive } from '@/lib/useLive';

const monthStart = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export default function Budget() {
  const couple = useCouple();
  const query = useCallback(() => supabase.from('expenses').select('*')
    .gte('spent_on', monthStart()).order('spent_on', { ascending: false }), []);
  const { rows } = useLive<Expense>('expenses', query);

  const total = rows.reduce((t, e) => t + e.amount_cents, 0);
  const b = balance(rows, couple.me.user_id);
  const partner = couple.partner?.name ?? 'ton/ta partenaire';
  const byCategory = Object.entries(
    rows.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.category]: (acc[e.category] ?? 0) + e.amount_cents }), {}),
  ).sort((a, z) => z[1] - a[1]);

  return (
    <View style={s.screen}>
      <FlatList
        data={rows}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={
          <View style={{ marginBottom: 24 }}>
            <Text style={s.label}>Ce mois-ci</Text>
            <Text style={[s.h1, { fontSize: 44 }]}>{euros(total)}</Text>
            <Text style={s.muted}>
              {b === 0 ? 'Vous êtes quittes.'
                : b > 0 ? `${partner} te doit ${euros(b)}`
                : `Tu dois ${euros(-b)} à ${partner}`}
            </Text>
            {byCategory.length > 0 && (
              <View style={{ marginTop: 24 }}>
                {byCategory.map(([cat, cents]) => (
                  <View key={cat} style={s.row}>
                    <Text style={s.text}>{cat}</Text>
                    <Text style={s.text}>{euros(cents)}</Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={[s.label, { marginTop: 32 }]}>Dépenses</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable style={s.row} onPress={() => router.push({ pathname: '/add-expense', params: { id: item.id } })}>
            <View>
              <Text style={s.text}>{item.note || item.category}</Text>
              <Text style={s.muted}>{nameOf(couple, item.paid_by)} · {item.spent_on}</Text>
            </View>
            <Text style={s.text}>{euros(item.amount_cents)}</Text>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={s.muted}>Aucune dépense ce mois-ci.</Text>}
      />
      <Pressable style={s.button} onPress={() => router.push('/add-expense')}>
        <Text style={s.buttonText}>Ajouter une dépense</Text>
      </Pressable>
    </View>
  );
}
