import { createContext, useContext } from 'react';
import { t } from './i18n';
import type { Member } from './supabase';

export type Couple = { coupleId: string; inviteCode: string; me: Member; partner?: Member; reload?: () => void };

export const CoupleContext = createContext<Couple | null>(null);

export const useCouple = () => useContext(CoupleContext)!;

export const nameOf = (couple: Couple, userId: string | null) =>
  userId === couple.me.user_id ? couple.me.name
  : userId === couple.partner?.user_id ? couple.partner.name
  : t('nobody');
