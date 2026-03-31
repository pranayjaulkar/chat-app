import { WS_PATH } from "@/utils/constants";
import { Client } from "@stomp/stompjs";

export const initStompClient = () => {
  const client = new Client({
    brokerURL: WS_PATH,
    reconnectDelay: 5000,
    debug: () => {},
  });

  client.activate();
  return client;
};
