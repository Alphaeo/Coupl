import { StyleSheet } from 'react-native';

export const c = {
  bg: '#FAFAF8',
  text: '#1C1C1A',
  muted: '#8A8A85',
  line: '#E8E8E3',
  accent: '#2F6F5E',
  danger: '#B3472F',
};

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg, padding: 24 },
  h1: { fontSize: 28, fontWeight: '600', color: c.text, marginBottom: 8 },
  label: { fontSize: 13, color: c.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  text: { fontSize: 16, color: c.text },
  muted: { fontSize: 14, color: c.muted },
  input: {
    borderBottomWidth: 1, borderColor: c.line, paddingVertical: 12,
    fontSize: 17, color: c.text, marginBottom: 16,
  },
  button: { backgroundColor: c.accent, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { color: c.accent, fontSize: 15, textAlign: 'center', padding: 12 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line,
  },
  error: { color: c.danger, marginBottom: 12 },
});
