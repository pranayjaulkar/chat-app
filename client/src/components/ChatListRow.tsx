import type { Room } from "@/types/room";
import { Pencil, Trash2, User } from "lucide-react";

type Props = {
  chat: Room;
  currentUserId?: string;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function ChatListRow({ chat, currentUserId, isSelected, onSelect, onEdit, onDelete }: Props) {
  const otherParticipant = chat.participants.find((participant) => participant.id !== currentUserId);
  const title = chat.name || otherParticipant?.fullName || "Untitled chat";
  const subtitle = chat.type === "GROUP" ? `${chat.participants.length} participants` : otherParticipant?.email || "";

  return (
    <div
      className={`flex items-center py-1.5 px-4 border-b border-b-zinc-800 cursor-pointer ${
        isSelected ? "bg-zinc-700" : "hover:bg-zinc-700"
      }`}
      onClick={onSelect}
    >
      <div className="pr-4 flex items-center h-full">
        <div className="size-10 bg-zinc-600 overflow-hidden rounded-full flex items-center justify-center">
          <User className="text-white size-8" />
        </div>
      </div>
      <div className="flex flex-col flex-1 min-w-0">
        <h3 className="text-white text-sm font-semibold truncate">{title}</h3>
        <h5 className="text-gray-400 text-[13px] truncate">{subtitle}</h5>
      </div>
      <div className="flex items-center gap-1 ml-2">
        <button
          type="button"
          className="text-gray-300 hover:text-white hover:bg-zinc-600 rounded p-1"
          onClick={(event) => {
            event.stopPropagation();
            onEdit();
          }}
        >
          <Pencil className="size-4" />
        </button>
        <button
          type="button"
          className="text-red-300 hover:text-red-200 hover:bg-zinc-600 rounded p-1"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </div>
  );
}
