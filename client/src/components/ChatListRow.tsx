import type { Room } from "@/types/room";
import { EllipsisVertical, Pencil, Trash2, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = {
  chat: Room;
  currentUserId?: string;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function ChatListRow({ chat, currentUserId, isSelected, onSelect, onEdit, onDelete }: Props) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const otherParticipant = chat.participants.find((participant) => participant.id !== currentUserId);
  const title = chat.type === "GROUP" ? chat.name || "Untitled group" : chat.name || otherParticipant?.fullName || "Untitled chat";
  const subtitle = chat.type === "GROUP" ? `${chat.participants.length} participants` : otherParticipant?.email || "";

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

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

      <div className="relative ml-2" ref={menuRef}>
        <button
          type="button"
          className="text-gray-300 hover:text-white hover:bg-zinc-600 rounded p-1"
          onClick={(event) => {
            event.stopPropagation();
            setIsMenuOpen((prev) => !prev);
          }}
        >
          <EllipsisVertical className="size-4" />
        </button>

        {isMenuOpen && (
          <div className="absolute right-0 top-8 z-20 w-32 bg-zinc-900 border border-zinc-700 rounded-md py-1 shadow-lg">
            <button
              type="button"
              className="w-full px-3 py-2 text-sm text-left text-zinc-200 hover:bg-zinc-700 flex items-center gap-2"
              onClick={(event) => {
                event.stopPropagation();
                setIsMenuOpen(false);
                onEdit();
              }}
            >
              <Pencil className="size-4" /> Edit
            </button>
            <button
              type="button"
              className="w-full px-3 py-2 text-sm text-left text-red-300 hover:bg-zinc-700 flex items-center gap-2"
              onClick={(event) => {
                event.stopPropagation();
                setIsMenuOpen(false);
                onDelete();
              }}
            >
              <Trash2 className="size-4" /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
