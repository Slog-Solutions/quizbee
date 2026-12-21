import { io, Socket } from 'socket.io-client';
import { getAuthToken, getPlayerToken } from './api';

let socketInstance: Socket | null = null;

export const getSocket = (): Socket => {
  const token = getAuthToken();
  const playerToken = getPlayerToken();

  if (!socketInstance) {
    socketInstance = io(import.meta.env.VITE_SOCKET_URL || '/', {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth: {
        ...(token ? { token } : {}),
        ...(playerToken ? { playerToken } : {}),
      },
    });
  } else {
    socketInstance.auth = {
      ...(token ? { token } : {}),
      ...(playerToken ? { playerToken } : {}),
    };
  }
  return socketInstance;
};

export const reconnectSocketWithAuth = () => {
  const token = getAuthToken();
  const playerToken = getPlayerToken();

  if (socketInstance) {
    socketInstance.auth = {
      ...(token ? { token } : {}),
      ...(playerToken ? { playerToken } : {}),
    };
    socketInstance.disconnect().connect();
    return socketInstance;
  }
  return getSocket();
};
