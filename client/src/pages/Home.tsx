import ChatListRow from "@/components/ChatListRow";
import ChatView, { type JumpTarget } from "@/components/ChatView";
import NewChatModal from "@/components/NewChatModal";
import GroupModal from "@/components/GroupModal";
import DeleteChatModal from "@/components/DeleteChatModal";
import DetailsPanel from "@/components/DetailsPanel";
import ProfileModal from "@/components/ProfileModal";
import SearchBar from "@/components/SearchBar";
import SearchResults from "@/components/SearchResults";
import Avatar from "@/components/Avatar";
import { Plus, Users, MessageSquare, Loader2, RefreshCw, Copy, Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { useUserStore } from "@/hooks/useUserStore";
import type { Room } from "@/types/room";

export default function Home() {
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);
  const [jumpTarget, setJumpTarget] = useState<JumpTarget | null>(null);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const user = useUserStore((state) => state.user);
  const rooms = useRoomStore((state) => state.rooms);
  const selectedRoomId = useRoomStore((state) => state.selectedRoomId);
  const setSelectedRoomId = useRoomStore((state) => state.setSelectedRoomId);
  const loading = useRoomStore((state) => state.loading);
  const error = useRoomStore((state) => state.error);
  const fetchRooms = useRoomStore((state) => state.fetchRooms);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const sortedRooms = useMemo(
    () =>
      [...rooms].sort(
        (a, b) =>
          new Date(b.messages.at(-1)?.createdAt ?? b.lastMessage?.createdAt ?? b.updatedAt).getTime() -
          new Date(a.messages.at(-1)?.createdAt ?? a.lastMessage?.createdAt ?? a.updatedAt).getTime(),
      ),
    [rooms],
  );

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;

  const openRoom = (roomId: string | null) => {
    setDetailsOpen(false);
    setSelectedRoomId(roomId);
  };

  const handleCopyUserId = async () => {
    if (!user?.id) return;

    await navigator.clipboard.writeText(user.id);
    setCopied(true);

    setTimeout(() => setCopied(false), 1500);
  };

  const isSearching = search.trim().length > 0;

  return (
    <div className="w-screen h-screen flex bg-zinc-900 overflow-hidden">
      <aside
        className={`${
          selectedRoomId ? "hidden md:flex" : "flex"
        } w-full md:w-[350px] lg:w-[380px] shrink-0 bg-zinc-800 flex-col border-r border-zinc-700`}
      >
        <div className="h-16 shrink-0 flex items-center justify-between px-4 border-b border-zinc-700">
          <button onClick={() => setIsProfileOpen(true)} className="flex items-center gap-3 cursor-pointer" title="Your profile">
            <Avatar src={user?.avatarUrl} name={user?.fullName} size={36} />
            <h1 className="text-white text-lg font-semibold">Chat App</h1>
          </button>

          <div className="flex items-center">
            <button
              onClick={() => setIsGroupModalOpen(true)}
              title="New group"
              className="size-9 flex items-center justify-center rounded-full text-white hover:bg-zinc-700 transition cursor-pointer"
            >
              <Users className="size-5" />
            </button>
            <button
              onClick={() => setIsNewChatModalOpen(true)}
              title="New chat"
              className="size-9 flex items-center justify-center rounded-full text-white hover:bg-zinc-700 transition cursor-pointer"
            >
              <Plus className="size-5" />
            </button>
          </div>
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

        <SearchBar value={search} onChange={setSearch} />

        <div className="flex-1 overflow-y-auto">
          {isSearching ? (
            <SearchResults
              query={search}
              currentUserId={user?.id ?? ""}
              onOpenRoom={(room) => {
                openRoom(room.id);
                setSearch("");
              }}
              onOpenMessage={(roomId, message) => {
                openRoom(roomId);
                setJumpTarget({ roomId, message });
              }}
              onDelete={setRoomToDelete}
            />
          ) : loading ? (
            <div className="h-40 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <Loader2 className="size-6 animate-spin" />
              <p className="text-sm">Loading conversations...</p>
            </div>
          ) : error ? (
            <div className="h-48 flex flex-col items-center justify-center gap-3 text-center px-5">
              <p className="text-sm text-red-400">{error || "Unable to load conversations."}</p>

              <button
                onClick={() => fetchRooms()}
                className="flex items-center gap-2 text-sm text-white hover:text-zinc-300 transition"
              >
                <RefreshCw className="size-4" />
                Try again
              </button>
            </div>
          ) : sortedRooms.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center px-5 gap-2">
              <MessageSquare className="size-8 text-zinc-500" />
              <p className="text-sm text-white">No conversations yet</p>
              <p className="text-xs text-zinc-400">Start a new conversation to get going.</p>
            </div>
          ) : (
            sortedRooms.map((room) => (
              <ChatListRow
                key={room.id}
                chat={room}
                currentUserId={user?.id ?? ""}
                isActive={selectedRoomId === room.id}
                onClick={() => openRoom(room.id)}
                onDelete={() => setRoomToDelete(room)}
              />
            ))
          )}
        </div>
      </aside>

      <main className={`${selectedRoomId ? "flex" : "hidden md:flex"} flex-1 min-w-0`}>
        <ChatView
          room={selectedRoom}
          currentUserId={user?.id ?? ""}
          jumpTarget={jumpTarget}
          onJumpHandled={() => setJumpTarget(null)}
          onBack={() => openRoom(null)}
          onOpenDetails={() => setDetailsOpen(true)}
          onRequestDelete={setRoomToDelete}
        />
      </main>

      {detailsOpen && selectedRoom && (
        <DetailsPanel
          room={selectedRoom}
          currentUserId={user?.id ?? ""}
          onClose={() => setDetailsOpen(false)}
          onRequestDelete={setRoomToDelete}
        />
      )}

      {isNewChatModalOpen && (
        <NewChatModal
          onClose={() => setIsNewChatModalOpen(false)}
          onCreated={(room) => {
            openRoom(room.id);
            setIsNewChatModalOpen(false);
          }}
        />
      )}

      {isGroupModalOpen && (
        <GroupModal onClose={() => setIsGroupModalOpen(false)} onCreated={(room) => openRoom(room.id)} />
      )}

      {isProfileOpen && <ProfileModal onClose={() => setIsProfileOpen(false)} />}

      {roomToDelete && (
        <DeleteChatModal
          room={roomToDelete}
          onClose={() => {
            setRoomToDelete(null);
            setDetailsOpen(false);
          }}
        />
      )}
    </div>
  );
}
