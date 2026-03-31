import type { Room } from "@/types/room";
import { create } from "zustand";

type RoomStore = {
  rooms: Room[];
  selectedRoomId: string | null;
  setRooms: (value: Room[] | ((state: Room[]) => Room[])) => void;
  setSelectedRoomId: (roomId: string | null) => void;
  upsertRoom: (room: Room) => void;
  removeRoom: (roomId: string) => void;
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
  setSelectedRoomId: (roomId) => set({ selectedRoomId: roomId }),
  upsertRoom: (room) =>
    set((state) => {
      const existingIndex = state.rooms.findIndex((r) => r.id === room.id);
      if (existingIndex === -1) {
        return { rooms: [room, ...state.rooms] };
      }

      const nextRooms = [...state.rooms];
      nextRooms[existingIndex] = room;
      return { rooms: nextRooms };
    }),
  removeRoom: (roomId) =>
    set((state) => ({
      rooms: state.rooms.filter((room) => room.id !== roomId),
      selectedRoomId: state.selectedRoomId === roomId ? null : state.selectedRoomId,
    })),
}));
