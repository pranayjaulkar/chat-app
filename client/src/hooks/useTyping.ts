import { flags } from "@/api/featureFlags";
import { useSocketStore } from "@/hooks/useSocketStore";
import { usePresenceStore } from "@/hooks/usePresenceStore";
import { whenConnected } from "@/lib/stomp";
import { useUserStore } from "@/hooks/useUserStore";
import type { TypingEvent, TypingRequest } from "@/types/ChatEvent";
import { useCallback, useEffect, useRef } from "react";

export const useTyping = (roomId: string | null) => {
  const client = useSocketStore((state) => state.client);
  const setTyping = usePresenceStore((state) => state.setTyping);
  const lastSent = useRef(0);
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!flags.presence || !client || !roomId) return;

    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    let subscription: { unsubscribe: () => void } | undefined;

    const subscribe = () => {
      subscription = client.subscribe(`/topic/room.${roomId}.typing`, (frame) => {
        const event: TypingEvent = JSON.parse(frame.body);
        if (event.userId === useUserStore.getState().user?.id) return;
        setTyping(roomId, event.userId, event.fullName, event.typing);
        clearTimeout(timers.get(event.userId));
        if (event.typing) {
          timers.set(
            event.userId,
            setTimeout(() => setTyping(roomId, event.userId, event.fullName, false), 4000),
          );
        }
      });
    };

    const stopListening = whenConnected(client, subscribe);

    return () => {
      stopListening();
      subscription?.unsubscribe();
      timers.forEach(clearTimeout);
    };
  }, [client, roomId, setTyping]);

  const publish = useCallback(
    (typing: boolean) => {
      if (!flags.presence || !client?.connected || !roomId) return;
      const body: TypingRequest = { roomId, typing };
      client.publish({ destination: "/app/typing", body: JSON.stringify(body) });
    },
    [client, roomId],
  );

  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastSent.current > 2000) {
      lastSent.current = now;
      publish(true);
    }
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => publish(false), 2500);
  }, [publish]);

  const stopTyping = useCallback(() => {
    clearTimeout(stopTimer.current);
    lastSent.current = 0;
    publish(false);
  }, [publish]);

  return { notifyTyping, stopTyping };
};
