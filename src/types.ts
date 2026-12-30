export type Status = 'queued' | 'sending' | 'sent' | 'delivered' | 'failed';
export interface Config {
  backendUrl: string;
  token: string;
  deviceId: string;
  registered: boolean;
  enabled: boolean;
  intervalSec: number;
  hourlyLimit: number;
  dailyLimit: number;
}
export interface HistoryItem {
  id: string;
  mobile: string;
  preview: string;
  createdAt: number;
  sim: number;
  status: Status;
  error?: string;
  reported?: Status; // last status the server confirmed
}
export const DEFAULTS: Config = {
  backendUrl: '',
  token: '',
  deviceId: '',
  registered: false,
  enabled: true,
  intervalSec: 10,
  hourlyLimit: 30,
  dailyLimit: 90,
};
