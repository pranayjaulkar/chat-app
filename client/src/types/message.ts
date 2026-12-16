import type { User } from "./user";

export const MessageStatus = {
  SENDING: "sending",
  SENT: "sent",
  FAILED: "failed",
} as const;

export type MessageStatus = (typeof MessageStatus)[keyof typeof MessageStatus];

export type DeliveryStatus = "SENT" | "DELIVERED" | "READ";

export type Message = {
  id: string;
  content: string;
  createdAt: string;
  sender: User;
  roomId: string;
  deliveryStatus: DeliveryStatus;
  edited: boolean;
  editedAt: string | null;
  deleted: boolean;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  status?: MessageStatus;
};

export type MessagePage = {
  messages: Message[];
  hasMore: boolean;
};

export type MessageSearchHit = {
  message: Message;
  roomId: string;
  roomDisplayName: string;
};

export type MessageSearchPage = {
  hits: MessageSearchHit[];
  hasMore: boolean;
};

export function isMessage(obj: any): obj is Message {
  return (
    obj &&
    typeof obj === "object" &&
    typeof obj.id === "string" &&
    typeof obj.content === "string" &&
    typeof obj.createdAt === "string" &&
    obj.sender &&
    typeof obj.sender === "object" &&
    typeof obj.sender.id === "string"
  );
}

export type DisplayMessage = Message & { status: "sending" | "sent" };
