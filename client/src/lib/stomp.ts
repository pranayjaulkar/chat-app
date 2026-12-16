import { WS_PATH } from "@/utils/constants";
import { Client } from "@stomp/stompjs";

const listeners = new WeakMap<Client, Set<() => void>>();

export const initStompClient = () => {
  const client = new Client({
    brokerURL: WS_PATH,
    reconnectDelay: 5000,
    debug: () => {},
  });

  const set = new Set<() => void>();
  listeners.set(client, set);
  client.onConnect = () => set.forEach((fn) => fn());

  client.activate();
  return client;
};

export const whenConnected = (client: Client, fn: () => void) => {
  const set = listeners.get(client);
  set?.add(fn);
  if (client.connected) fn();
  return () => {
    set?.delete(fn);
  };
};
