import ChatListRow from "@/components/ChatListRow";
import ChatView from "@/components/ChatView";
import NewChatModal from "@/components/NewChatModal";
import { deleteRoom, getRooms } from "@/api/rooms";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { useUserStore } from "@/hooks/useUserStore";
import { isErrorResponse } from "@/types";
import { isRoom, type Room } from "@/types/room";
import { GEN_ERROR_MESSAGE } from "@/utils/constants";
import { AxiosError } from "axios";
import { Copy, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

export default function Home() {
  const user = useUserStore((state) => state.user);
  const { rooms, selectedRoomId, setRooms, setSelectedRoomId, removeRoom } = useRoomStore();

  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [roomToEdit, setRoomToEdit] = useState<Room | null>(null);

  const selectedRoom = useMemo(
    () => rooms.find((room) => room.id === selectedRoomId) || null,
    [rooms, selectedRoomId]
  );

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const data = await getRooms(0, 50);
        const validRooms = data.content.filter(isRoom);
        setRooms(validRooms);
        if (validRooms.length > 0) {
          setSelectedRoomId(validRooms[0].id);
        }
      } catch (error) {
        if (error instanceof AxiosError && isErrorResponse(error.response?.data)) {
          toast.error(error.response.data.message);
          return;
        }
        toast.error(GEN_ERROR_MESSAGE);
      }
    };

    fetchRooms();
  }, [setRooms, setSelectedRoomId]);

  const openCreateModal = () => {
    setRoomToEdit(null);
    setIsNewChatModalOpen(true);
  };

  const openEditModal = (room: Room) => {
    setRoomToEdit(room);
    setIsNewChatModalOpen(true);
  };

  const closeModal = () => {
    setIsNewChatModalOpen(false);
    setRoomToEdit(null);
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      await deleteRoom(roomId);
      removeRoom(roomId);
      toast.success("Chat deleted");
    } catch (error) {
      if (error instanceof AxiosError && isErrorResponse(error.response?.data)) {
        toast.error(error.response.data.message);
        return;
      }
      toast.error(GEN_ERROR_MESSAGE);
    }
  };

  const handleCopyUserId = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      toast.success("User ID copied");
    } catch {
      toast.error("Unable to copy user ID");
    }
  };

  return (
    <div className="w-screen h-screen flex">
      <div className="md:w-2/6 bg-zinc-800 flex flex-col">
        <div className="w-full flex items-center justify-between text-white px-4 py-1 border-b border-zinc-700">
          <div className="flex flex-col">
            <h1>Chat App</h1>
            <div className="flex items-center gap-1">
              <p className="text-[13px] text-zinc-300">Your ID: {user?.id || "N/A"}</p>
              {user?.id && (
                <button
                  type="button"
                  onClick={handleCopyUserId}
                  className="text-zinc-300 hover:text-white p-1 rounded hover:bg-zinc-700"
                  title="Copy user ID"
                >
                  <Copy className="size-3.5" />
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="cursor-pointer hover:bg-zinc-700 rounded-full size-8 p-1 flex items-center justify-center"
          >
            <Plus className="size-5" />
          </button>
        </div>

        <div className="flex flex-col space-y-1 flex-grow overflow-y-auto">
          {rooms.map((room) => (
            <ChatListRow
              chat={room}
              key={room.id}
              currentUserId={user?.id}
              isSelected={selectedRoomId === room.id}
              onSelect={() => setSelectedRoomId(room.id)}
              onEdit={() => openEditModal(room)}
              onDelete={() => handleDeleteRoom(room.id)}
            />
          ))}
        </div>
      </div>

      <ChatView room={selectedRoom} currentUserId={user?.id} />

      {isNewChatModalOpen && <NewChatModal roomToEdit={roomToEdit} onClose={closeModal} />}
    </div>
  );
}
