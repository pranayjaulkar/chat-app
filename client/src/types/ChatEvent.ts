import type { Message } from "./message";

export const ChatEventType = {
  MESSAGE_RECEIVED: "message-received",
} as const;

export type ChatEventType = (typeof ChatEventType)[keyof typeof ChatEventType];

export type ChatEvent = {
  roomId: string;
  message: Message;
  unreadCount: number;
  event: ChatEventType;
};
