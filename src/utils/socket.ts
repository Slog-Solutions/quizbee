import { io, Socket } from 'socket.io-client';
import { getAuthToken } from './api';

let socketInstance: Socket | null = null;

export const getSocket = (): Socket => {
  const token = getAuthToken();
  if (!socketInstance) {
    socketInstance = io('/', {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      auth: token ? { token } : {},
    });
  } else if (token) {
    socketInstance.auth = { token };
  }
  return socketInstance;
};

export const reconnectSocketWithAuth = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  return getSocket();
};
