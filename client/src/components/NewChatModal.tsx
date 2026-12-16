import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useUserStore } from "@/hooks/useUserStore";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { isRoom, type Room } from "@/types/room";
import { X, Loader2 } from "lucide-react";
import { createDirectRoom } from "@/api/room";
import { getUserById } from "@/api/user";
import { flags } from "@/api/featureFlags";
import type { User } from "@/types/user";
import toast from "react-hot-toast";
import Avatar from "./Avatar";

interface NewChatModalProps {
  onClose: () => void;
  onCreated?: (room: Room) => void;
}

export default function NewChatModal({ onClose, onCreated }: NewChatModalProps) {
  const [userId, setUserId] = useState("");
  const [found, setFound] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const user = useUserStore((state) => state.user);
  const rooms = useRoomStore((state) => state.rooms);
  const upsertRoom = useRoomStore((state) => state.upsertRoom);
  const setRooms = useRoomStore((state) => state.setRooms);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose, isSubmitting]);

  useEffect(() => {
    const id = userId.trim();
    setFound(null);
    if (!flags.userLookup || id.length < 36) return;
    getUserById(id)
      .then(setFound)
      .catch(() => setFound(null));
  }, [userId]);

  const handleNewChat = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.id) {
      toast.error("You must be logged in to create a chat.");
      return;
    }

    const id = userId.trim();

    if (!id) {
      toast.error("Please enter a user ID.");
      return;
    }

    if (id === user.id) {
      toast.error("You cannot start a chat with yourself.");
      return;
    }

    try {
      setIsSubmitting(true);

      const newRoom = await createDirectRoom(id);

      if (!isRoom(newRoom)) {
        toast.error("The server returned an invalid room response.");
        return;
      }

      if (rooms.some((room) => room.id === newRoom.id)) {
        upsertRoom(newRoom);
      } else {
        setRooms((prev) => [{ ...newRoom, messages: [], hasMore: true }, ...prev]);
      }

      toast.success("Chat started.");
      onCreated?.({ ...newRoom, messages: [], hasMore: true });
      onClose();
    } catch (error) {
      console.error("Failed to create room:", error);
      toast.error("Could not start the chat. Check the user ID.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-800 p-5 shadow-xl text-white">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold">New chat</h2>
            <p className="text-xs text-zinc-400 mt-1">Start a chat with someone using their user ID.</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-zinc-400 hover:text-white disabled:opacity-40"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleNewChat} className="flex flex-col gap-4">
          <Input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="Enter the user's ID"
            disabled={isSubmitting}
            required
            className="bg-zinc-700 border-zinc-600 text-white"
          />

          {found && (
            <div className="flex items-center gap-3 bg-zinc-700 rounded-md p-2">
              <Avatar src={found.avatarUrl} name={found.fullName} size={36} />
              <div>
                <p className="text-sm">{found.fullName}</p>
                <p className="text-xs text-zinc-400">@{found.username}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 mt-2">
            <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
              Cancel
            </Button>

            <Button type="submit" disabled={isSubmitting || !userId.trim()}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" />
                  Starting...
                </>
              ) : (
                "Start chat"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
