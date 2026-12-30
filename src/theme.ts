export const C = {
  bg: '#0A0F1F',
  card: '#121A33',
  card2: '#18224A',
  line: '#223059',
  text: '#F3F6FF',
  mute: '#8A97BD',
  brand: '#5B7CFF',
  brand2: '#22D3EE',
  ok: '#34D399',
  warn: '#FBBF24',
  bad: '#F87171',
};
export const R = { sm: 10, md: 16, lg: 22 };
export const statusColor = (s: string) =>
  s === 'delivered' ? C.ok : s === 'sent' ? C.brand2 : s === 'failed' ? C.bad : C.warn;
export const statusLabel = (s: string) =>
  ({ queued: 'Queued', sending: 'Sending', sent: 'Sent', delivered: 'Delivered', failed: 'Failed' } as Record<string, string>)[s] ?? s;
