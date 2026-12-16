import type { Message } from "./message";
import type { User } from "./user";

export type RoomType = "DIRECT" | "GROUP";

export type ParticipantRole = "ADMIN" | "MEMBER";

export type RoomParticipant = User & { role: ParticipantRole };

export interface RoomResponse {
  id: string;
  name: string | null;
  type: RoomType;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  participants: RoomParticipant[];
  alias: string | null;
  displayName: string;
  avatarUrl: string | null;
  myRole: ParticipantRole;
  otherParticipantsActive: boolean;
  unreadCount: number;
  lastMessage: Message | null;
}

export type Room = RoomResponse & {
  messages: Message[];
  hasMore: boolean;
};

export function isRoom(obj: any): obj is RoomResponse {
  return (
    obj !== null &&
    typeof obj === "object" &&
    typeof obj.id === "string" &&
    (typeof obj.name === "string" || obj.name === null) &&
    (obj.type === "DIRECT" || obj.type === "GROUP") &&
    typeof obj.createdAt === "string" &&
    typeof obj.updatedAt === "string" &&
    typeof obj.createdBy === "string" &&
    Array.isArray(obj.participants) &&
    obj.participants.every(
      (p: any) =>
        p &&
        typeof p === "object" &&
        typeof p.id === "string" &&
        typeof p.username === "string" &&
        typeof p.firstName === "string" &&
        typeof p.lastName === "string" &&
        typeof p.fullName === "string",
    )
  );
}

export interface CreateRoomData {
  name: string;
  type: RoomType;
  participants: string[];
}

export interface CreateDirectRoomData {
  userId: string;
}

export interface UpdateRoomData {
  name: string;
}

export interface UpdateAliasData {
  alias: string | null;
}

export interface AddParticipantsData {
  userIds: string[];
}

export interface UpdateParticipantRoleData {
  role: ParticipantRole;
}

export interface DeleteRoomResponse {
  roomId: string;
  permanentlyDeleted: boolean;
}

export interface PaginatedRooms {
  content: RoomResponse[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}
