import { deleteRoom } from "@/api/room";
import { useRoomStore } from "@/hooks/useRoomsStore";
import type { Room } from "@/types/room";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import axios from "axios";
import { Button } from "./ui/button";

type Props = {
  room: Room;
  onClose: () => void;
};

export default function DeleteChatModal({ room, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const removeRoom = useRoomStore((state) => state.removeRoom);
  const isLast = !room.otherParticipantsActive;

  const handleDelete = async () => {
    setLoading(true);
    try {
      const result = await deleteRoom(room.id);
      removeRoom(room.id);
      toast.success(result.permanentlyDeleted ? "Chat permanently deleted" : "Chat deleted");
      onClose();
    } catch (error) {
      let message = "Something went wrong! Please try again.";
      if (axios.isAxiosError(error) && error.response?.data?.message?.length) message = error.response.data.message;
      toast.error(message);
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-xl border border-zinc-700 bg-zinc-800 p-5 text-white">
        <h2 className="text-lg font-semibold mb-2">Delete chat with {room.displayName}?</h2>

        {isLast ? (
          <p className="text-sm text-red-300">
            Everyone else has already deleted this chat. Deleting it now will permanently delete all messages and media
            files for everyone. This cannot be undone.
          </p>
        ) : (
          <p className="text-sm text-zinc-300">
            All messages and media in this chat will be deleted for you. Other participants will still keep their copy.
          </p>
        )}

        <div className="flex justify-end gap-3 mt-5">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {isLast ? "Delete permanently" : "Delete chat"}
          </Button>
        </div>
      </div>
    </div>
  );
}
