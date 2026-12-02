import { getRooms } from "@/api/room";
import type { Message } from "@/types/message";
import type { Room } from "@/types/room";
import { create } from "zustand";

type RoomStore = {
  rooms: Room[];
  setRooms: (value: Room[] | ((state: Room[]) => Room[])) => void;
  loading: boolean;
  error: string | null;

  fetchRooms: (page?: number, pageSize?: number) => Promise<void>;
  addRoom: (room: Room) => void;
  addMessage: (message: Message) => void;
};

export const useRoomStore = create<RoomStore>((set) => ({
  rooms: [],
  selectedRoomId: null,
  setRooms: (newValue) => {
    if (typeof newValue === "function") {
      set((prev) => ({ ...prev, rooms: newValue(prev.rooms) }));
    } else {
      set({ rooms: newValue });
    }
  },
  loading: false,
  error: null,

  fetchRooms: async (page = 0, pageSize = 20) => {
    set({ loading: true, error: null });

    try {
      const data = await getRooms(page, pageSize);

      set({
        rooms: data.content,
        loading: false,
      });
    } catch (error) {
      console.log("[useRoomStore]", error);
      set({
        loading: false,
        error: "Failed to load conversations.",
      });
    }
  },

  addRoom: (room) =>
    set((state) => ({
      rooms: [room, ...state.rooms],
    })),

  addMessage: (message) => {
    set((state) => ({
      rooms: state.rooms.map((r) => (r.id === message.roomId ? { ...r, messages: [...r.messages, message] } : r)),
    }));
  },
}));
