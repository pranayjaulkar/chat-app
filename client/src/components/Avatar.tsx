import { fileUrl } from "@/lib/files";
import { User, Users } from "lucide-react";

type Props = {
  src?: string | null;
  name?: string;
  size?: number;
  group?: boolean;
  online?: boolean;
};

export default function Avatar({ src, name, size = 40, group = false, online = false }: Props) {
  const style = { width: size, height: size };

  return (
    <div className="relative shrink-0" style={style}>
      {src ? (
        <img src={fileUrl(src)} alt={name ?? "avatar"} style={style} className="rounded-full object-cover bg-zinc-600" />
      ) : (
        <div style={style} className="rounded-full bg-zinc-600 flex items-center justify-center text-white">
          {group ? (
            <Users style={{ width: size * 0.55, height: size * 0.55 }} />
          ) : name ? (
            <span style={{ fontSize: size * 0.4 }} className="font-semibold uppercase">
              {name.trim().charAt(0)}
            </span>
          ) : (
            <User style={{ width: size * 0.55, height: size * 0.55 }} />
          )}
        </div>
      )}
      {online && <span className="absolute bottom-0 right-0 size-3 rounded-full bg-green-500 border-2 border-zinc-800" />}
    </div>
  );
}
