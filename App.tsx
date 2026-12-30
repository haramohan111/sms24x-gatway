import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import Connect from './src/screens/Connect';
import Dashboard from './src/screens/Dashboard';
import History from './src/screens/History';
import Scan from './src/screens/Scan';
import Settings from './src/screens/Settings';
import { connect, init } from './src/engine';
import { ensureSmsPermissions } from './src/sms';
import { useEngine } from './src/useEngine';
import { C } from './src/theme';

type Tab = 'dashboard' | 'history' | 'settings';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Home', icon: '◉' },
  { id: 'history', label: 'History', icon: '☰' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function App() {
  const e = useEngine();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [scanning, setScanning] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { init(); }, []);
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (scanning) { setScanning(false); return true; }
      return false;
    });
    return () => h.remove();
  }, [scanning]);

  async function paired(r: { url: string; token: string }) {
    setScanning(false); setErr('');
    try { await ensureSmsPermissions(); await connect(r.url, r.token); }
    catch (x: any) { setErr(x.message || 'Could not connect'); }
  }

  let body: React.ReactNode;
  if (!e.ready) body = null;
  else if (scanning) body = <Scan onResult={paired} onCancel={() => setScanning(false)} />;
  else if (!e.config.registered) {
    body = (<>
      <Connect onScan={() => setScanning(true)} />
      {!!err && <Text style={s.toast}>{err}</Text>}
    </>);
  } else {
    body = (<>
      <View style={{ flex: 1 }}>
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'history' && <History />}
        {tab === 'settings' && <Settings />}
      </View>
      <View style={s.bar}>
        {TABS.map((t) => (
          <Pressable key={t.id} style={s.tab} onPress={() => setTab(t.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }}>
            <Text style={[s.icon, tab === t.id && { color: C.brand2 }]}>{t.icon}</Text>
            <Text style={[s.lbl, tab === t.id && { color: C.brand2 }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </>);
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      {body}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 10 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 2 },
  icon: { color: C.mute, fontSize: 20 },
  lbl: { color: C.mute, fontSize: 12, fontWeight: '700' },
  toast: { position: 'absolute', bottom: 30, left: 20, right: 20, backgroundColor: '#F87171', color: '#1a0000', padding: 12, borderRadius: 12, textAlign: 'center', fontWeight: '700' },
});
