import * as Haptics from 'expo-haptics';

// Light haptics for everyday actions; failures (unsupported device) are ignored.
export const tick = () => { Haptics.selectionAsync().catch(() => {}); };
export const done = () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
export const thud = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); };
