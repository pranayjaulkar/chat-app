import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useUserStore } from "@/hooks/useUserStore";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { isRoom, type Room, type RoomType } from "@/types/room";
import { X, Loader2 } from "lucide-react";
import { createRoom } from "@/api/room";
import toast from "react-hot-toast";

interface NewChatModalProps {
  onClose: () => void;
  onCreated?: (room: Room) => void;
}

export default function NewChatModal({ onClose, onCreated }: NewChatModalProps) {
  const [roomType, setRoomType] = useState<RoomType>("DIRECT");
  const [participantIds, setParticipantIds] = useState("");
  const [chatName, setChatName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const user = useUserStore((state) => state.user);
  const setRooms = useRoomStore((state) => state.setRooms);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose, isSubmitting]);

  const handleNewChat = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.id) {
      toast.error("You must be logged in to create a chat.");
      return;
    }

    const ids = [
      ...new Set(
        participantIds
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean),
      ),
    ];

    if (ids.length === 0) {
      toast.error("Please enter at least one participant ID.");
      return;
    }

    if (ids.includes(user.id)) {
      toast.error("You cannot add yourself as a participant.");
      return;
    }

    const trimmedChatName = chatName.trim();

    if (roomType === "GROUP" && !trimmedChatName) {
      toast.error("Please enter a group name.");
      return;
    }

    try {
      setIsSubmitting(true);

      const roomData = {
        name: roomType === "GROUP" ? trimmedChatName : [user.id, ...ids].join("-"),
        type: roomType,
        participants: [user.id, ...ids],
      };

      const newRoom = await createRoom(roomData);

      if (!isRoom(newRoom)) {
        toast.error("The server returned an invalid room response.");
        return;
      }

      setRooms((prev) => {
        if (prev.some((room) => room.id === newRoom.id)) return prev;
        return [...prev, { ...newRoom, messages: [], unreadCount: 0 }];
      });

      toast.success(
        roomType === "GROUP"
          ? `Group "${trimmedChatName}" created successfully.`
          : "Direct conversation created successfully.",
      );

      onCreated?.(newRoom);
      onClose();
    } catch (error) {
      // The Axios response interceptor displays API errors globally.
      console.error("Failed to create room:", error);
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
            <h2 className="text-lg font-semibold">New conversation</h2>
            <p className="text-xs text-zinc-400 mt-1">Start a direct conversation or create a group.</p>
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
          <div className="flex flex-col gap-2">
            <label htmlFor="room-type" className="text-sm font-medium">
              Conversation type
            </label>

            <select
              id="room-type"
              value={roomType}
              onChange={(e) => setRoomType(e.target.value as RoomType)}
              disabled={isSubmitting}
              className="w-full rounded-md border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="DIRECT">Direct message</option>
              <option value="GROUP">Group chat</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="participant-ids" className="text-sm font-medium">
              {roomType === "DIRECT" ? "User ID" : "Participant IDs"}
            </label>

            <Input
              id="participant-ids"
              value={participantIds}
              onChange={(e) => setParticipantIds(e.target.value)}
              placeholder={roomType === "DIRECT" ? "Enter the user's ID" : "Enter IDs separated by commas"}
              disabled={isSubmitting}
              required
              className="bg-zinc-700 border-zinc-600 text-white"
            />

            {roomType === "GROUP" && (
              <p className="text-xs text-zinc-400">
                Separate multiple participant IDs with commas. You will be added automatically.
              </p>
            )}
          </div>

          {roomType === "GROUP" && (
            <div className="flex flex-col gap-2">
              <label htmlFor="chat-name" className="text-sm font-medium">
                Group name
              </label>

              <Input
                id="chat-name"
                value={chatName}
                onChange={(e) => setChatName(e.target.value)}
                placeholder="Enter group name"
                disabled={isSubmitting}
                required
                className="bg-zinc-700 border-zinc-600 text-white"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 mt-2">
            <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={isSubmitting || !participantIds.trim() || (roomType === "GROUP" && !chatName.trim())}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                "Create conversation"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
