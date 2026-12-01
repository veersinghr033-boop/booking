import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';

let realtimeSocket: Socket | null = null;
let realtimeToken: string | null = null;

export const connectRealtime = (token: string) => {
  const realtimeUrl =
    import.meta.env.VITE_REALTIME_URL ||
    (import.meta.env.DEV ? window.location.origin : undefined);

  if (!realtimeUrl) return null;

  if (realtimeSocket && realtimeToken === token) {
    return realtimeSocket;
  }

  realtimeSocket?.disconnect();
  realtimeSocket = io(realtimeUrl, {
    path: '/socket.io',
    auth: { token },
    withCredentials: true,
  });
  realtimeToken = token;

  return realtimeSocket;
};

export const disconnectRealtime = (socket?: Socket) => {
  if (socket && socket !== realtimeSocket) return;
  realtimeSocket?.disconnect();
  realtimeSocket = null;
  realtimeToken = null;
};

export const isRealtimeConnected = () => Boolean(realtimeSocket?.connected);
