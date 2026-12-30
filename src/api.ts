import axios, { AxiosInstance } from 'axios';

export interface PendingMessage { id: string; mobile: string; message: string; simSlot: number }

export function normalizeUrl(u: string) {
  return u.trim().replace(/\/+$/, '').replace(/\/api$/, '');
}

export function createApi(baseURL: string, token: string) {
  const http: AxiosInstance = axios.create({
    baseURL,
    timeout: 15000,
    maxRedirects: 0,
    headers: { Authorization: `Bearer ${token}` },
  });
  const ok = (d: any) => {
    if (d?.success !== true) throw new Error(d?.error || 'Unexpected server response');
    return d;
  };
  return {
    register: async (deviceId: string) => ok((await http.post('/api/sms/device/register', { deviceId })).data),
    heartbeat: async (p: { deviceId: string; smsPermission: boolean; simCount: number }) =>
      ok((await http.post('/api/sms/device/heartbeat', p)).data),
    status: async (p: { messageId: string; status: string; error?: string }) =>
      ok((await http.post('/api/sms/device/status', p)).data),
    disconnect: async (deviceId: string) => ok((await http.post('/api/sms/device/disconnect', { deviceId })).data),
    pending: async (): Promise<PendingMessage[]> => {
      const d = ok((await http.get('/api/sms/device/pending')).data);
      if (!Array.isArray(d.messages)) throw new Error('Unexpected server response');
      return d.messages;
    },
  };
}

export function explain(e: any): string {
  if (e?.response?.status === 401) return 'Wrong device token';
  if (e?.response?.status) return `Server error ${e.response.status}`;
  if (e?.code === 'ECONNABORTED') return 'Server did not answer in time';
  if (e?.message === 'Network Error') return 'Cannot reach the server';
  return e?.message || 'Something went wrong';
}
