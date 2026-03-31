import type { PageResponse } from "@/types";
import type { CreateRoomPayload, Room, UpdateRoomPayload } from "@/types/room";
import { api } from "./axiosInstance";

export const getRooms = async (page = 0, pageSize = 50) => {
  const res = await api.get<PageResponse<Room>>("/rooms", {
    params: { page, pageSize },
  });
  return res.data;
};

export const createRoom = async (data: CreateRoomPayload) => {
  const res = await api.post<Room>("/rooms", data);
  return res.data;
};

export const updateRoom = async (roomId: string, data: UpdateRoomPayload) => {
  const res = await api.patch<Room>(`/rooms/${roomId}`, data);
  return res.data;
};

export const deleteRoom = async (roomId: string) => {
  await api.delete(`/rooms/${roomId}`);
};
