import type { Room } from "@/types/room";
import { Trash2 } from "lucide-react";
import Avatar from "./Avatar";
import Ticks from "./Ticks";

interface ChatListRowProps {
  chat: Room;
  currentUserId: string;
  isActive?: boolean;
  onClick?: () => void;
  onDelete?: () => void;
}

export default function ChatListRow({ chat, currentUserId, isActive = false, onClick, onDelete }: ChatListRowProps) {
  const last = chat.messages.at(-1) ?? chat.lastMessage;
  const preview = last
    ? last.deleted
      ? "This message was deleted"
      : last.content || last.attachmentName || ""
    : "";
  const time = last?.createdAt ?? chat.updatedAt;
  const timestamp = new Date(time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter") onClick?.();
      }}
      className={`group w-full flex items-center py-3 px-4 text-left border-b border-zinc-700/50 transition cursor-pointer ${
        isActive ? "bg-zinc-700" : "hover:bg-zinc-700/70"
      }`}
    >
      <div className="pr-3 shrink-0">
        <Avatar src={chat.avatarUrl} name={chat.displayName} group={chat.type === "GROUP"} size={44} />
      </div>

      <div className="flex flex-1 min-w-0 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-white text-sm font-semibold truncate">{chat.displayName}</h3>
          <span className="text-[11px] text-zinc-400 shrink-0">{timestamp}</span>
        </div>

        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1 min-w-0 text-zinc-400">
            {last && last.sender.id === currentUserId && !last.deleted && <Ticks message={last} />}
            <p className={`text-xs truncate ${chat.unreadCount > 0 ? "text-white" : "text-zinc-400"}`}>{preview}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {chat.unreadCount > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-blue-600 text-white text-[11px] font-medium flex items-center justify-center">
                {chat.unreadCount}
              </span>
            )}
            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                title="Delete chat"
                className="text-zinc-400 hover:text-red-400 md:opacity-0 md:group-hover:opacity-100 transition"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
