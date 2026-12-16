import { createGroup } from "@/api/room";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { useUserStore } from "@/hooks/useUserStore";
import type { Room } from "@/types/room";
import type { User } from "@/types/user";
import { Loader2, X } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import UserPicker from "./UserPicker";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Props = {
  onClose: () => void;
  onCreated: (room: Room) => void;
};

export default function GroupModal({ onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [members, setMembers] = useState<User[]>([]);
  const [saving, setSaving] = useState(false);
  const user = useUserStore((state) => state.user);
  const addRoom = useRoomStore((state) => state.addRoom);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || members.length === 0) return;
    setSaving(true);
    try {
      const response = await createGroup(name.trim(), members.map((m) => m.id));
      const room: Room = { ...response, messages: [], hasMore: true };
      addRoom(room);
      toast.success(`Group "${room.displayName}" created`);
      onCreated(room);
      onClose();
    } catch (error) {
      console.error("Failed to create group:", error);
      toast.error("Could not create the group");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form onSubmit={handleCreate} className="w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-800 p-5 text-white flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">New group</h2>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="size-5" />
          </button>
        </div>

        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Group name"
          className="bg-zinc-700 border-zinc-600 text-white"
        />

        <UserPicker
          excludeIds={[user?.id ?? "", ...members.map((m) => m.id)]}
          onPick={(u) => setMembers((prev) => [...prev, u])}
        />

        <div className="flex flex-wrap gap-2">
          {members.map((m) => (
            <span key={m.id} className="flex items-center gap-1 bg-zinc-700 rounded-full pl-3 pr-1 py-1 text-sm">
              {m.fullName}
              <button type="button" onClick={() => setMembers((prev) => prev.filter((x) => x.id !== m.id))}>
                <X className="size-4" />
              </button>
            </span>
          ))}
          {members.length === 0 && <p className="text-xs text-zinc-400">Add at least one member. You are added as admin.</p>}
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !name.trim() || members.length === 0}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Create group
          </Button>
        </div>
      </form>
    </div>
  );
}
