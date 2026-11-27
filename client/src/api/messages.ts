import type { PageResponse } from "@/types";
import type { Message } from "@/types/message";
import { api } from "./axiosInstance";

export const getMessages = async (roomId: string, page = 0, pageSize = 100) => {
  const res = await api.get<PageResponse<Message>>(`/rooms/${roomId}/messages`, {
    params: { page, pageSize },
  });
  return res.data;
};

export const sendMessage = async (roomId: string, content: string) => {
  const res = await api.post<Message>(`/rooms/${roomId}/messages`, { content });
  return res.data;
};
