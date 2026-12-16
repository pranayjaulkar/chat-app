import { useUserStore } from "@/hooks/useUserStore";
import type { Message } from "@/types/message";
import type { RoomResponse } from "@/types/room";
import type { User } from "@/types/user";

export const resolveDisplayName = (room: Pick<RoomResponse, "type" | "name" | "alias" | "participants">, myId?: string) => {
  if (room.type === "GROUP") return room.name ?? "Unnamed group";
  const other = room.participants.find((p) => p.id !== myId);
  return room.alias ?? other?.fullName ?? "Unknown user";
};

export const normalizeMessage = (raw: Partial<Message> & Pick<Message, "id" | "content" | "createdAt" | "sender" | "roomId">): Message => ({
  deliveryStatus: "SENT",
  edited: false,
  editedAt: null,
  deleted: false,
  attachmentUrl: null,
  attachmentName: null,
  attachmentType: null,
  attachmentSize: null,
  ...raw,
});

export const normalizeRoom = (raw: any): RoomResponse => {
  const myId = useUserStore.getState().user?.id;
  const participants = (raw.participants ?? []).map((p: User & { role?: string }) => ({
    ...p,
    role: p.role ?? "MEMBER",
  }));
  const me = participants.find((p: { id: string }) => p.id === myId);
  const other = participants.find((p: { id: string }) => p.id !== myId);

  const room: RoomResponse = {
    alias: null,
    avatarUrl: null,
    unreadCount: 0,
    lastMessage: null,
    otherParticipantsActive: true,
    myRole: raw.type === "GROUP" ? (me?.role ?? "MEMBER") : "MEMBER",
    ...raw,
    participants,
  };

  if (room.type === "DIRECT" && !raw.avatarUrl) room.avatarUrl = other?.avatarUrl ?? null;
  if (!raw.displayName) room.displayName = resolveDisplayName(room, myId);
  if (room.lastMessage) room.lastMessage = normalizeMessage(room.lastMessage);

  return room;
};
