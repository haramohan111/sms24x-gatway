import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

interface Native {
  send(id: string, mobile: string, message: string, slot: number): Promise<number>;
  simCount(): Promise<number>;
  keepAwake(on: boolean): void;
}
export const Sms: Native = NativeModules.Sms24x;

export async function ensureSmsPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const r = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.SEND_SMS,
    PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
  ]);
  return r['android.permission.SEND_SMS'] === 'granted';
}
export const hasSmsPermission = () => PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.SEND_SMS);
