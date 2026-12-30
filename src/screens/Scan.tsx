import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Camera, useCameraDevice, useCodeScanner } from 'react-native-vision-camera';
import { Button, Mute } from '../components/ui';
import { C } from '../theme';

export default function Scan({ onResult, onCancel }: { onResult: (r: { url: string; token: string }) => void; onCancel: () => void }) {
  const device = useCameraDevice('back');
  const [granted, setGranted] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('Point the camera at the QR code on the website');
  const done = useRef(false);

  useEffect(() => { Camera.requestCameraPermission().then((r) => setGranted(r === 'granted')); }, []);

  const onCodeScanned = useCallback((codes: { value?: string }[]) => {
    if (done.current) return;
    const v = codes[0]?.value;
    if (!v) return;
    try {
      const j = JSON.parse(v);
      if (j?.app !== 'sms24x-gateway' || !j.url || !j.token) throw new Error('x');
      done.current = true;
      onResult({ url: String(j.url), token: String(j.token) });
    } catch { setMsg('That is not an sms24x pairing code'); }
  }, [onResult]);

  const scanner = useCodeScanner({ codeTypes: ['qr'], onCodeScanned });

  if (granted === false) {
    return (
      <View style={s.center}>
        <Text style={s.t}>Camera permission is off</Text>
        <Mute style={{ textAlign: 'center', marginVertical: 12 }}>Allow the camera to scan the QR code, or go back and type the details.</Mute>
        <Button title="Open settings" onPress={() => Linking.openSettings()} />
        <Button title="Back" kind="ghost" onPress={onCancel} style={{ marginTop: 10 }} />
      </View>
    );
  }
  if (!device || granted === null) return <View style={s.center}><Mute>Starting camera…</Mute></View>;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Camera style={StyleSheet.absoluteFill} device={device} isActive codeScanner={scanner} />
      <View style={s.shade} pointerEvents="none"><View style={s.frame} /></View>
      <View style={s.bottom}>
        <Text style={s.msg}>{msg}</Text>
        <Button title="Cancel" kind="ghost" onPress={onCancel} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  t: { color: C.text, fontSize: 20, fontWeight: '800' },
  shade: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  frame: { width: 250, height: 250, borderRadius: 28, borderWidth: 3, borderColor: C.brand2 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 22, gap: 14, backgroundColor: '#0A0F1Fcc' },
  msg: { color: C.text, textAlign: 'center', fontSize: 15 },
});
