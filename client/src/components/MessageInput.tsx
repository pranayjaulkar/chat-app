import { useTyping } from "@/hooks/useTyping";
import EmojiPicker, { Theme } from "emoji-picker-react";
import { Loader2, Paperclip, Send, Smile, X } from "lucide-react";
import { useRef, useState } from "react";
import { Input } from "./ui/input";

type Props = {
  roomId: string;
  disabled: boolean;
  isSending: boolean;
  onSend: (content: string, file: File | null) => Promise<boolean>;
};

export default function MessageInput({ roomId, disabled, isSending, onSend }: Props) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { notifyTyping, stopTyping } = useTyping(roomId);

  const addEmoji = (emoji: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + emoji + text.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if ((!content && !file) || isSending || disabled) return;

    stopTyping();
    const ok = await onSend(content, file);
    if (ok) {
      setText("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <form onSubmit={handleSubmit} className="shrink-0 p-3 md:p-4 border-t border-zinc-700 bg-zinc-800">
      {file && (
        <div className="max-w-5xl mx-auto mb-2 flex items-center gap-2 text-sm text-zinc-200 bg-zinc-700 rounded-md px-3 py-1.5 w-fit">
          <Paperclip className="size-4" />
          <span className="truncate max-w-60">{file.name}</span>
          <button type="button" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }}>
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-3 max-w-5xl mx-auto relative">
        {showEmoji && (
          <>
            <button type="button" className="fixed inset-0 z-10 cursor-default" onClick={() => setShowEmoji(false)} aria-label="Close emoji picker" />
            <div className="absolute bottom-full mb-2 left-0 z-20">
              <EmojiPicker theme={Theme.DARK} onEmojiClick={(data) => addEmoji(data.emoji)} height={380} width={320} />
            </div>
          </>
        )}

        <button type="button" onClick={() => setShowEmoji((v) => !v)} title="Emoji" className="text-zinc-400 hover:text-white">
          <Smile className="size-6" />
        </button>

        <button type="button" onClick={() => fileRef.current?.click()} title="Attach file" className="text-zinc-400 hover:text-white">
          <Paperclip className="size-5" />
        </button>
        <input ref={fileRef} type="file" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

        <Input
          ref={inputRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            notifyTyping();
          }}
          placeholder="Type a message..."
          disabled={disabled}
          className="flex-1 bg-zinc-700 border-zinc-600 text-white placeholder:text-zinc-400"
        />

        <button
          type="submit"
          disabled={(!text.trim() && !file) || isSending || disabled}
          className="size-10 shrink-0 flex items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          {isSending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
        </button>
      </div>
    </form>
  );
}
