
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useUserStore } from "@/hooks/useUserStore";
import { api } from "@/api/axiosInstance";
import toast from "react-hot-toast";
import { AxiosError } from "axios";
import { isErrorResponse } from "@/types/";
import { GEN_ERROR_MESSAGE } from "@/utils/constants";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { isRoom, type Room } from "@/types/room";
import { X, Loader2 } from "lucide-react";

interface NewChatModalProps {
  onClose: () => void;
  onCreated?: (room: Room) => void;
}

export default function NewChatModal({
  onClose,
  onCreated,
}: NewChatModalProps) {
  const [chatId, setChatId] = useState("");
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

    const trimmedChatId = chatId.trim();
    const trimmedChatName = chatName.trim();

    if (!trimmedChatId || !trimmedChatName) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (!user?.id) {
      toast.error("You must be logged in to create a chat.");
      return;
    }

    if (trimmedChatId === user.id) {
      toast.error("You cannot create a chat with yourself.");
      return;
    }

    try {
      setIsSubmitting(true);

      const roomData = {
        name: trimmedChatName,
        type: "DIRECT",
        participants: [user.id, trimmedChatId],
      };

      const res = await api.post("/rooms", roomData);

      if (!isRoom(res.data)) {
        toast.error("The server returned an invalid room response.");
        return;
      }

      const newRoom = res.data as Room;

      setRooms((prev) => {
        if (prev.some((room) => room.id === newRoom.id)) return prev;
        return [...prev, newRoom];
      });

      toast.success(`Chat "${trimmedChatName}" created successfully.`);
      onCreated?.(newRoom);
      onClose();
    } catch (error) {
      if (
        error instanceof AxiosError &&
        isErrorResponse(error.response?.data)
      ) {
        const response = error.response.data;

        if (response.errorCode !== "UNKNOWN_ERROR") {
          toast.error(response.message);
          return;
        }
      }

      toast.error(GEN_ERROR_MESSAGE);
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
            <p className="text-xs text-zinc-400 mt-1">
              Start chatting with someone new.
            </p>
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
            <label htmlFor="chat-id" className="text-sm font-medium">
              User ID
            </label>
            <Input
              id="chat-id"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder="Enter the user's ID"
              disabled={isSubmitting}
              required
              className="bg-zinc-700 border-zinc-600 text-white"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="chat-name" className="text-sm font-medium">
              Chat name
            </label>
            <Input
              id="chat-name"
              value={chatName}
              onChange={(e) => setChatName(e.target.value)}
              placeholder="Enter conversation name"
              disabled={isSubmitting}
              required
              className="bg-zinc-700 border-zinc-600 text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 mt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={isSubmitting || !chatId.trim() || !chatName.trim()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                "Create chat"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
