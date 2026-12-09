import { MessageStatus, type Message } from "@/types/message";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const messageSort = (a: Message, b: Message): number =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

export const isMessageFailed = (m: Message) => m.status === MessageStatus.FAILED;
