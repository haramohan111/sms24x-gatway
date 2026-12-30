// The sync engine. Pulls pending messages, sends them through the SIM, and reports
// ONLY what Android really tells us. Nothing is marked sent/delivered by guesswork.
import { DeviceEventEmitter } from 'react-native';
import { createApi, explain, normalizeUrl, PendingMessage } from './api';
import { Sms, hasSmsPermission } from './sms';
import { clearAll, loadConfig, loadHistory, loadSentTimes, saveConfig, saveHistory, saveSentTimes } from './storage';
import { Config, DEFAULTS, HistoryItem, Status } from './types';

export interface EngineState {
  ready: boolean;
  config: Config;
  online: boolean;      // last server call worked
  lastError: string;
  lastSync: number;
  history: HistoryItem[];
  sentHour: number;
  sentDay: number;
  limitReached: boolean;
  simCount: number;
  smsPermission: boolean;
}

let state: EngineState = {
  ready: false, config: DEFAULTS, online: false, lastError: '', lastSync: 0, history: [],
  sentHour: 0, sentDay: 0, limitReached: false, simCount: 0, smsPermission: false,
};
const subs = new Set<() => void>();
let sentTimes: number[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let busy = false;

const set = (p: Partial<EngineState>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const getState = () => state;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

const api = () => createApi(state.config.backendUrl, state.config.token);

function recount() {
  const now = Date.now();
  sentTimes = sentTimes.filter((t) => now - t < 86_400_000);
  const hour = sentTimes.filter((t) => now - t < 3_600_000).length;
  const c = state.config;
  set({ sentHour: hour, sentDay: sentTimes.length, limitReached: hour >= c.hourlyLimit || sentTimes.length >= c.dailyLimit });
}

function patch(id: string, p: Partial<HistoryItem>) {
  const history = state.history.map((h) => (h.id === id ? { ...h, ...p } : h));
  set({ history });
  saveHistory(history);
}

async function report(item: HistoryItem) {
  if (item.status === 'queued' || item.status === 'sending' || item.reported === item.status) return;
  try {
    await api().status({ messageId: item.id, status: item.status, error: item.error });
    patch(item.id, { reported: item.status });
  } catch { /* retried on the next tick */ }
}

async function sendOne(m: PendingMessage) {
  if (state.history.some((h) => h.id === m.id)) return; // never send the same id twice
  const item: HistoryItem = {
    id: m.id, mobile: m.mobile, preview: m.message.slice(0, 80), createdAt: Date.now(), sim: m.simSlot, status: 'sending',
  };
  const history = [item, ...state.history];
  set({ history }); saveHistory(history);
  try {
    await Sms.send(m.id, m.mobile, m.message, m.simSlot);
  } catch (e: any) {
    patch(m.id, { status: 'failed', error: e?.message || 'Send failed' });
    report({ ...item, status: 'failed', error: e?.message || 'Send failed' });
  }
}

async function tick() {
  if (busy) return;
  busy = true;
  try {
    const c = state.config;
    if (!c.registered || !c.enabled) return;
    const perm = await hasSmsPermission();
    const sims = await Sms.simCount();
    set({ smsPermission: perm, simCount: sims });
    try {
      await api().heartbeat({ deviceId: c.deviceId, smsPermission: perm, simCount: sims });
    } catch (e: any) {
      if (e?.response?.status === 404) await api().register(c.deviceId); // server forgot us
      else throw e;
    }
    // Retry any status the server has not confirmed yet.
    for (const h of state.history.filter((x) => x.reported !== x.status).slice(0, 10)) await report(h);
    recount();
    if (!perm) { set({ online: true, lastError: 'SMS permission is off', lastSync: Date.now() }); return; }
    if (state.limitReached) { set({ online: true, lastError: '', lastSync: Date.now() }); return; } // messages stay pending
    const list = await api().pending();
    let room = Math.min(c.hourlyLimit - state.sentHour, c.dailyLimit - state.sentDay);
    for (const m of list) {
      if (room <= 0) break; // the rest stay pending on the server
      await sendOne(m);
      room--;
    }
    set({ online: true, lastError: '', lastSync: Date.now() });
  } catch (e: any) {
    set({ online: false, lastError: explain(e) });
  } finally {
    busy = false;
    schedule();
  }
}

function schedule() {
  if (timer) clearTimeout(timer);
  const c = state.config;
  if (!c.registered || !c.enabled) return;
  timer = setTimeout(tick, Math.max(5, c.intervalSec) * 1000);
}

let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  DeviceEventEmitter.addListener('sms24xSent', (e: { id: string; ok: boolean; error?: string }) => {
    const status: Status = e.ok ? 'sent' : 'failed';
    if (e.ok) { sentTimes.push(Date.now()); saveSentTimes(sentTimes); recount(); }
    patch(e.id, { status, error: e.error });
    const it = state.history.find((h) => h.id === e.id);
    if (it) report(it);
  });
  DeviceEventEmitter.addListener('sms24xDelivered', (e: { id: string; ok: boolean; error?: string }) => {
    patch(e.id, { status: e.ok ? 'delivered' : 'failed', error: e.error });
    const it = state.history.find((h) => h.id === e.id);
    if (it) report(it);
  });
}

export async function init() {
  wire();
  const [config, history, st] = await Promise.all([loadConfig(), loadHistory(), loadSentTimes()]);
  sentTimes = st;
  // Anything that was "sending" when the app died has an unknown result: say so, do not guess.
  const fixed = history.map((h) => (h.status === 'sending' ? { ...h, status: 'failed' as Status, error: 'App closed before the phone reported a result' } : h));
  set({ ready: true, config, history: fixed });
  recount();
  Sms?.keepAwake?.(config.registered && config.enabled);
  if (config.registered) tick();
}

function newDeviceId() {
  const h = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0');
  return `a${h()}${h()}${h()}${h()}`;
}

export async function connect(url: string, token: string): Promise<void> {
  const backendUrl = normalizeUrl(url);
  if (!/^https?:\/\//.test(backendUrl)) throw new Error('Server URL must start with http:// or https://');
  if (!token.trim()) throw new Error('Device token is required');
  const deviceId = state.config.deviceId || newDeviceId();
  try {
    await createApi(backendUrl, token.trim()).register(deviceId);
  } catch (e) {
    throw new Error(explain(e));
  }
  const config = { ...state.config, backendUrl, token: token.trim(), deviceId, registered: true, enabled: true };
  set({ config, online: true, lastError: '' });
  await saveConfig(config);
  Sms?.keepAwake?.(true);
  tick();
}

export async function disconnect() {
  try { await api().disconnect(state.config.deviceId); } catch { /* still disconnect locally */ }
  if (timer) clearTimeout(timer);
  Sms?.keepAwake?.(false);
  const config = { ...DEFAULTS, deviceId: state.config.deviceId };
  set({ config, online: false, lastError: '', history: [], sentHour: 0, sentDay: 0, limitReached: false });
  sentTimes = [];
  await clearAll();
  await saveConfig(config);
}

export async function updateConfig(p: Partial<Config>) {
  const config = { ...state.config, ...p };
  set({ config });
  await saveConfig(config);
  Sms?.keepAwake?.(config.registered && config.enabled);
  recount();
  if (config.registered && config.enabled) tick(); else if (timer) clearTimeout(timer);
}

export function syncNow() { return tick(); }
