import { getRooms } from "@/api/room";
import { useUserStore } from "@/hooks/useUserStore";
import { messageSort } from "@/lib/utils";
import type { DeliveryStatus, Message } from "@/types/message";
import type { Room, RoomResponse } from "@/types/room";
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
  upsertRoom: (room: RoomResponse) => void;
  removeRoom: (roomId: string) => void;
  addMessage: (message: Message, unreadCount?: number) => void;
  replaceMessage: (message: Message) => void;
  setRoomMessages: (roomId: string, messages: Message[], hasMore?: boolean) => void;
  prependMessages: (roomId: string, older: Message[], hasMore: boolean) => void;
  applyStatus: (roomId: string, status: DeliveryStatus, upTo: string) => void;
  updateRoomMessages: (roomId: string, update: (messages: Message[]) => Message[]) => void;
};

const sortByDate = (messages: Message[]) => [...messages].sort(messageSort);

const rank = { SENT: 0, DELIVERED: 1, READ: 2 } as const;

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
        rooms: data.content.map((room) => ({ ...room, messages: [], hasMore: true })),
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
      rooms: state.rooms.some((r) => r.id === room.id) ? state.rooms : [room, ...state.rooms],
    })),

  upsertRoom: (room) =>
    set((state) => {
      const exists = state.rooms.some((r) => r.id === room.id);
      if (!exists) return { rooms: [{ ...room, messages: [], hasMore: true }, ...state.rooms] };
      return {
        rooms: state.rooms.map((r) =>
          r.id === room.id ? { ...room, messages: r.messages, hasMore: r.hasMore, lastMessage: room.lastMessage ?? r.lastMessage } : r,
        ),
      };
    }),

  removeRoom: (roomId) =>
    set((state) => ({
      rooms: state.rooms.filter((r) => r.id !== roomId),
      selectedRoomId: state.selectedRoomId === roomId ? null : state.selectedRoomId,
    })),

  addMessage: (message, unreadCount) => {
    const currentUserId = useUserStore.getState().user?.id;

    set((state) => ({
      rooms: state.rooms.map((r) => {
        if (r.id !== message.roomId || r.messages.some((m) => m.id === message.id)) return r;

        const isOpen = r.id === state.selectedRoomId;
        const isUnread = !isOpen && message.sender.id !== currentUserId;
        const nextUnread = isOpen ? 0 : unreadCount !== undefined ? unreadCount : isUnread ? r.unreadCount + 1 : r.unreadCount;

        return {
          ...r,
          messages: sortByDate([...r.messages, message]),
          lastMessage: message,
          unreadCount: nextUnread,
        };
      }),
    }));
  },

  replaceMessage: (message) =>
    set((state) => ({
      rooms: state.rooms.map((r) =>
        r.id === message.roomId
          ? {
              ...r,
              messages: r.messages.map((m) => (m.id === message.id ? message : m)),
              lastMessage: r.lastMessage?.id === message.id ? message : r.lastMessage,
            }
          : r,
      ),
    })),

  setRoomMessages: (roomId, messages, hasMore) =>
    set((state) => ({
      rooms: state.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              messages: sortByDate(messages),
              hasMore: hasMore ?? r.hasMore,
              lastMessage: messages.length ? sortByDate(messages).at(-1)! : r.lastMessage,
            }
          : r,
      ),
    })),

  prependMessages: (roomId, older, hasMore) =>
    set((state) => ({
      rooms: state.rooms.map((r) => {
        if (r.id !== roomId) return r;
        const known = new Set(r.messages.map((m) => m.id));
        const fresh = older.filter((m) => !known.has(m.id));
        return { ...r, messages: sortByDate([...fresh, ...r.messages]), hasMore };
      }),
    })),

  applyStatus: (roomId, status, upTo) => {
    const currentUserId = useUserStore.getState().user?.id;
    const limit = new Date(upTo).getTime();

    set((state) => ({
      rooms: state.rooms.map((r) => {
        if (r.id !== roomId) return r;
        const patch = (m: Message): Message =>
          m.sender.id === currentUserId &&
          new Date(m.createdAt).getTime() <= limit &&
          rank[status] > rank[m.deliveryStatus]
            ? { ...m, deliveryStatus: status }
            : m;
        return {
          ...r,
          messages: r.messages.map(patch),
          lastMessage: r.lastMessage ? patch(r.lastMessage) : r.lastMessage,
        };
      }),
    }));
  },

  updateRoomMessages: (roomId, update) =>
    set((state) => ({
      rooms: state.rooms.map((r) => (r.id === roomId ? { ...r, messages: update(r.messages) } : r)),
    })),
}));
