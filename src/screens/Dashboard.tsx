import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Logo from '../components/Logo';
import { Bar, Card, H1, Mute, Pill } from '../components/ui';
import { syncNow } from '../engine';
import { useEngine } from '../useEngine';
import { C } from '../theme';

const ago = (t: number) => { if (!t) return 'never'; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? `${s}s ago` : `${Math.round(s / 60)} min ago`; };

export default function Dashboard() {
  const e = useEngine();
  const c = e.config;
  const count = (st: string) => e.history.filter((h) => h.status === st).length;
  const live = c.enabled && e.online;
  const color = !c.enabled ? C.warn : e.online ? C.ok : C.bad;
  const label = !c.enabled ? 'Paused' : e.online ? 'Online' : 'Offline';
  return (
    <ScrollView contentContainerStyle={s.wrap} refreshControl={<RefreshControl refreshing={false} onRefresh={syncNow} tintColor={C.brand2} />}>
      <View style={s.top}><Logo size={40} /><View><H1 style={{ fontSize: 22 }}>Dashboard</H1><Mute>{c.backendUrl.replace(/^https?:\/\//, '')}</Mute></View></View>

      <Card style={{ gap: 12 }}>
        <View style={s.row}>
          <View style={[s.ring, { borderColor: color }]}><View style={[s.core, { backgroundColor: color }]} /></View>
          <View style={{ flex: 1 }}>
            <Text style={[s.state, { color }]}>{label}</Text>
            <Mute>Last sync {ago(e.lastSync)}</Mute>
          </View>
        </View>
        {!!e.lastError && <Text style={s.warn} accessibilityRole="alert">{e.lastError}</Text>}
        {!e.smsPermission && <Text style={s.warn}>SMS permission is off. Messages cannot be sent.</Text>}
        {e.limitReached && <Text style={s.warn}>Sending limit reached. Messages stay pending until the limit frees up.</Text>}
        {live && !e.lastError && !e.limitReached && <Mute>Keep this app open and the phone charged and online. Pull down to sync now.</Mute>}
      </Card>

      <View style={s.grid}>
        <Card style={s.stat}><Mute>Sent today</Mute><Text style={s.big}>{e.sentDay}</Text><Bar value={e.sentDay} max={c.dailyLimit} /><Mute>of {c.dailyLimit} per day</Mute></Card>
        <Card style={s.stat}><Mute>This hour</Mute><Text style={s.big}>{e.sentHour}</Text><Bar value={e.sentHour} max={c.hourlyLimit} color={C.brand2} /><Mute>of {c.hourlyLimit} per hour</Mute></Card>
      </View>
      <View style={s.grid}>
        <Card style={s.stat}><Mute>Delivered</Mute><Text style={[s.big, { color: C.ok }]}>{count('delivered')}</Text></Card>
        <Card style={s.stat}><Mute>Sent, awaiting report</Mute><Text style={[s.big, { color: C.brand2 }]}>{count('sent')}</Text></Card>
        <Card style={s.stat}><Mute>Failed</Mute><Text style={[s.big, { color: C.bad }]}>{count('failed')}</Text></Card>
      </View>

      <Card style={{ gap: 10 }}>
        <Text style={s.sec}>Latest</Text>
        {e.history.slice(0, 4).map((h) => (
          <View key={h.id} style={s.item}>
            <View style={{ flex: 1 }}><Text style={s.num}>{h.mobile}</Text><Mute numberOfLines={1}>{h.preview}</Mute></View>
            <Pill status={h.status} />
          </View>
        ))}
        {e.history.length === 0 && <Mute>No messages yet. They appear here when your website sends one.</Mute>}
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingTop: 48, paddingBottom: 30 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ring: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  core: { width: 18, height: 18, borderRadius: 9 },
  state: { fontSize: 22, fontWeight: '800' },
  warn: { color: C.warn, fontSize: 13, lineHeight: 19 },
  grid: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 8, padding: 14 },
  big: { color: C.text, fontSize: 28, fontWeight: '800' },
  sec: { color: C.text, fontSize: 16, fontWeight: '800' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  num: { color: C.text, fontWeight: '700', fontSize: 15 },
});
