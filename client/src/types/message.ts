import type { User } from "./user";

export type Message = {
  id: string;
  content: string;
  createdAt: string;
  sender: User;
  status?: "sending" | "sent" | "failed";
  read: boolean;
  received: boolean;
  roomId: string;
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
