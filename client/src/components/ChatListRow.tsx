import type { Room } from "@/types/room";
import { User, Users, CheckCheck } from "lucide-react";

interface ChatListRowProps {
  chat: Room;
  currentUserId: string;
  isActive?: boolean;
  onClick?: () => void;
}

export default function ChatListRow({ chat, currentUserId, isActive = false, onClick }: ChatListRowProps) {
  const otherParticipant = chat.participants.find((participant) => participant.id !== currentUserId);
  const displayName =
    chat.type === "GROUP" ? (chat.name ?? "Unnamed group") : (otherParticipant?.fullName ?? "Unknown user");

     

  const lastMessage = chat.messages[chat.messages.length - 1]?.content ?? "";
  const timestamp = new Date(chat.updatedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center py-3 px-4 text-left border-b border-zinc-700/50 transition cursor-pointer ${
        isActive ? "bg-zinc-700" : "hover:bg-zinc-700/70"
      }`}
    >
      <div className="pr-3 shrink-0">
        <div className="size-11 bg-zinc-600 rounded-full flex items-center justify-center">
          {chat.type === "GROUP" ? <Users className="text-white size-6" /> : <User className="text-white size-7" />}
        </div>
      </div>

      <div className="flex flex-1 min-w-0 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-white text-sm font-semibold truncate">{displayName}</h3>
          <span className="text-[11px] text-zinc-400 shrink-0">{timestamp}</span>
        </div>

        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1 min-w-0">
            <CheckCheck className="size-3.5 text-zinc-400 shrink-0" />
            <p className={`text-xs truncate ${chat.unreadCount > 0 ? "text-white" : "text-zinc-400"}`}>{lastMessage}</p>
          </div>

          {chat.unreadCount > 0 && (
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-blue-600 text-white text-[11px] font-medium flex items-center justify-center shrink-0">
              {chat.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
