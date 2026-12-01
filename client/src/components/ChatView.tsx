import type { Room } from "@/types/room";
import { ArrowLeft, Send, User as UserIcon, Users, MoreVertical, Loader2, MessageSquare, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { useSocketStore } from "@/hooks/useSocketStore";
import { getMessages, createMessage } from "@/api/message";
import { deleteRoom } from "@/api/room";
import toast from "react-hot-toast";
import type { Message } from "@/types/message";
import type { PageResponse } from "@/types";
import { useUserStore } from "@/hooks/useUserStore";
import type { User } from "@/types/user";

interface ChatViewProps {
  room: Room | null;
  currentUserId: string;
  onBack?: () => void;
  onDeleted?: (roomId: string) => void;
}

export default function ChatView({ room, currentUserId, onBack, onDeleted }: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const client = useSocketStore((state) => state.client);
  const user = useUserStore((state) => state.user);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Add a message only if it does not already exist.
  const addMessage = (newMessage: Message) => {
    setMessages((prev) => {
      if (prev.some((msg) => msg.id === newMessage.id)) {
        return prev;
      }

      return [...prev, newMessage].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    });
  };

  // Fetch messages and subscribe to real-time updates.
  useEffect(() => {
    if (!room) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    let subscription: { unsubscribe: () => void } | undefined;

    const fetchRoomMessages = async () => {
      setMessages([]);
      setIsLoading(true);
      setLoadError(false);

      try {
        const response: PageResponse<Message> = await getMessages(room.id, 0, 100);

        if (cancelled) return;

        setMessages(response.content);
      } catch (error) {
        if (!cancelled) {
          setLoadError(true);
          console.error("Failed to fetch messages:", error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchRoomMessages();

    // Subscribe to messages for this room.
    if (client?.connected) {
      subscription = client.subscribe(`/topic/rooms/${room.id}/messages`, (frame) => {
        try {
          const receivedMessage: Message = JSON.parse(frame.body);

          if (receivedMessage.id && receivedMessage.content !== undefined) {
            addMessage(receivedMessage);
          }
        } catch (error) {
          console.error("Invalid WebSocket message:", error);
        }
      });
    }

    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, [room?.id, client]);

  // Scroll to the latest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Send a message through the REST API.
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    const content = message.trim();

    if (!content || !room || isSending || isLoading || loadError) return;

    const temporaryId = crypto.randomUUID();

    const optimisticMessage: Message = {
      id: temporaryId,
      content,
      sender: user as User,
      status: "sending",
      createdAt: new Date().toISOString(),
      read: false,
      received: false,
    };

    setMessage("");
    setMessages((prev) => [...prev, optimisticMessage]);
    setIsSending(true);

    try {
      const response: Message = await createMessage(room.id, {
        content,
      });

      const savedMessage = response;

      setMessages((prev) => {
        // Remove the optimistic message.
        const withoutTemporary = prev.filter((msg) => msg.id !== temporaryId);

        // The WebSocket might have delivered this message already.
        if (withoutTemporary.some((msg) => msg.id === savedMessage.id)) {
          return withoutTemporary;
        }

        return [...withoutTemporary, savedMessage].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
      });
    } catch (error) {
      console.error("Failed to send message:", error);

      setMessages((prev) => prev.map((msg) => (msg.id === temporaryId ? { ...msg, status: "failed" } : msg)));

      setMessage(content);
    } finally {
      setIsSending(false);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  };

  // Delete the conversation.
  const handleDeleteRoom = async () => {
    if (!room || isDeleting) return;

    const confirmed = window.confirm("Are you sure you want to delete this conversation?");

    if (!confirmed) return;

    setIsDeleting(true);
    setIsMenuOpen(false);

    try {
      await deleteRoom(room.id);

      toast.success("Conversation deleted successfully");
      onDeleted?.(room.id);
    } catch (error) {
      console.error("Failed to delete room:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatTime = (date: Date) =>
    date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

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

  const otherParticipant = room.participants.find((participant) => participant.id !== currentUserId);

  const displayName =
    room.type === "GROUP" ? (room.name ?? "Unnamed group") : (otherParticipant?.fullName ?? "Unknown user");

  return (
    <div className="flex-1 min-w-0 flex flex-col bg-zinc-900">
      {/* Header */}
      <header className="h-16 shrink-0 px-4 flex items-center justify-between border-b border-zinc-700 bg-zinc-800">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onBack} className="md:hidden text-zinc-300 hover:text-white">
            <ArrowLeft className="size-5" />
          </button>

          <div className="size-10 rounded-full bg-zinc-600 flex items-center justify-center shrink-0">
            {room.type === "GROUP" ? (
              <Users className="size-6 text-white" />
            ) : (
              <UserIcon className="size-6 text-white" />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="text-white font-semibold text-sm truncate">{displayName}</h2>

            <p className="text-xs text-zinc-400">{room.participants.length} participants</p>
          </div>
        </div>

        {/* Options menu */}
        <div className="relative">
          <button
            onClick={() => setIsMenuOpen((prev) => !prev)}
            disabled={isDeleting}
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
                  onClick={handleDeleteRoom}
                  disabled={isDeleting}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:bg-zinc-700 transition disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}

                  {isDeleting ? "Deleting..." : "Delete chat"}
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 className="size-7 animate-spin" />
            <p className="text-sm">Loading messages...</p>
          </div>
        ) : loadError ? (
          <div className="h-full flex flex-col items-center justify-center gap-2">
            <p className="text-red-400 text-sm">Unable to load messages.</p>

            <button
              onClick={() => {
                // Re-trigger fetching by reloading the current room.
                setLoadError(false);
                setIsLoading(true);
                getMessages(room.id, 0, 100)
                  .then((response: PageResponse<Message>) => {
                    setMessages(response.content);
                  })
                  .catch(() => setLoadError(true))
                  .finally(() => setIsLoading(false));
              }}
              className="text-sm text-white underline"
            >
              Try again
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-2">
            <MessageSquare className="size-8 text-zinc-600" />
            <p className="text-white text-sm font-medium">No messages yet</p>
            <p className="text-zinc-400 text-xs">Send a message to start the conversation.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender.id === currentUserId;

            const sender = room.participants.find((participant) => participant.id === msg.sender.id);

            const senderName = isMine ? "You" : (sender?.fullName ?? "Unknown user");

            return (
              <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] md:max-w-[65%] flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                  <span className="text-xs text-zinc-400 mb-1 px-1">{senderName}</span>

                  <div
                    className={`rounded-xl px-4 py-2.5 ${
                      isMine ? "bg-blue-600 text-white rounded-br-sm" : "bg-zinc-800 text-white rounded-bl-sm"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>

                    <div className="flex items-center justify-end gap-2 mt-1">
                      <span className="text-[10px] opacity-60">{formatTime(new Date(msg.createdAt))}</span>

                      {isMine && (
                        <span className="text-[10px] opacity-70">
                          {msg.status === "sending" ? "Sending..." : msg.status === "failed" ? "Failed" : "Sent"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      {/* Message input */}
      <form onSubmit={handleSendMessage} className="shrink-0 p-3 md:p-4 border-t border-zinc-700 bg-zinc-800">
        <div className="flex items-center gap-3 max-w-5xl mx-auto">
          <Input
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type a message..."
            disabled={isLoading || loadError}
            className="flex-1 bg-zinc-700 border-zinc-600 text-white placeholder:text-zinc-400"
          />

          <button
            type="submit"
            disabled={!message.trim() || isSending || isLoading || loadError}
            className="size-10 shrink-0 flex items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {isSending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
          </button>
        </div>
      </form>
    </div>
  );
}
