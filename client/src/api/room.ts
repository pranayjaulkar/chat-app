import { normalizeRoom } from "@/lib/normalize";
import type {
  CreateRoomData,
  DeleteRoomResponse,
  PaginatedRooms,
  ParticipantRole,
  RoomResponse,
  UpdateRoomData,
} from "@/types/room";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { useUserStore } from "@/hooks/useUserStore";
import type { User } from "@/types/user";
import { api } from "./axiosInstance";
import { fakeParticipant, fakeRoomIds, finishRoom, myId, storeRoom, wait } from "./fake";
import { flags } from "./featureFlags";

export const getRooms = async (page: number = 0, pageSize: number = 20): Promise<PaginatedRooms> => {
  const res = await api.get("/rooms", { params: { page, pageSize } });
  return { ...res.data, content: res.data.content.map(normalizeRoom) };
};

export const searchRooms = async (q: string): Promise<RoomResponse[]> => {
  if (!flags.searchRooms) {
    const term = q.trim().toLowerCase();
    const rooms = useRoomStore.getState().rooms;
    return rooms.filter((room) => {
      const names = [room.displayName, room.name ?? "", room.alias ?? "", ...room.participants.map((p) => p.fullName + " " + p.username)];
      return names.some((n) => n.toLowerCase().includes(term));
    });
  }
  const res = await api.get("/rooms", { params: { page: 0, pageSize: 50, q } });
  return res.data.content.map(normalizeRoom);
};

export const createRoom = async (data: CreateRoomData): Promise<RoomResponse> => {
  const res = await api.post("/rooms", data);
  return normalizeRoom(res.data);
};

export const createDirectRoom = async (userId: string): Promise<RoomResponse> => {
  if (!flags.directChat) {
    return createRoom({ name: [myId(), userId].join("-"), type: "DIRECT", participants: [myId(), userId] });
  }
  const res = await api.post("/rooms/direct", { userId });
  return normalizeRoom(res.data);
};

export const createGroup = async (name: string, userIds: string[]): Promise<RoomResponse> => {
  if (!flags.groupChats) {
    await wait();
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    fakeRoomIds.add(id);
    return finishRoom({
      id,
      name,
      type: "GROUP",
      createdAt: now,
      createdBy: myId(),
      updatedAt: now,
      participants: [
        { ...(useUserStore.getState().user as User), role: "ADMIN" as const },
        ...userIds.map((id) => fakeParticipant(id, "MEMBER")),
      ],
      alias: null,
      displayName: name,
      avatarUrl: null,
      myRole: "ADMIN",
      otherParticipantsActive: true,
      unreadCount: 0,
      lastMessage: null,
    });
  }
  const res = await api.post("/rooms", { name, type: "GROUP", participants: userIds });
  return normalizeRoom(res.data);
};

export const updateRoom = async (roomId: string, data: UpdateRoomData): Promise<RoomResponse> => {
  if (!flags.groupChats) {
    await wait();
    return finishRoom({ ...storeRoom(roomId), name: data.name });
  }
  const res = await api.patch(`/rooms/${roomId}`, data);
  return normalizeRoom(res.data);
};

export const setAlias = async (roomId: string, alias: string | null): Promise<RoomResponse> => {
  if (!flags.alias) {
    await wait();
    const cleaned = alias?.trim() ? alias.trim() : null;
    return finishRoom({ ...storeRoom(roomId), alias: cleaned });
  }
  const res = await api.put(`/rooms/${roomId}/alias`, { alias });
  return normalizeRoom(res.data);
};

export const addParticipants = async (roomId: string, userIds: string[]): Promise<RoomResponse> => {
  if (!flags.groupChats) {
    await wait();
    const room = storeRoom(roomId);
    const fresh = userIds.filter((id) => !room.participants.some((p) => p.id === id));
    return finishRoom({ ...room, participants: [...room.participants, ...fresh.map((id) => fakeParticipant(id, "MEMBER"))] });
  }
  const res = await api.post(`/rooms/${roomId}/participants`, { userIds });
  return normalizeRoom(res.data);
};

export const removeParticipant = async (roomId: string, userId: string): Promise<RoomResponse> => {
  if (!flags.groupChats) {
    await wait();
    const room = storeRoom(roomId);
    return finishRoom({ ...room, participants: room.participants.filter((p) => p.id !== userId) });
  }
  const res = await api.delete(`/rooms/${roomId}/participants/${userId}`);
  return normalizeRoom(res.data);
};

export const setParticipantRole = async (roomId: string, userId: string, role: ParticipantRole): Promise<RoomResponse> => {
  if (!flags.groupChats) {
    await wait();
    const room = storeRoom(roomId);
    return finishRoom({ ...room, participants: room.participants.map((p) => (p.id === userId ? { ...p, role } : p)) });
  }
  const res = await api.patch(`/rooms/${roomId}/participants/${userId}`, { role });
  return normalizeRoom(res.data);
};

export const leaveRoom = async (roomId: string): Promise<void> => {
  if (!flags.groupChats) {
    await wait();
    return;
  }
  await api.post(`/rooms/${roomId}/leave`);
};

export const deleteRoom = async (roomId: string): Promise<DeleteRoomResponse> => {
  const res = await api.delete(`/rooms/${roomId}`);
  if (!flags.roomDelete) return { roomId, permanentlyDeleted: false };
  return res.data;
};

export const uploadGroupAvatar = async (roomId: string, file: File): Promise<RoomResponse> => {
  if (!flags.avatarUpload) {
    await wait();
    return finishRoom({ ...storeRoom(roomId), avatarUrl: URL.createObjectURL(file) });
  }
  const form = new FormData();
  form.append("file", file);
  const res = await api.post(`/rooms/${roomId}/avatar`, form);
  return normalizeRoom(res.data);
};
