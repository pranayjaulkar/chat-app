import type { Message } from "@/types/message";
import type { RoomParticipant } from "@/types/room";
import { Loader2, MessageSquare } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import MessageBubble from "./MessageBubble";

type Props = {
  roomId: string;
  messages: Message[];
  participants: RoomParticipant[];
  currentUserId: string;
  isLoading: boolean;
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  jumpToId: string | null;
  onJumped: () => void;
};

const NEAR_BOTTOM = 150;
const NEAR_TOP = 80;

export default function MessageList({
  roomId,
  messages,
  participants,
  currentUserId,
  isLoading,
  hasMore,
  loadingOlder,
  onLoadOlder,
  jumpToId,
  onJumped,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const initialRoom = useRef<string | null>(null);
  const prev = useRef({ firstId: "", lastId: "", height: 0 });
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const scrollToBottom = () => {
    const el = containerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (isLoading) {
      initialRoom.current = null;
      return;
    }

    const firstId = messages[0]?.id ?? "";
    const lastId = messages.at(-1)?.id ?? "";

    if (initialRoom.current !== roomId) {
      initialRoom.current = roomId;
      scrollToBottom();
      nearBottom.current = true;
    } else if (prev.current.firstId !== firstId && prev.current.lastId === lastId) {
      el.scrollTop += el.scrollHeight - prev.current.height;
    } else if (prev.current.lastId !== lastId) {
      const mine = messages.at(-1)?.sender.id === currentUserId;
      if (nearBottom.current || mine) scrollToBottom();
    }

    prev.current = { firstId, lastId, height: el.scrollHeight };

    if (el.scrollHeight <= el.clientHeight && hasMore && !loadingOlder) onLoadOlder();
  }, [messages, isLoading, roomId]);

  useEffect(() => {
    if (!jumpToId) return;
    document.getElementById(`msg-${jumpToId}`)?.scrollIntoView({ block: "center" });
    setHighlightId(jumpToId);
    onJumped();
    setTimeout(() => setHighlightId(null), 2000);
  }, [jumpToId]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
    if (el.scrollTop < NEAR_TOP && hasMore && !loadingOlder && !isLoading) onLoadOlder();
  };

  const handleMediaLoad = () => {
    if (nearBottom.current) scrollToBottom();
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">
    {loadingOlder && (
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 rounded-full bg-zinc-800 p-1.5 text-zinc-300 shadow">
        <Loader2 className="size-5 animate-spin" />
      </div>
    )}
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{ overflowAnchor: "none" }}
      className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4"
    >
      {isLoading ? (
        <div className="h-full flex flex-col items-center justify-center gap-3 text-zinc-400">
          <Loader2 className="size-7 animate-spin" />
          <p className="text-sm">Loading messages...</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center gap-2">
          <MessageSquare className="size-8 text-zinc-600" />
          <p className="text-white text-sm font-medium">No messages yet</p>
          <p className="text-zinc-400 text-xs">Send a message to start the conversation.</p>
        </div>
      ) : (
        <>
          {messages.map((msg) => {
            const isMine = msg.sender.id === currentUserId;
            const sender = participants.find((p) => p.id === msg.sender.id);
            return (
              <MessageBubble
                key={msg.id}
                message={msg}
                isMine={isMine}
                senderName={isMine ? "You" : (sender?.fullName ?? msg.sender.fullName ?? "Unknown user")}
                highlighted={highlightId === msg.id}
                onMediaLoad={handleMediaLoad}
              />
            );
          })}
        </>
      )}
    </div>
    </div>
  );
}
