import { Search, X } from "lucide-react";
import { Input } from "./ui/input";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export default function SearchBar({ value, onChange }: Props) {
  return (
    <div className="p-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search chats and messages..."
          className="pl-9 pr-9 bg-zinc-700 border-zinc-600 text-white placeholder:text-zinc-400"
        />
        {value && (
          <button onClick={() => onChange("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white">
            <X className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
