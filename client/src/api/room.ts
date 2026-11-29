import type { CreateRoomData, PaginatedRooms, Room, UpdateRoomData } from "@/types/room";
import { api } from "./axiosInstance";

export const getRooms = async (page: number = 0, pageSize: number = 20): Promise<PaginatedRooms> => {
  try {
    const res = await api.get("/rooms", {
      params: { page, pageSize },
    });

    return res.data;
  } catch (error) {
    throw error;
  }
};

export const createRoom = async (data: CreateRoomData): Promise<Room> => {
  try {
    const res = await api.post("/rooms", data);
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const updateRoom = async (roomId: string, data: UpdateRoomData): Promise<Room> => {
  try {
    const res = await api.patch(`/rooms/${roomId}`, data);
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const deleteRoom = async (roomId: string): Promise<void> => {
  await api.delete(`/rooms/${roomId}`);
};
