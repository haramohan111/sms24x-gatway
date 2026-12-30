import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { C, R, statusColor, statusLabel } from '../theme';

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.card, style]}>{children}</View>
);

export const Button = ({ title, onPress, kind = 'primary', disabled, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; style?: ViewStyle;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    style={({ pressed }) => [s.btn, kind === 'primary' && s.btnP, kind === 'ghost' && s.btnG, kind === 'danger' && s.btnD, (pressed || disabled) && { opacity: 0.6 }, style]}>
    <Text style={[s.btnT, kind === 'ghost' && { color: C.text }, kind === 'danger' && { color: C.bad }]}>{title}</Text>
  </Pressable>
);

export const Pill = ({ status }: { status: string }) => (
  <View style={[s.pill, { backgroundColor: statusColor(status) + '22' }]}>
    <View style={[s.dot, { backgroundColor: statusColor(status) }]} />
    <Text style={[s.pillT, { color: statusColor(status) }]}>{statusLabel(status)}</Text>
  </View>
);

export const H1 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.h1, style]}>{children}</Text>;
export const Mute = ({ children, style, numberOfLines }: { children: React.ReactNode; style?: TextStyle; numberOfLines?: number }) => <Text style={[s.mute, style]} numberOfLines={numberOfLines}>{children}</Text>;

export const Bar = ({ value, max, color = C.brand }: { value: number; max: number; color?: string }) => (
  <View style={s.bar}>
    <View style={{ height: 8, borderRadius: 4, backgroundColor: color, width: `${Math.min(100, max ? (value / max) * 100 : 0)}%` }} />
  </View>
);

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 18, borderWidth: 1, borderColor: C.line },
  btn: { height: 50, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnP: { backgroundColor: C.brand },
  btnG: { backgroundColor: C.card2, borderWidth: 1, borderColor: C.line },
  btnD: { backgroundColor: '#F8717120', borderWidth: 1, borderColor: '#F8717155' },
  btnT: { color: '#fff', fontSize: 16, fontWeight: '700' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillT: { fontSize: 12, fontWeight: '700' },
  h1: { color: C.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.3 },
  mute: { color: C.mute, fontSize: 13, lineHeight: 19 },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
});
