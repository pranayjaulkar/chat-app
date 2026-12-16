import { editMessage, deleteMessage } from "@/api/message";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { MessageStatus, type Message } from "@/types/message";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import AttachmentPreview from "./AttachmentPreview";
import Ticks from "./Ticks";

type Props = {
  message: Message;
  isMine: boolean;
  senderName: string;
  highlighted?: boolean;
  onMediaLoad?: () => void;
};

const formatTime = (date: string) =>
  new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function MessageBubble({ message, isMine, senderName, highlighted, onMediaLoad }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const replaceMessage = useRoomStore((state) => state.replaceMessage);

  const canModify = isMine && !message.deleted && !message.status;

  const saveEdit = async () => {
    const content = draft.trim();
    if (!content || content === message.content) {
      setEditing(false);
      return;
    }
    try {
      replaceMessage(await editMessage(message.roomId, message.id, content));
      setEditing(false);
    } catch {
      toast.error("Could not edit message");
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this message for everyone?")) return;
    try {
      replaceMessage(await deleteMessage(message.roomId, message.id));
    } catch {
      toast.error("Could not delete message");
    }
  };

  return (
    <div id={`msg-${message.id}`} className={`group flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[80%] md:max-w-[65%] flex flex-col ${isMine ? "items-end" : "items-start"}`}>
        <span className="text-xs text-zinc-400 mb-1 px-1">{senderName}</span>

        <div className="flex items-center gap-2">
          {canModify && !editing && (
            <div className="flex gap-1 md:opacity-0 md:group-hover:opacity-100 transition">
              {!message.attachmentUrl && (
                <button onClick={() => { setDraft(message.content); setEditing(true); }} title="Edit" className="text-zinc-400 hover:text-white">
                  <Pencil className="size-3.5" />
                </button>
              )}
              <button onClick={remove} title="Delete for everyone" className="text-zinc-400 hover:text-red-400">
                <Trash2 className="size-3.5" />
              </button>
            </div>
          )}

          <div
            className={`rounded-xl px-4 py-2.5 ${
              isMine ? "bg-blue-600 text-white rounded-br-sm" : "bg-zinc-800 text-white rounded-bl-sm"
            } ${message.status === MessageStatus.FAILED ? "bg-red-500" : ""} ${highlighted ? "ring-2 ring-yellow-400" : ""}`}
          >
            {message.deleted ? (
              <p className="text-sm italic opacity-70">This message was deleted</p>
            ) : editing ? (
              <div className="flex flex-col gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEdit();
                    if (e.key === "Escape") setEditing(false);
                  }}
                  autoFocus
                  className="bg-blue-700 rounded px-2 py-1 text-sm outline-none"
                />
                <div className="flex justify-end gap-2 text-xs">
                  <button onClick={() => setEditing(false)}>Cancel</button>
                  <button onClick={saveEdit} className="font-semibold">Save</button>
                </div>
              </div>
            ) : (
              <>
                <AttachmentPreview message={message} onLoad={onMediaLoad} />
                {message.content && <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>}
              </>
            )}

            <div className="flex items-center justify-end gap-2 mt-1">
              {message.edited && !message.deleted && <span className="text-[10px] opacity-60">edited</span>}
              <span className="text-[10px] opacity-60">{formatTime(message.createdAt)}</span>
              {isMine && <Ticks message={message} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
