import { searchRoomMessages } from "@/api/message";
import type { Message } from "@/types/message";
import { Loader2, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "./ui/input";

type Props = {
  roomId: string;
  onClose: () => void;
  onPick: (message: Message) => void;
};

export default function ChatSearchPanel({ roomId, onClose, onPick }: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const page = await searchRoomMessages(roomId, q.trim());
        setResults(page.messages);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [q, roomId]);

  return (
    <div className="shrink-0 border-b border-zinc-700 bg-zinc-800 p-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search in this chat..."
            className="pl-9 bg-zinc-700 border-zinc-600 text-white placeholder:text-zinc-400"
          />
        </div>
        <button onClick={onClose} className="text-zinc-400 hover:text-white">
          <X className="size-5" />
        </button>
      </div>

      {loading && <Loader2 className="size-4 animate-spin text-zinc-400 mt-2" />}

      {results.length > 0 && (
        <div className="mt-2 max-h-56 overflow-y-auto divide-y divide-zinc-700">
          {results.map((m) => (
            <button key={m.id} onClick={() => onPick(m)} className="w-full text-left py-2 px-1 hover:bg-zinc-700">
              <p className="text-xs text-zinc-400">
                {m.sender.fullName} - {new Date(m.createdAt).toLocaleString()}
              </p>
              <p className="text-sm text-white truncate">{m.content}</p>
            </button>
          ))}
        </div>
      )}

      {!loading && q.trim().length >= 2 && results.length === 0 && (
        <p className="text-xs text-zinc-400 mt-2">No messages found.</p>
      )}
    </div>
  );
}
