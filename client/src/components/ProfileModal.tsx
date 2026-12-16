import { deleteAvatar, updateProfile, uploadAvatar } from "@/api/user";
import { useUserStore } from "@/hooks/useUserStore";
import { X } from "lucide-react";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import Avatar from "./Avatar";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export default function ProfileModal({ onClose }: { onClose: () => void }) {
  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);
  const [about, setAbout] = useState(user?.about ?? "");
  const fileRef = useRef<HTMLInputElement>(null);

  const apply = async (action: () => Promise<unknown>) => {
    try {
      const updated = await action();
      setUser(updated as NonNullable<typeof user>);
    } catch (error) {
      console.error(error);
      toast.error("Could not update your profile");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-xl border border-zinc-700 bg-zinc-800 p-5 text-white flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your profile</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <Avatar src={user?.avatarUrl} name={user?.fullName} size={96} />
          <div className="flex gap-3 text-sm">
            <button className="text-blue-400 hover:underline" onClick={() => fileRef.current?.click()}>
              Upload photo
            </button>
            {user?.avatarUrl && (
              <button className="text-red-400 hover:underline" onClick={() => apply(() => deleteAvatar())}>
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) apply(() => uploadAvatar(file));
            }}
          />
          <p className="font-semibold">{user?.fullName}</p>
          <p className="text-xs text-zinc-400">{user?.email}</p>
        </div>

        <div>
          <label className="text-xs text-zinc-400">About</label>
          <div className="flex gap-2 mt-1">
            <Input
              value={about}
              maxLength={140}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Hey there! I am using Chat App"
              className="bg-zinc-700 border-zinc-600 text-white"
            />
            <Button size="sm" onClick={() => apply(() => updateProfile({ about: about.trim() || null }))}>
              Save
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
