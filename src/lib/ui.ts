import 'expo-sqlite/localStorage/install';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { useSyncExternalStore, type ComponentProps } from 'react';
import { Appearance, StyleSheet } from 'react-native';

// Design tokens: see DESIGN.md. No colors hard-coded elsewhere.
const light = {
  bg: '#F3F6FB',
  surface: '#FFFFFF',
  text: '#0D1B2E',
  muted: '#5F6C83',
  line: '#E2E8F2',
  accent: '#1E5BD8',
  accentSoft: '#E7EEFC',
  onAccent: '#FFFFFF',
  success: '#2F855A',
  warning: '#B7791F',
  danger: '#C53D3D',
};

const dark: typeof light = {
  bg: '#0B1220',
  surface: '#141C2B',
  text: '#E6ECF5',
  muted: '#93A0B5',
  line: '#243047',
  accent: '#4C82F0',
  accentSoft: '#1B2A47',
  onAccent: '#FFFFFF',
  success: '#48A877',
  warning: '#D69E2E',
  danger: '#E06363',
};

// Mutable on purpose: the theme swaps values in place, then the root remounts so every render reads them.
export const c = { ...light };

export const f = {
  display: 'BricolageGrotesque_700Bold',
  displayMedium: 'BricolageGrotesque_600SemiBold',
  body: 'Manrope_500Medium',
  bodyBold: 'Manrope_700Bold',
  brand: 'Fraunces_600SemiBold', // wordmark only
};

export type IconName = ComponentProps<typeof Ionicons>['name'];

const makeStyles = () => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: 20, paddingBottom: 140, gap: 16 },
  h1: { fontFamily: f.display, fontSize: 28, color: c.text, letterSpacing: -0.5 },
  hero: { fontFamily: f.display, fontSize: 40, color: c.text, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  h2: { fontFamily: f.displayMedium, fontSize: 20, color: c.text },
  label: { fontFamily: f.bodyBold, fontSize: 12, color: c.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  text: { fontFamily: f.body, fontSize: 16, color: c.text },
  strong: { fontFamily: f.bodyBold, fontSize: 16, color: c.text },
  muted: { fontFamily: f.body, fontSize: 14, color: c.muted },
  num: { fontFamily: f.bodyBold, fontSize: 16, color: c.text, fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.line,
    padding: 16, gap: 12,
  },
  input: {
    fontFamily: f.body, fontSize: 16, color: c.text, backgroundColor: c.surface,
    borderWidth: 1, borderColor: c.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
  },
  button: { backgroundColor: c.accent, borderRadius: 10, paddingVertical: 15, alignItems: 'center' },
  buttonText: { fontFamily: f.bodyBold, color: c.onAccent, fontSize: 16 },
  link: { fontFamily: f.bodyBold, color: c.accent, fontSize: 15, textAlign: 'center', padding: 12 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line,
  },
  error: { fontFamily: f.body, color: c.danger, fontSize: 14 },
  floating: {
    shadowColor: '#0D1B2E', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
});

export const s = makeStyles();

export type ThemePref = 'system' | 'light' | 'dark';
const saved = localStorage.getItem('theme');
let pref: ThemePref = saved === 'light' || saved === 'dark' ? saved : 'system';
let scheme: 'light' | 'dark' = 'light';
const listeners = new Set<() => void>();

function apply() {
  scheme = pref === 'system' ? (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light') : pref;
  Object.assign(c, scheme === 'dark' ? dark : light);
  Object.assign(s, makeStyles());
  listeners.forEach((f) => f());
}
apply();
Appearance.addChangeListener(() => { if (pref === 'system') apply(); });

export const getThemePref = () => pref;
export function setThemePref(p: ThemePref) {
  pref = p;
  localStorage.setItem('theme', p);
  apply();
}
export const useScheme = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => scheme);
