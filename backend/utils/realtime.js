let realtimeServer;

export const setRealtimeServer = (server) => {
  realtimeServer = server;
};

export const emitRealtimeUpdate = (resource) => {
  realtimeServer?.emit('app:data-updated', { resource });
};
