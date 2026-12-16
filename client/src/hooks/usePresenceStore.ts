import { create } from "zustand";

type PresenceInfo = { online: boolean; lastSeenAt: string | null };

type PresenceStore = {
  byUserId: Record<string, PresenceInfo>;
  typing: Record<string, Record<string, string>>;
  setPresence: (userId: string, online: boolean, lastSeenAt: string | null) => void;
  setTyping: (roomId: string, userId: string, name: string, typing: boolean) => void;
};

export const usePresenceStore = create<PresenceStore>((set) => ({
  byUserId: {},
  typing: {},
  setPresence: (userId, online, lastSeenAt) =>
    set((state) => ({ byUserId: { ...state.byUserId, [userId]: { online, lastSeenAt } } })),
  setTyping: (roomId, userId, name, typing) =>
    set((state) => {
      const room = { ...(state.typing[roomId] ?? {}) };
      if (typing) room[userId] = name;
      else delete room[userId];
      return { typing: { ...state.typing, [roomId]: room } };
    }),
}));
