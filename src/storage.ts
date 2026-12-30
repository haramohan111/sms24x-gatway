import AsyncStorage from '@react-native-async-storage/async-storage';
import { Config, DEFAULTS, HistoryItem } from './types';

const K = { cfg: 's24:config', hist: 's24:history', sent: 's24:sentTimes' };

async function get<T>(k: string, d: T): Promise<T> {
  try { const v = await AsyncStorage.getItem(k); return v ? { ...(Array.isArray(d) ? [] : (d as any)), ...JSON.parse(v) } : d; } catch { return d; }
}
export const loadConfig = async (): Promise<Config> => {
  try { const v = await AsyncStorage.getItem(K.cfg); return v ? { ...DEFAULTS, ...JSON.parse(v) } : DEFAULTS; } catch { return DEFAULTS; }
};
export const saveConfig = (c: Config) => AsyncStorage.setItem(K.cfg, JSON.stringify(c)).catch(() => {});
export const loadHistory = async (): Promise<HistoryItem[]> => {
  try { const v = await AsyncStorage.getItem(K.hist); return v ? JSON.parse(v) : []; } catch { return []; }
};
export const saveHistory = (h: HistoryItem[]) => AsyncStorage.setItem(K.hist, JSON.stringify(h.slice(0, 500))).catch(() => {});
export const loadSentTimes = async (): Promise<number[]> => {
  try { const v = await AsyncStorage.getItem(K.sent); return v ? JSON.parse(v) : []; } catch { return []; }
};
export const saveSentTimes = (t: number[]) => AsyncStorage.setItem(K.sent, JSON.stringify(t)).catch(() => {});
export const clearAll = () => AsyncStorage.multiRemove(Object.values(K)).catch(() => {});
void get;
