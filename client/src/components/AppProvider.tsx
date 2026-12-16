import { getUser } from "@/api/user";
import { useSocketStore } from "@/hooks/useSocketStore";
import { useUserStore } from "@/hooks/useUserStore";
import { initStompClient, whenConnected } from "@/lib/stomp";
import { markAllDelivered, markDelivered } from "@/api/message";
import { normalizeMessage, normalizeRoom } from "@/lib/normalize";
import { usePresenceStore } from "@/hooks/usePresenceStore";
import { handleError } from "@/utils/lib";
import { AxiosError } from "axios";
import { useEffect, useState } from "react";
import Spinner from "./Spinner";
import { useNavigate } from "react-router";
import type { StompSubscription } from "@stomp/stompjs";
import { ChatEventType, type ChatEvent } from "@/types/ChatEvent";
import { useRoomStore } from "@/hooks/useRoomsStore";

type Props = {
  children: React.ReactNode;
};

export default function AppProvider({ children }: Props) {
  const [loading, setLoading] = useState(true);
  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);
  const setSocketClient = useSocketStore((state) => state.setClient);
  const socketClient = useSocketStore((state) => state.client);
  const setPresence = usePresenceStore((state) => state.setPresence);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const user = await getUser();
        if (!user) throw new Error("User data missing");
        setUser(user);
      } catch (error) {
        if (error instanceof AxiosError) {
          if (error?.response?.data?.errorCode === "USER_ALREADY_EXISTS") {
            //
          }
          if (error?.response?.status && [404, 403, 401].includes(error?.response?.status)) {
            console.log("navigating to login page");
            navigate("/auth?login=true");
          }
        } else {
          handleError(error as Error);
        }
        console.error("error: ", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setSocketClient(null);
      return;
    }

    const client = initStompClient();
    setSocketClient(client);

    return () => {
      client.deactivate();
      setSocketClient(null);
    };
  }, [user?.id, setSocketClient]);

  useEffect(() => {
    if (!socketClient) return;

    let subscription: StompSubscription | undefined;

    const handleEvent = (chatEvent: ChatEvent) => {
      const store = useRoomStore.getState();
      const myId = useUserStore.getState().user?.id;

      switch (chatEvent.event) {
        case ChatEventType.MESSAGE_RECEIVED: {
          if (!chatEvent.message?.id || chatEvent.message.content === undefined) return;
          const message = normalizeMessage(chatEvent.message);
          const known = store.rooms.some((r) => r.id === message.roomId);
          if (!known && chatEvent.room) store.upsertRoom(normalizeRoom(chatEvent.room));
          else if (!known) store.fetchRooms();
          store.addMessage(message, chatEvent.unreadCount);
          if (message.sender.id !== myId && store.selectedRoomId !== message.roomId) {
            markDelivered(message.roomId).catch(() => {});
          }
          break;
        }
        case ChatEventType.MESSAGE_UPDATED:
        case ChatEventType.MESSAGE_DELETED:
          if (chatEvent.message) store.replaceMessage(normalizeMessage(chatEvent.message));
          break;
        case ChatEventType.MESSAGE_STATUS:
          if (chatEvent.roomId && chatEvent.status && chatEvent.upTo) {
            store.applyStatus(chatEvent.roomId, chatEvent.status, chatEvent.upTo);
          }
          break;
        case ChatEventType.ROOM_UPSERTED:
          if (chatEvent.room) store.upsertRoom(normalizeRoom(chatEvent.room));
          break;
        case ChatEventType.ROOM_REMOVED:
          if (chatEvent.roomId) store.removeRoom(chatEvent.roomId);
          break;
        case ChatEventType.PRESENCE:
          if (chatEvent.userId) setPresence(chatEvent.userId, !!chatEvent.online, chatEvent.lastSeenAt ?? null);
          break;
      }
    };

    const subscribe = () => {
      subscription?.unsubscribe();
      subscription = socketClient.subscribe("/user/topic/chat-events", (frame) => {
        try {
          handleEvent(JSON.parse(frame.body));
        } catch (error) {
          console.error("Invalid WebSocket message:", error);
        }
      });
      markAllDelivered().catch(() => {});
    };

    const stopListening = whenConnected(socketClient, subscribe);

    return () => {
      stopListening();
      subscription?.unsubscribe();
    };
  }, [socketClient, setPresence]);

  if (loading) return <Spinner />;
  return <>{children}</>;
}
