import { getRooms } from "@/api/room";
import { useUserStore } from "@/hooks/useUserStore";
import type { Message } from "@/types/message";
import type { Room } from "@/types/room";
import { create } from "zustand";

type RoomStore = {
  rooms: Room[];
  selectedRoomId: string | null;
  setRooms: (value: Room[] | ((state: Room[]) => Room[])) => void;
  setSelectedRoomId: (roomId: string | null) => void;
  loading: boolean;
  error: string | null;

  fetchRooms: (page?: number, pageSize?: number) => Promise<void>;
  addRoom: (room: Room) => void;
  addMessage: (message: Message) => void;
  setRoomMessages: (roomId: string, messages: Message[]) => void;
  updateRoomMessages: (roomId: string, update: (messages: Message[]) => Message[]) => void;
};

const sortByDate = (messages: Message[]) =>
  [...messages].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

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
  setSelectedRoomId: (roomId) =>
    set((state) => ({
      selectedRoomId: roomId,
      rooms: state.rooms.map((r) => (r.id === roomId ? { ...r, unreadCount: 0 } : r)),
    })),
  loading: false,
  error: null,

  fetchRooms: async (page = 0, pageSize = 20) => {
    set({ loading: true, error: null });

    try {
      const data = await getRooms(page, pageSize);

      set({
        rooms: data.content.map((room) => ({ ...room, messages: [], unreadCount: 0 })),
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
    const currentUserId = useUserStore.getState().user?.id;

    set((state) => ({
      rooms: state.rooms.map((r) => {
        if (r.id !== message.roomId || r.messages.some((m) => m.id === message.id)) return r;

        const isUnread = r.id !== state.selectedRoomId && message.sender.id !== currentUserId;

        return {
          ...r,
          messages: sortByDate([...r.messages, message]),
          unreadCount: isUnread ? r.unreadCount + 1 : r.unreadCount,
        };
      }),
    }));
  },

  setRoomMessages: (roomId, messages) =>
    set((state) => ({
      rooms: state.rooms.map((r) => (r.id === roomId ? { ...r, messages: sortByDate(messages) } : r)),
    })),

  updateRoomMessages: (roomId, update) =>
    set((state) => ({
      rooms: state.rooms.map((r) => (r.id === roomId ? { ...r, messages: update(r.messages) } : r)),
    })),
}));
