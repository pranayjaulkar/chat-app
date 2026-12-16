import {
  addParticipants,
  leaveRoom,
  removeParticipant,
  setAlias,
  setParticipantRole,
  updateRoom,
  uploadGroupAvatar,
} from "@/api/room";
import { usePresenceStore } from "@/hooks/usePresenceStore";
import { useRoomStore } from "@/hooks/useRoomsStore";
import type { ParticipantRole, Room, RoomResponse } from "@/types/room";
import { Camera, Check, Copy, LogOut, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import Avatar from "./Avatar";
import UserPicker from "./UserPicker";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Props = {
  room: Room;
  currentUserId: string;
  onClose: () => void;
  onRequestDelete: (room: Room) => void;
};

export default function DetailsPanel({ room, currentUserId, onClose, onRequestDelete }: Props) {
  const upsertRoom = useRoomStore((state) => state.upsertRoom);
  const removeRoom = useRoomStore((state) => state.removeRoom);
  const presence = usePresenceStore((state) => state.byUserId);
  const [aliasDraft, setAliasDraft] = useState(room.alias ?? "");
  const [nameDraft, setNameDraft] = useState(room.name ?? "");
  const [copied, setCopied] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);

  const isGroup = room.type === "GROUP";
  const isAdmin = room.myRole === "ADMIN";
  const other = room.participants.find((p) => p.id !== currentUserId);

  const run = async (action: () => Promise<RoomResponse>, success?: string) => {
    try {
      upsertRoom(await action());
      if (success) toast.success(success);
    } catch (error) {
      console.error(error);
      toast.error("That did not work. Please try again.");
    }
  };

  const copyId = async (id: string) => {
    await navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleLeave = async () => {
    if (!window.confirm("Leave this group?")) return;
    try {
      await leaveRoom(room.id);
      removeRoom(room.id);
      onClose();
    } catch {
      toast.error("Could not leave the group");
    }
  };

  const status = (id: string, online?: boolean, lastSeenAt?: string | null) => {
    const live = presence[id];
    if (live?.online ?? online) return "online";
    const seen = live?.lastSeenAt ?? lastSeenAt;
    return seen ? `last seen ${new Date(seen).toLocaleString()}` : "";
  };

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full sm:w-96 bg-zinc-800 border-l border-zinc-700 text-white flex flex-col">
      <div className="h-16 shrink-0 px-4 flex items-center justify-between border-b border-zinc-700">
        <h2 className="font-semibold">{isGroup ? "Group info" : "Contact info"}</h2>
        <button onClick={onClose} className="text-zinc-400 hover:text-white">
          <X className="size-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <Avatar src={room.avatarUrl} name={room.displayName} group={isGroup} size={96} />
            {isGroup && isAdmin && (
              <>
                <button
                  onClick={() => avatarRef.current?.click()}
                  className="absolute bottom-0 right-0 size-8 rounded-full bg-blue-600 flex items-center justify-center"
                  title="Change group picture"
                >
                  <Camera className="size-4" />
                </button>
                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) run(() => uploadGroupAvatar(room.id, file));
                  }}
                />
              </>
            )}
          </div>
          <h3 className="text-lg font-semibold">{room.displayName}</h3>
        </div>

        {!isGroup && other && (
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-zinc-400">{status(other.id, other.online, other.lastSeenAt)}</p>
            <p>
              <span className="text-zinc-400">Name: </span>
              {other.fullName}
            </p>
            <p>
              <span className="text-zinc-400">Username: </span>@{other.username}
            </p>
            {other.about && (
              <p>
                <span className="text-zinc-400">About: </span>
                {other.about}
              </p>
            )}
            {other.email && (
              <p>
                <span className="text-zinc-400">Email: </span>
                {other.email}
              </p>
            )}
            <div className="flex items-center gap-2">
              <span className="text-zinc-400">ID: </span>
              <span className="font-mono text-xs truncate">{other.id}</span>
              <button onClick={() => copyId(other.id)} className="text-zinc-400 hover:text-white">
                {copied ? <Check className="size-4 text-green-400" /> : <Copy className="size-4" />}
              </button>
            </div>

            <div className="mt-3">
              <label className="text-zinc-400 text-xs">Alias (only visible to you)</label>
              <div className="flex gap-2 mt-1">
                <Input
                  value={aliasDraft}
                  onChange={(e) => setAliasDraft(e.target.value)}
                  placeholder={other.fullName}
                  className="bg-zinc-700 border-zinc-600 text-white"
                />
                <Button
                  size="sm"
                  onClick={() => run(() => setAlias(room.id, aliasDraft.trim() || null), "Alias saved")}
                  disabled={(aliasDraft.trim() || null) === room.alias}
                >
                  Save
                </Button>
              </div>
            </div>
          </div>
        )}

        {isGroup && (
          <>
            <div>
              <label className="text-zinc-400 text-xs">Group name</label>
              <div className="flex gap-2 mt-1">
                <Input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  disabled={!isAdmin}
                  className="bg-zinc-700 border-zinc-600 text-white"
                />
                {isAdmin && (
                  <Button
                    size="sm"
                    onClick={() => run(() => updateRoom(room.id, { name: nameDraft.trim() }), "Group renamed")}
                    disabled={!nameDraft.trim() || nameDraft.trim() === room.name}
                  >
                    Save
                  </Button>
                )}
              </div>
            </div>

            <div>
              <p className="text-sm text-zinc-400 mb-2">{room.participants.length} members</p>

              <div className="flex flex-col gap-2">
                {room.participants.map((p) => {
                  const isMe = p.id === currentUserId;
                  return (
                    <div key={p.id} className="flex items-center gap-2">
                      <Avatar src={p.avatarUrl} name={p.fullName} size={32} online={presence[p.id]?.online ?? p.online} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm truncate">{isMe ? "You" : p.fullName}</p>
                        <p className="text-[11px] text-zinc-400">{p.role === "ADMIN" ? "Admin" : "Member"}</p>
                      </div>

                      {isAdmin && !isMe && (
                        <div className="flex gap-2 text-xs">
                          <button
                            className="text-blue-400 hover:underline"
                            onClick={() =>
                              run(() => setParticipantRole(room.id, p.id, (p.role === "ADMIN" ? "MEMBER" : "ADMIN") as ParticipantRole))
                            }
                          >
                            {p.role === "ADMIN" ? "Remove admin" : "Make admin"}
                          </button>
                          <button
                            className="text-red-400 hover:underline"
                            onClick={() => run(() => removeParticipant(room.id, p.id), `${p.fullName} removed`)}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {isAdmin && (
              <div>
                <p className="text-sm text-zinc-400 mb-1">Add member</p>
                <UserPicker
                  excludeIds={room.participants.map((p) => p.id)}
                  onPick={(u) => run(() => addParticipants(room.id, [u.id]), `${u.fullName} added`)}
                />
              </div>
            )}
          </>
        )}

        <div className="flex flex-col gap-1 mt-auto">
          {isGroup && (
            <button onClick={handleLeave} className="flex items-center gap-2 text-sm text-red-400 hover:bg-zinc-700 rounded px-2 py-2">
              <LogOut className="size-4" />
              Leave group
            </button>
          )}
          <button
            onClick={() => onRequestDelete(room)}
            className="flex items-center gap-2 text-sm text-red-400 hover:bg-zinc-700 rounded px-2 py-2"
          >
            <Trash2 className="size-4" />
            Delete chat
          </button>
        </div>
      </div>
    </div>
  );
}
