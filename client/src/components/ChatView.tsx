import type { Room } from "@/types/room";
import { ArrowLeft, MessageSquare, MoreVertical, Search, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getMessages, createMessage, sendAttachment, markRead } from "@/api/message";
import toast from "react-hot-toast";
import { MessageStatus, type Message } from "@/types/message";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { useSocketStore } from "@/hooks/useSocketStore";
import { usePresenceStore } from "@/hooks/usePresenceStore";
import { useUserStore } from "@/hooks/useUserStore";
import { normalizeMessage } from "@/lib/normalize";
import { messageSort } from "@/lib/utils";
import type { User } from "@/types/user";
import Avatar from "./Avatar";
import ChatSearchPanel from "./ChatSearchPanel";
import MessageInput from "./MessageInput";
import MessageList from "./MessageList";

const PAGE_SIZE = 30;

export interface JumpTarget {
  roomId: string;
  message: Message;
}

interface ChatViewProps {
  room: Room | null;
  currentUserId: string;
  jumpTarget: JumpTarget | null;
  onJumpHandled: () => void;
  onBack?: () => void;
  onOpenDetails: () => void;
  onRequestDelete: (room: Room) => void;
}

const formatLastSeen = (iso?: string | null) => (iso ? `last seen ${new Date(iso).toLocaleString()}` : "");

export default function ChatView({
  room,
  currentUserId,
  jumpTarget,
  onJumpHandled,
  onBack,
  onOpenDetails,
  onRequestDelete,
}: ChatViewProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [jumpToId, setJumpToId] = useState<string | null>(null);
  const loadingOlderRef = useRef(false);

  const client = useSocketStore((state) => state.client);
  const user = useUserStore((state) => state.user);
  const presence = usePresenceStore((state) => state.byUserId);
  const typing = usePresenceStore((state) => state.typing);
  const setRoomMessages = useRoomStore((state) => state.setRoomMessages);
  const prependMessages = useRoomStore((state) => state.prependMessages);
  const updateRoomMessages = useRoomStore((state) => state.updateRoomMessages);

  const roomId = room?.id ?? null;
  const lastMessage = room?.messages.at(-1);

  const fetchLatest = async (id: string) => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const page = await getMessages(id, undefined, PAGE_SIZE);
      setRoomMessages(id, page.messages, page.hasMore);
    } catch (error) {
      setLoadError(true);
      console.error("Failed to fetch messages:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!roomId) return;
    setIsSearching(false);
    setIsMenuOpen(false);
    fetchLatest(roomId);
  }, [roomId, client]);

  useEffect(() => {
    if (!roomId || isLoading || !lastMessage) return;
    if (lastMessage.sender.id === currentUserId && !room?.unreadCount) return;
    markRead(roomId).catch(() => {});
  }, [roomId, isLoading, lastMessage?.id]);

  const loadOlder = async () => {
    if (!roomId || loadingOlderRef.current) return;
    const current = useRoomStore.getState().rooms.find((r) => r.id === roomId);
    const oldest = current?.messages[0];
    if (!current || !oldest || !current.hasMore) return;

    loadingOlderRef.current = true;
    setLoadingOlder(true);
    try {
      const page = await getMessages(roomId, oldest.id, PAGE_SIZE);
      prependMessages(roomId, page.messages, page.hasMore);
    } catch (error) {
      console.error("Failed to load older messages:", error);
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  };

  const jumpTo = async (target: Message) => {
    if (!roomId) return;
    for (let i = 0; i < 30; i++) {
      const current = useRoomStore.getState().rooms.find((r) => r.id === roomId);
      if (!current) return;
      if (current.messages.some((m) => m.id === target.id)) {
        setJumpToId(target.id);
        return;
      }
      if (!current.hasMore) break;
      await loadOlder();
    }
    toast.error("Could not find that message");
  };

  useEffect(() => {
    if (!jumpTarget || !roomId || jumpTarget.roomId !== roomId || isLoading) return;
    onJumpHandled();
    jumpTo(jumpTarget.message);
  }, [jumpTarget, roomId, isLoading]);

  const handleSend = async (content: string, file: File | null): Promise<boolean> => {
    if (!room || isSending || isLoading || loadError) return false;

    if (file) {
      setIsSending(true);
      try {
        const saved = await sendAttachment(room.id, file, content);
        updateRoomMessages(room.id, (prev) =>
          prev.some((m) => m.id === saved.id) ? prev : [...prev, saved].sort(messageSort),
        );
        return true;
      } catch (error) {
        console.error("Failed to send attachment:", error);
        toast.error("Could not send the file");
        return false;
      } finally {
        setIsSending(false);
      }
    }

    const temporaryId = crypto.randomUUID();
    const optimisticMessage: Message = normalizeMessage({
      id: temporaryId,
      content,
      sender: user as User,
      status: MessageStatus.SENDING,
      createdAt: new Date().toISOString(),
      roomId: room.id,
    });

    updateRoomMessages(room.id, (prev) => [...prev, optimisticMessage]);
    setIsSending(true);

    try {
      const saved = await createMessage(room.id, { content });

      updateRoomMessages(room.id, (prev) => {
        const withoutTemporary = prev.filter((msg) => msg.id !== temporaryId);
        if (withoutTemporary.some((msg) => msg.id === saved.id)) return withoutTemporary;
        return [...withoutTemporary, saved].sort(messageSort);
      });
      return true;
    } catch (error) {
      console.error("Failed to send message:", error);
      updateRoomMessages(room.id, (prev) =>
        prev.map((msg) => (msg.id === temporaryId ? { ...msg, status: MessageStatus.FAILED } : msg)),
      );
      return false;
    } finally {
      setIsSending(false);
    }
  };

  if (!room) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-zinc-900 text-center px-6">
        <div className="size-20 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
          <MessageSquare className="size-9 text-zinc-500" />
        </div>

        <h2 className="text-white font-semibold text-lg">Welcome to Chat App</h2>

        <p className="text-zinc-400 text-sm mt-2 max-w-sm">
          Select a conversation from the sidebar or start a new chat.
        </p>
      </div>
    );
  }

  const other = room.participants.find((p) => p.id !== currentUserId);
  const otherPresence = other ? presence[other.id] : undefined;
  const isOnline = otherPresence?.online ?? other?.online ?? false;
  const lastSeen = otherPresence?.lastSeenAt ?? other?.lastSeenAt;
  const typingNames = Object.values(typing[room.id] ?? {});

  let subtitle = "";
  if (typingNames.length > 0) subtitle = room.type === "GROUP" ? `${typingNames.join(", ")} typing...` : "typing...";
  else if (room.type === "GROUP") subtitle = `${room.participants.length} participants`;
  else if (isOnline) subtitle = "online";
  else subtitle = formatLastSeen(lastSeen);

  return (
    <div className="flex-1 min-w-0 flex flex-col bg-zinc-900">
      <header className="h-16 shrink-0 px-4 flex items-center justify-between border-b border-zinc-700 bg-zinc-800">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onBack} className="md:hidden text-zinc-300 hover:text-white">
            <ArrowLeft className="size-5" />
          </button>

          <button onClick={onOpenDetails} className="flex items-center gap-3 min-w-0 text-left cursor-pointer">
            <Avatar src={room.avatarUrl} name={room.displayName} group={room.type === "GROUP"} size={40} online={room.type === "DIRECT" && isOnline} />

            <div className="min-w-0">
              <h2 className="text-white font-semibold text-sm truncate">{room.displayName}</h2>
              <p className={`text-xs truncate ${typingNames.length ? "text-green-400" : "text-zinc-400"}`}>{subtitle}</p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 relative">
          <button
            onClick={() => setIsSearching((v) => !v)}
            className="text-zinc-400 hover:text-white p-2 rounded-full hover:bg-zinc-700 transition"
            title="Search in chat"
          >
            <Search className="size-5" />
          </button>

          <button
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="text-zinc-400 hover:text-white p-2 rounded-full hover:bg-zinc-700 transition"
            title="Chat options"
          >
            <MoreVertical className="size-5" />
          </button>

          {isMenuOpen && (
            <>
              <button
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setIsMenuOpen(false)}
                aria-label="Close menu"
              />

              <div className="absolute right-0 top-full mt-2 w-44 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl z-20 py-1">
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    onRequestDelete(room);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:bg-zinc-700 transition"
                >
                  <Trash2 className="size-4" />
                  Delete chat
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {isSearching && (
        <ChatSearchPanel
          roomId={room.id}
          onClose={() => setIsSearching(false)}
          onPick={(message) => jumpTo(message)}
        />
      )}

      {loadError ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2">
          <p className="text-red-400 text-sm">Unable to load messages.</p>
          <button onClick={() => fetchLatest(room.id)} className="text-sm text-white underline">
            Try again
          </button>
        </div>
      ) : (
        <MessageList
          roomId={room.id}
          messages={room.messages}
          participants={room.participants}
          currentUserId={currentUserId}
          isLoading={isLoading}
          hasMore={room.hasMore}
          loadingOlder={loadingOlder}
          onLoadOlder={loadOlder}
          jumpToId={jumpToId}
          onJumped={() => setJumpToId(null)}
        />
      )}

      <MessageInput
        key={room.id}
        roomId={room.id}
        disabled={isLoading || loadError}
        isSending={isSending}
        onSend={handleSend}
      />
    </div>
  );
}
