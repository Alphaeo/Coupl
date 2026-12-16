import { tk } from './i18n';
import type { IconName } from './ui';

// Appointment kinds. Stored in events.kind; an event without kind is a plain agenda entry.
export const KINDS: Record<string, { icon: IconName }> = {
  medecin: { icon: 'medkit-outline' },
  dentiste: { icon: 'happy-outline' },
  specialiste: { icon: 'pulse-outline' },
  enfants: { icon: 'people-outline' },
  veto: { icon: 'paw-outline' },
  admin: { icon: 'document-text-outline' },
  autre: { icon: 'calendar-clear-outline' },
};

export const kindLabel = (k: string) => tk(`kind.${KINDS[k] ? k : 'autre'}`);
export const kindOf = (k: string | null) => (k ? { ...(KINDS[k] ?? KINDS.autre), label: kindLabel(k) } : null);
