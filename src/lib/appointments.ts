import type { IconName } from './ui';

// Appointment kinds. Stored in events.kind; an event without kind is a plain agenda entry.
export const KINDS: Record<string, { label: string; icon: IconName }> = {
  medecin: { label: 'Médecin', icon: 'medkit-outline' },
  dentiste: { label: 'Dentiste', icon: 'happy-outline' },
  specialiste: { label: 'Spécialiste', icon: 'pulse-outline' },
  enfants: { label: 'Enfants', icon: 'people-outline' },
  veto: { label: 'Vétérinaire', icon: 'paw-outline' },
  admin: { label: 'Administratif', icon: 'document-text-outline' },
  autre: { label: 'Autre', icon: 'calendar-clear-outline' },
};

export const kindOf = (k: string | null) => (k ? KINDS[k] ?? KINDS.autre : null);
