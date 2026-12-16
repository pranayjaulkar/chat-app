import { searchAllMessages } from "@/api/message";
import { searchRooms } from "@/api/room";
import { useRoomStore } from "@/hooks/useRoomsStore";
import type { Message, MessageSearchHit } from "@/types/message";
import type { Room } from "@/types/room";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import ChatListRow from "./ChatListRow";

type Props = {
  query: string;
  currentUserId: string;
  onOpenRoom: (room: Room) => void;
  onOpenMessage: (roomId: string, message: Message) => void;
  onDelete: (room: Room) => void;
};

export default function SearchResults({ query, currentUserId, onOpenRoom, onOpenMessage, onDelete }: Props) {
  const rooms = useRoomStore((state) => state.rooms);
  const [roomIds, setRoomIds] = useState<string[]>([]);
  const [hits, setHits] = useState<MessageSearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const [foundRooms, foundMessages] = await Promise.all([
          searchRooms(q),
          q.length >= 2 ? searchAllMessages(q) : Promise.resolve({ hits: [], hasMore: false }),
        ]);
        setRoomIds(foundRooms.map((r) => r.id));
        setHits(foundMessages.hits);
      } catch (error) {
        console.error("Search failed:", error);
        setRoomIds([]);
        setHits([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const matchedRooms = rooms.filter((r) => roomIds.includes(r.id));

  return (
    <div>
      {loading && (
        <div className="flex justify-center py-3 text-zinc-400">
          <Loader2 className="size-5 animate-spin" />
        </div>
      )}

      {matchedRooms.length > 0 && (
        <>
          <p className="px-4 py-2 text-xs text-zinc-400 uppercase">Chats</p>
          {matchedRooms.map((room) => (
            <ChatListRow
              key={room.id}
              chat={room}
              currentUserId={currentUserId}
              onClick={() => onOpenRoom(room)}
              onDelete={() => onDelete(room)}
            />
          ))}
        </>
      )}

      {hits.length > 0 && (
        <>
          <p className="px-4 py-2 text-xs text-zinc-400 uppercase">Messages</p>
          {hits.map((hit) => (
            <button
              key={hit.message.id}
              onClick={() => onOpenMessage(hit.roomId, hit.message)}
              className="w-full text-left px-4 py-2 border-b border-zinc-700/50 hover:bg-zinc-700/70"
            >
              <div className="flex justify-between gap-2">
                <span className="text-sm text-white font-medium truncate">{hit.roomDisplayName}</span>
                <span className="text-[11px] text-zinc-400 shrink-0">
                  {new Date(hit.message.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-xs text-zinc-400 truncate">
                {hit.message.sender.fullName}: {hit.message.content}
              </p>
            </button>
          ))}
        </>
      )}

      {!loading && matchedRooms.length === 0 && hits.length === 0 && (
        <p className="text-center text-sm text-zinc-400 py-8">No results</p>
      )}
    </div>
  );
}
