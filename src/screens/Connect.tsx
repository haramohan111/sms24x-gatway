import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Logo from '../components/Logo';
import { Button, Card, H1, Mute } from '../components/ui';
import { connect } from '../engine';
import { ensureSmsPermissions } from '../sms';
import { C, R } from '../theme';

export default function Connect({ onScan, prefill }: { onScan: () => void; prefill?: { url: string; token: string } }) {
  const [url, setUrl] = useState(prefill?.url ?? '');
  const [token, setToken] = useState(prefill?.token ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function go() {
    setErr(''); setBusy(true);
    try {
      await ensureSmsPermissions();
      await connect(url, token);
    } catch (e: any) { setErr(e.message || 'Could not connect'); }
    setBusy(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <View style={s.hero}>
          <Logo size={84} />
          <Text style={s.brand}>sms24x <Text style={{ color: C.brand2 }}>Gateway</Text></Text>
          <Mute style={{ textAlign: 'center' }}>Send SMS from this phone&apos;s SIM, on request from your sms24x account.</Mute>
        </View>
        <Card style={{ gap: 14 }}>
          <H1 style={{ fontSize: 20 }}>Connect this phone</H1>
          <Button title="Scan QR code" onPress={onScan} />
          <Mute>On the website open SIM SMS → Phones and scan the QR code shown there.</Mute>
          <View style={s.or}><View style={s.line} /><Text style={s.orT}>or enter manually</Text><View style={s.line} /></View>
          <TextInput style={s.input} value={url} onChangeText={setUrl} placeholder="Server URL  (https://…)" placeholderTextColor={C.mute} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
          <TextInput style={s.input} value={token} onChangeText={setToken} placeholder="Device token" placeholderTextColor={C.mute} autoCapitalize="none" autoCorrect={false} secureTextEntry />
          {!!err && <Text style={s.err} accessibilityRole="alert">{err}</Text>}
          <Button title={busy ? 'Connecting…' : 'Connect'} kind="ghost" onPress={go} disabled={busy || !url || !token} />
          {busy && <ActivityIndicator color={C.brand2} />}
        </Card>
        <Mute style={{ textAlign: 'center' }}>Use only for messages people agreed to receive. Your SIM plan sets the cost and limits.</Mute>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 22, paddingTop: 56 },
  hero: { alignItems: 'center', gap: 10 },
  brand: { color: C.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  input: { height: 50, borderRadius: R.md, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, color: C.text, fontSize: 15 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: C.line },
  orT: { color: C.mute, fontSize: 12 },
  err: { color: C.bad, fontSize: 14 },
});
