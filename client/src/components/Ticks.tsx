import { MessageStatus, type Message } from "@/types/message";
import { Check, CheckCheck } from "lucide-react";

export default function Ticks({ message }: { message: Message }) {
  if (message.status === MessageStatus.SENDING) return <span className="text-[10px] opacity-70">Sending...</span>;
  if (message.status === MessageStatus.FAILED) return <span className="text-[10px]">failed</span>;
  if (message.deliveryStatus === "SENT") return <Check className="size-3.5 opacity-70" />;
  if (message.deliveryStatus === "DELIVERED") return <CheckCheck className="size-3.5 opacity-70" />;
  return <CheckCheck className="size-3.5 text-sky-300" />;
}
