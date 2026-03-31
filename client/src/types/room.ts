export type RoomType = "DIRECT" | "GROUP";

export interface RoomParticipant {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Room {
  id: string;
  name: string | null;
  type: RoomType;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  participants: RoomParticipant[];
}

export function isRoom(obj: any): obj is Room {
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
        typeof p.fullName === "string" &&
        typeof p.email === "string"
    )
  );
}

export type CreateRoomPayload = {
  name: string;
  type: RoomType;
  participants: string[];
};

export type UpdateRoomPayload = {
  id?: string;
  name: string;
  type: RoomType;
  participants: string[];
};
