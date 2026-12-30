import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Button, Card, H1, Mute } from '../components/ui';
import { disconnect, updateConfig } from '../engine';
import { useEngine } from '../useEngine';
import { C, R } from '../theme';

function NumberRow({ label, value, min, max, onSave }: { label: string; value: number; min: number; max: number; onSave: (n: number) => void }) {
  const [v, setV] = useState(String(value));
  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}><Text style={s.label}>{label}</Text><Mute>{min} to {max}</Mute></View>
      <TextInput
        style={s.input} value={v} keyboardType="number-pad"
        onChangeText={setV}
        onEndEditing={() => { const n = Math.min(max, Math.max(min, parseInt(v, 10) || min)); setV(String(n)); onSave(n); }}
      />
    </View>
  );
}

export default function Settings() {
  const { config: c } = useEngine();
  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingTop: 48, paddingBottom: 30 }}>
      <H1>Settings</H1>
      <Card style={{ gap: 14 }}>
        <View style={s.row}>
          <View style={{ flex: 1 }}><Text style={s.label}>Sending enabled</Text><Mute>Turn off to pause. Messages stay pending on the server.</Mute></View>
          <Switch value={c.enabled} onValueChange={(enabled) => updateConfig({ enabled })} trackColor={{ true: C.brand, false: C.line }} />
        </View>
        <NumberRow label="Check server every (seconds)" value={c.intervalSec} min={5} max={120} onSave={(intervalSec) => updateConfig({ intervalSec })} />
        <NumberRow label="Limit per hour" value={c.hourlyLimit} min={1} max={200} onSave={(hourlyLimit) => updateConfig({ hourlyLimit })} />
        <NumberRow label="Limit per day" value={c.dailyLimit} min={1} max={1000} onSave={(dailyLimit) => updateConfig({ dailyLimit })} />
        <Mute>Your carrier may block a SIM that sends too many messages. Keep limits low.</Mute>
      </Card>
      <Card style={{ gap: 8 }}>
        <Text style={s.label}>Device</Text>
        <Mute>Server: {c.backendUrl}</Mute>
        <Mute>ID: {c.deviceId}</Mute>
      </Card>
      <Button title="Disconnect this phone" kind="danger" onPress={() =>
        Alert.alert('Disconnect?', 'History on this phone is cleared and you must pair again.', [
          { text: 'Cancel', style: 'cancel' }, { text: 'Disconnect', style: 'destructive', onPress: () => disconnect() },
        ])} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { color: C.text, fontSize: 15, fontWeight: '700' },
  input: { width: 76, height: 44, borderRadius: R.sm, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, color: C.text, textAlign: 'center', fontSize: 16 },
});
