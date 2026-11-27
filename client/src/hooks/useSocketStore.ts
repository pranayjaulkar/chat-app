import { create } from "zustand";
import type { Client } from "@stomp/stompjs";

type SocketStore = {
  client: Client | null;
  setClient: (client: Client | null) => void;
};

export const useSocketStore = create<SocketStore>((set) => ({
  client: null,
  setClient: (client) => set({ client }),
}));
