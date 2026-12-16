import { normalizeMessage } from "@/lib/normalize";
import { useRoomStore } from "@/hooks/useRoomsStore";
import { useUserStore } from "@/hooks/useUserStore";
import type { Message, MessagePage, MessageSearchHit, MessageSearchPage } from "@/types/message";
import type { User } from "@/types/user";
import { api } from "./axiosInstance";
import { legacyAddMessage, legacyAllMessages, legacyPatchMessage, wait } from "./fake";
import { flags } from "./featureFlags";

export interface CreateMessageData {
  content: string;
}

const toPage = (data: { messages: Message[]; hasMore: boolean }): MessagePage => ({
  messages: data.messages.map(normalizeMessage),
  hasMore: data.hasMore,
});

export const getMessages = async (roomId: string, before?: string, size = 30): Promise<MessagePage> => {
  if (!flags.messagePagination) {
    const all = [...(await legacyAllMessages(roomId, !before))].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    const end = before ? all.findIndex((m) => m.id === before) : all.length;
    const older = end < 0 ? [] : all.slice(0, end);
    return {
      messages: older.slice(-size).reverse(),
      hasMore: older.length > size,
    };
  }
  const res = await api.get(`/rooms/${roomId}/messages`, { params: { before, size } });
  return toPage(res.data);
};

export const createMessage = async (roomId: string, data: CreateMessageData): Promise<Message> => {
  const res = await api.post(`/rooms/${roomId}/messages`, data);
  const message = normalizeMessage(res.data);
  legacyAddMessage(message);
  return message;
};

export const sendAttachment = async (roomId: string, file: File, caption: string): Promise<Message> => {
  if (!flags.attachments) {
    await wait();
    return normalizeMessage({
      id: crypto.randomUUID(),
      content: caption,
      createdAt: new Date().toISOString(),
      sender: useUserStore.getState().user as User,
      roomId,
      attachmentUrl: URL.createObjectURL(file),
      attachmentName: file.name,
      attachmentType: file.type || "application/octet-stream",
      attachmentSize: file.size,
    });
  }
  const form = new FormData();
  form.append("file", file);
  form.append("content", caption);
  const res = await api.post(`/rooms/${roomId}/messages/attachments`, form);
  return normalizeMessage(res.data);
};

const findLocal = (roomId: string, messageId: string) =>
  useRoomStore
    .getState()
    .rooms.find((r) => r.id === roomId)
    ?.messages.find((m) => m.id === messageId);

export const editMessage = async (roomId: string, messageId: string, content: string): Promise<Message> => {
  if (!flags.messageEdit) {
    await wait();
    const current = findLocal(roomId, messageId) as Message;
    const edited = { ...current, content, edited: true, editedAt: new Date().toISOString() };
    legacyPatchMessage(edited);
    return edited;
  }
  const res = await api.patch(`/rooms/${roomId}/messages/${messageId}`, { content });
  return normalizeMessage(res.data);
};

export const deleteMessage = async (roomId: string, messageId: string): Promise<Message> => {
  if (!flags.messageEdit) {
    await wait();
    const current = findLocal(roomId, messageId) as Message;
    const removed = {
      ...current,
      content: "",
      deleted: true,
      attachmentUrl: null,
      attachmentName: null,
      attachmentType: null,
      attachmentSize: null,
    };
    legacyPatchMessage(removed);
    return removed;
  }
  const res = await api.delete(`/rooms/${roomId}/messages/${messageId}`);
  return normalizeMessage(res.data);
};

export const markRead = async (roomId: string): Promise<void> => {
  if (!flags.readReceipts) return;
  await api.post(`/rooms/${roomId}/read`);
};

export const markDelivered = async (roomId: string): Promise<void> => {
  if (!flags.readReceipts) return;
  await api.post(`/rooms/${roomId}/delivered`);
};

export const markAllDelivered = async (): Promise<void> => {
  if (!flags.readReceipts) return;
  await api.post("/rooms/delivered");
};

const matches = (m: Message, q: string) => !m.deleted && m.content.toLowerCase().includes(q.trim().toLowerCase());

export const searchRoomMessages = async (roomId: string, q: string, before?: string, size = 20): Promise<MessagePage> => {
  if (!flags.searchMessages) {
    const all = await legacyAllMessages(roomId, true);
    const found = all
      .filter((m) => matches(m, q))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { messages: found.slice(0, size), hasMore: found.length > size };
  }
  const res = await api.get(`/rooms/${roomId}/messages/search`, { params: { q, before, size } });
  return toPage(res.data);
};

export const searchAllMessages = async (q: string, before?: string, size = 20): Promise<MessageSearchPage> => {
  if (!flags.searchMessages) {
    const rooms = useRoomStore.getState().rooms;
    const hits: MessageSearchHit[] = [];
    for (const room of rooms) {
      try {
        const all = await legacyAllMessages(room.id, false);
        all.filter((m) => matches(m, q)).forEach((message) =>
          hits.push({ message, roomId: room.id, roomDisplayName: room.displayName }),
        );
      } catch {
        continue;
      }
    }
    hits.sort((a, b) => new Date(b.message.createdAt).getTime() - new Date(a.message.createdAt).getTime());
    return { hits: hits.slice(0, size), hasMore: hits.length > size };
  }
  const res = await api.get("/messages/search", { params: { q, before, size } });
  return {
    hits: res.data.hits.map((h: MessageSearchHit) => ({ ...h, message: normalizeMessage(h.message) })),
    hasMore: res.data.hasMore,
  };
};
