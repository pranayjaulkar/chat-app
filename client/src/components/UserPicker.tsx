import { getUserById, searchUsers } from "@/api/user";
import type { User } from "@/types/user";
import { useEffect, useState } from "react";
import Avatar from "./Avatar";
import { Input } from "./ui/input";

type Props = {
  excludeIds: string[];
  onPick: (user: User) => void;
  placeholder?: string;
};

const looksLikeId = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export default function UserPicker({ excludeIds, onPick, placeholder = "Search by name or paste a user ID" }: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<User[]>([]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        if (looksLikeId(term)) {
          const user = await getUserById(term);
          setResults(user ? [user] : []);
        } else {
          setResults(await searchUsers(term));
        }
      } catch {
        setResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  const visible = results.filter((u) => !excludeIds.includes(u.id));

  return (
    <div>
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="bg-zinc-700 border-zinc-600 text-white"
      />
      {visible.length > 0 && (
        <div className="mt-1 border border-zinc-700 rounded-md divide-y divide-zinc-700 max-h-40 overflow-y-auto">
          {visible.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                onPick(u);
                setQ("");
                setResults([]);
              }}
              className="w-full flex items-center gap-2 px-2 py-1.5 text-left hover:bg-zinc-700"
            >
              <Avatar src={u.avatarUrl} name={u.fullName} size={28} />
              <span className="text-sm text-white truncate">{u.fullName}</span>
              <span className="text-xs text-zinc-400 truncate">@{u.username}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
