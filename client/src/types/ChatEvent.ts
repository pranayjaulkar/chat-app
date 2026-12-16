import type { DeliveryStatus, Message } from "./message";
import type { RoomResponse } from "./room";

export const ChatEventType = {
  MESSAGE_RECEIVED: "message-received",
  MESSAGE_UPDATED: "message-updated",
  MESSAGE_DELETED: "message-deleted",
  MESSAGE_STATUS: "message-status",
  ROOM_UPSERTED: "room-upserted",
  ROOM_REMOVED: "room-removed",
  PRESENCE: "presence",
} as const;

export type ChatEventType = (typeof ChatEventType)[keyof typeof ChatEventType];

export type ChatEvent = {
  event: ChatEventType;
  roomId?: string;
  message?: Message;
  unreadCount?: number;
  isDeleted?: boolean;
  room?: RoomResponse;
  status?: DeliveryStatus;
  upTo?: string;
  userId?: string;
  online?: boolean;
  lastSeenAt?: string | null;
};

export type TypingEvent = {
  roomId: string;
  userId: string;
  fullName: string;
  typing: boolean;
};

export type TypingRequest = {
  roomId: string;
  typing: boolean;
};
