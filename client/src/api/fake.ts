import { useRoomStore } from "@/hooks/useRoomsStore";
import { useUserStore } from "@/hooks/useUserStore";
import { normalizeMessage, normalizeRoom, resolveDisplayName } from "@/lib/normalize";
import type { Message } from "@/types/message";
import type { RoomParticipant, RoomResponse } from "@/types/room";
import type { User } from "@/types/user";
import { api } from "./axiosInstance";

export const wait = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

export const myId = () => useUserStore.getState().user?.id ?? "";

export const storeRoom = (roomId: string): RoomResponse => {
  const room = useRoomStore.getState().rooms.find((r) => r.id === roomId);
  if (!room) throw new Error("Room not found (fake)");
  const rest: Partial<typeof room> = { ...room };
  delete rest.messages;
  delete rest.hasMore;
  return { ...(rest as RoomResponse), participants: [...room.participants] };
};

export const finishRoom = (room: RoomResponse): RoomResponse => {
  const next = { ...room };
  next.displayName = resolveDisplayName(next, myId());
  next.updatedAt = new Date().toISOString();
  return normalizeRoom(next);
};

export const fakeUser = (id: string, name?: string): User => ({
  id,
  username: `user_${id.slice(0, 6)}`,
  firstName: name ?? "User",
  lastName: id.slice(0, 4),
  fullName: name ?? `User ${id.slice(0, 6)}`,
  about: null,
  avatarUrl: null,
  online: false,
  lastSeenAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export const fakeParticipant = (id: string, role: "ADMIN" | "MEMBER"): RoomParticipant => ({
  ...fakeUser(id),
  role,
});

const legacyCache = new Map<string, Message[]>();

export const fakeRoomIds = new Set<string>();

export const legacyAllMessages = async (roomId: string, refresh: boolean): Promise<Message[]> => {
  if (fakeRoomIds.has(roomId)) return [];
  if (!refresh && legacyCache.has(roomId)) return legacyCache.get(roomId)!;
  const res = await api.get(`/rooms/${roomId}/messages`, { params: { page: 0, pageSize: 1000 } });
  const list: Message[] = res.data.content.map(normalizeMessage);
  legacyCache.set(roomId, list);
  return list;
};

export const legacyAddMessage = (message: Message) => {
  const list = legacyCache.get(message.roomId);
  if (list && !list.some((m) => m.id === message.id)) list.push(message);
};

export const legacyPatchMessage = (message: Message) => {
  const list = legacyCache.get(message.roomId);
  if (!list) return;
  const index = list.findIndex((m) => m.id === message.id);
  if (index >= 0) list[index] = message;
};
