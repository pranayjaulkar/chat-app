import type { Message } from "@/types/message";
import { api } from "./axiosInstance";
import type { PageResponse } from "@/types";

export interface CreateMessageData {
  content: string;
}

export const getMessages = async (roomId: string, page = 0, pageSize = 100): Promise<PageResponse<Message>> => {
  const res = await api.get(`/rooms/${roomId}/messages`, {
    params: { page, pageSize },
  });

  return res.data;
};

export const createMessage = async (roomId: string, data: CreateMessageData): Promise<Message> => {
  const res = await api.post(`/rooms/${roomId}/messages`, data);

  return res.data;
};
