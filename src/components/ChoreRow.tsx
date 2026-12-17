import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';
import Pop from '@/components/Pop';
import { assigneeOf, colorOf, nameOf, type Couple } from '@/lib/couple';
import { weekIndex, weekStart } from '@/lib/dates';
import { done as doneFeedback, tick } from '@/lib/feedback';
import { t } from '@/lib/i18n';
import { supabase, type Chore } from '@/lib/supabase';
import { itemMenu, save } from '@/lib/undo';
import { c, f, s, type IconName } from '@/lib/ui';

// Each chore category gets its own muted hue so tiles are scannable at a glance.
// Keys are stored in chores.category (French codes); labels come from i18n.
export const CATEGORIES: Record<string, { icon: IconName; color: string }> = {
  Cuisine: { icon: 'restaurant-outline', color: '#C9822B' },
  Ménage: { icon: 'sparkles-outline', color: '#2F7FBF' },
  Linge: { icon: 'shirt-outline', color: '#7B61C4' },
  Courses: { icon: 'basket-outline', color: '#2F855A' },
  Admin: { icon: 'document-text-outline', color: '#5F6C83' },
  Maison: { icon: 'hammer-outline', color: '#B55A3C' },
};
const cat = (name: string) => CATEGORIES[name] ?? CATEGORIES.Maison;

// Weekly chores reset every Monday; one-off chores stay done once done.
export const isDone = (ch: Chore) => !!ch.done_at && (!ch.weekly || new Date(ch.done_at) >= weekStart());

export default function ChoreRow({ ch, couple, onAccent, last }: { ch: Chore; couple: Couple; onAccent?: boolean; last?: boolean }) {
  const done = isDone(ch);
  const week = weekIndex();
  const who = assigneeOf(couple, ch, week);
  const color = colorOf(couple, who);
  const toggle = () => {
    if (done) tick(); else doneFeedback();
    save(supabase.from('chores').update({ done_at: done ? null : new Date().toISOString() }).eq('id', ch.id));
  };
  // Tap on the name cycles who's assigned this week: nobody -> me -> partner -> nobody.
  const cycle = () => {
    tick();
    const order = [null, couple.me.user_id, couple.partner?.user_id ?? null];
    const wanted = order[(order.indexOf(who) + 1) % order.length];
    // A rotating chore stores the even-week assignee: on odd weeks, store the other person.
    const flip = ch.weekly && ch.rotate && wanted && couple.partner && week % 2 === 1;
    const stored = flip ? (wanted === couple.me.user_id ? couple.partner!.user_id : couple.me.user_id) : wanted;
    save(supabase.from('chores').update({ assigned_to: stored }).eq('id', ch.id));
  };
  return (
    <View style={[s.row, { borderColor: onAccent ? 'rgba(255,255,255,0.2)' : c.line }, last && { borderBottomWidth: 0 }]}>
      <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={toggle}
        onLongPress={() => itemMenu('chores', ch, ch.title)}
        accessibilityRole="checkbox" accessibilityState={{ checked: done }}>
        <Pop on={done}>
          <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24}
            color={onAccent ? c.onAccent : done ? c.success : cat(ch.category).color} />
        </Pop>
        <Text style={[s.text, { color: onAccent ? c.onAccent : c.text, flex: 1 }, done && { opacity: 0.55, textDecorationLine: 'line-through' }]}>
          {ch.title}
        </Text>
        {ch.rotate && <Ionicons name="repeat" size={16} color={onAccent ? c.onAccent : c.muted} accessibilityLabel={t('rotate')} />}
      </Pressable>
      <Pressable onPress={cycle} hitSlop={6} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6,
        backgroundColor: onAccent ? 'rgba(255,255,255,0.18)' : color ? `${color}22` : c.accentSoft }}>
        <Text style={{ fontFamily: f.bodyBold, fontSize: 13, color: onAccent ? c.onAccent : color ?? c.accent }}>
          {who ? nameOf(couple, who) : t('who')}
        </Text>
      </Pressable>
    </View>
  );
}
