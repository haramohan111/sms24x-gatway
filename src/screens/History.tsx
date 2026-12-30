import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { H1, Mute, Pill } from '../components/ui';
import { useEngine } from '../useEngine';
import { C, R } from '../theme';

const TABS = ['all', 'sent', 'delivered', 'failed'] as const;

export default function History() {
  const { history } = useEngine();
  const [tab, setTab] = useState<(typeof TABS)[number]>('all');
  const rows = history.filter((h) => tab === 'all' || (tab === 'sent' ? h.status === 'sent' || h.status === 'sending' : h.status === tab));
  return (
    <View style={{ flex: 1, paddingTop: 48 }}>
      <View style={{ paddingHorizontal: 18, gap: 12 }}>
        <H1>History</H1>
        <View style={s.tabs}>
          {TABS.map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, tab === t && s.tabOn]} accessibilityState={{ selected: tab === t }}>
              <Text style={[s.tabT, tab === t && { color: '#fff' }]}>{t[0].toUpperCase() + t.slice(1)}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(h) => h.id}
        contentContainerStyle={{ padding: 18, gap: 10 }}
        ListEmptyComponent={<Mute style={{ textAlign: 'center', marginTop: 40 }}>Nothing here yet.</Mute>}
        renderItem={({ item: h }) => (
          <View style={s.card}>
            <View style={s.head}><Text style={s.num}>{h.mobile}</Text><Pill status={h.status} /></View>
            <Text style={s.msg} numberOfLines={2}>{h.preview}</Text>
            <Mute>SIM {h.sim} · {new Date(h.createdAt).toLocaleString()}</Mute>
            {!!h.error && <Text style={s.err}>{h.error}</Text>}
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  tabOn: { backgroundColor: C.brand, borderColor: C.brand },
  tabT: { color: C.mute, fontWeight: '700', fontSize: 13 },
  card: { backgroundColor: C.card, borderRadius: R.md, padding: 14, gap: 6, borderWidth: 1, borderColor: C.line },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  num: { color: C.text, fontSize: 16, fontWeight: '800' },
  msg: { color: C.text, opacity: 0.85, fontSize: 14 },
  err: { color: C.bad, fontSize: 13 },
});
