import ChatListRow from "@/components/ChatListRow";
import ChatView from "@/components/ChatView";
import NewChatModal from "@/components/NewChatModal";
import { Plus, Search, MessageSquare, Loader2, RefreshCw, Copy, Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { useUserStore } from "@/hooks/useUserStore";

export default function Home() {
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const user = useUserStore((state) => state.user);
  const rooms = useRoomStore((state) => state.rooms);
  const setRooms = useRoomStore((state) => state.setRooms);
  const selectedRoomId = useRoomStore((state) => state.selectedRoomId);
  const setSelectedRoomId = useRoomStore((state) => state.setSelectedRoomId);
  const loading = useRoomStore((state) => state.loading);
  const error = useRoomStore((state) => state.error);
  const fetchRooms = useRoomStore((state) => state.fetchRooms);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const filteredRooms = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rooms.filter((room) => {
      const otherParticipant = room.participants.find((participant) => participant.id !== user?.id);

      const displayName =
        room.type === "GROUP"
          ? (room.name ?? "Unnamed group")
          : (otherParticipant?.fullName ?? room.name ?? "Unknown user");

      return displayName.toLowerCase().includes(normalizedSearch);
    });
  }, [rooms, search, user?.id]);

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;

  const handleRetry = () => {
    fetchRooms();
  };

  const handleCopyUserId = async () => {
    if (!user?.id) return;

    await navigator.clipboard.writeText(user.id);
    setCopied(true);

    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="w-screen h-screen flex bg-zinc-900 overflow-hidden">
      <aside
        className={`${
          selectedRoomId ? "hidden md:flex" : "flex"
        } w-full md:w-[350px] lg:w-[380px] shrink-0 bg-zinc-800 flex-col border-r border-zinc-700`}
      >
        <div className="h-16 shrink-0 flex items-center justify-between px-4 border-b border-zinc-700">
          <h1 className="text-white text-lg font-semibold">Chat App</h1>

          <button
            onClick={() => setIsNewChatModalOpen(true)}
            title="New chat"
            className="size-9 flex items-center justify-center rounded-full text-white hover:bg-zinc-700 transition cursor-pointer"
          >
            <Plus className="size-5" />
          </button>
        </div>
        <div className="px-4 py-3 border-b border-zinc-700">
          <p className="text-xs text-zinc-400 mb-1">Your User ID</p>

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-zinc-200 truncate font-mono">{user?.id ?? "Not available"}</span>

            <button
              onClick={handleCopyUserId}
              disabled={!user?.id}
              title="Copy User ID"
              className="shrink-0 p-2 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-700 transition disabled:opacity-40"
            >
              {copied ? <Check className="size-4 text-green-400" /> : <Copy className="size-4" />}
            </button>
          </div>
        </div>

        <div className="p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="pl-9 bg-zinc-700 border-zinc-600 text-white placeholder:text-zinc-400"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="h-40 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <Loader2 className="size-6 animate-spin" />
              <p className="text-sm">Loading conversations...</p>
            </div>
          ) : error ? (
            <div className="h-48 flex flex-col items-center justify-center gap-3 text-center px-5">
              <p className="text-sm text-red-400">{error || "Unable to load conversations."}</p>

              <button
                onClick={handleRetry}
                className="flex items-center gap-2 text-sm text-white hover:text-zinc-300 transition"
              >
                <RefreshCw className="size-4" />
                Try again
              </button>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center px-5 gap-2">
              <MessageSquare className="size-8 text-zinc-500" />

              <p className="text-sm text-white">{search ? "No matching conversations" : "No conversations yet"}</p>

              <p className="text-xs text-zinc-400">
                {search ? "Try searching with another name." : "Start a new conversation to get going."}
              </p>
            </div>
          ) : (
            filteredRooms.map((room) => (
              <ChatListRow
                key={room.id}
                chat={room}
                currentUserId={user?.id ?? ""}
                isActive={selectedRoomId === room.id}
                onClick={() => setSelectedRoomId(room.id)}
              />
            ))
          )}
        </div>
      </aside>

      <main className={`${selectedRoomId ? "flex" : "hidden md:flex"} flex-1 min-w-0`}>
        <ChatView
          room={selectedRoom}
          currentUserId={user?.id ?? ""}
          onBack={() => setSelectedRoomId(null)}
          onDeleted={(roomId) => {
            setRooms(rooms.filter((room) => room.id !== roomId));
            setSelectedRoomId(null);
          }}
        />
      </main>

      {isNewChatModalOpen && (
        <NewChatModal
          onClose={() => setIsNewChatModalOpen(false)}
          onCreated={(room) => {
            setSelectedRoomId(room.id);
            setIsNewChatModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
