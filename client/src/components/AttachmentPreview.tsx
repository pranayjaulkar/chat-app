import { fileUrl, formatSize, isImage } from "@/lib/files";
import type { Message } from "@/types/message";
import { Download, FileText } from "lucide-react";

type Props = {
  message: Message;
  onLoad?: () => void;
};

export default function AttachmentPreview({ message, onLoad }: Props) {
  if (!message.attachmentUrl) return null;
  const url = fileUrl(message.attachmentUrl);

  if (isImage(message.attachmentType)) {
    return (
      <a href={url} target="_blank" rel="noreferrer">
        <img
          src={url}
          alt={message.attachmentName ?? "image"}
          onLoad={onLoad}
          className="max-w-full max-h-64 rounded-lg mb-1 object-cover"
        />
      </a>
    );
  }

  return (
    <a
      href={url}
      download={message.attachmentName ?? undefined}
      className="flex items-center gap-2 bg-black/20 rounded-lg px-3 py-2 mb-1 hover:bg-black/30"
    >
      <FileText className="size-5 shrink-0" />
      <div className="min-w-0">
        <p className="text-sm truncate">{message.attachmentName}</p>
        <p className="text-[10px] opacity-70">{formatSize(message.attachmentSize)}</p>
      </div>
      <Download className="size-4 shrink-0" />
    </a>
  );
}
