import type { Room } from "@/types/room";
import { User } from "lucide-react";

type Props = {
  room: Room | null;
  currentUserId?: string;
};

export default function ChatView({ room, currentUserId }: Props) {
  const otherParticipant = room?.participants.find((participant) => participant.id !== currentUserId);
  const title = room ? room.name || otherParticipant?.fullName || "Untitled chat" : "Select a chat";
  const subtitle = room
    ? room.type === "GROUP"
      ? `${room.participants.length} participants`
      : otherParticipant?.email || ""
    : "Choose a conversation from the left panel";

  return (
    <div className="flex flex-col flex-grow bg-zinc-800">
      <div className="flex items-center py-2 px-4">
        <div className="flex items-center space-x-4">
          <div className="size-10 bg-zinc-600 text-white rounded-full flex items-center justify-center">
            <User />
          </div>
          <div className="flex flex-col">
            <h3 className="text-white">{title}</h3>
            <p className="text-gray-400 text-sm">{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="w-full h-full flex-1 bg-zinc-900"></div>
    </div>
  );
}
