import { getUser } from "@/api/user";
import { useSocketStore } from "@/hooks/useSocketStore";
import { useUserStore } from "@/hooks/useUserStore";
import { initStompClient } from "@/lib/stomp";
import { handleError } from "@/utils/lib";
import { AxiosError } from "axios";
import { useEffect, useState } from "react";
import Spinner from "./Spinner";
import { useNavigate } from "react-router";
import type { StompSubscription } from "@stomp/stompjs";
import type { ChatEvent } from "@/types/ChatEvent";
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
  const addMessage = useRoomStore((state) => state.addMessage);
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

    const subscribe = () => {
      subscription = socketClient.subscribe("/user/topic/chat-events", (frame) => {
        try {
          const chatEvent: ChatEvent = JSON.parse(frame.body);
          const receivedMessage = chatEvent.message;

          if (receivedMessage?.id && receivedMessage.content !== undefined) {
            addMessage(receivedMessage);
          }
        } catch (error) {
          console.error("Invalid WebSocket message:", error);
        }
      });
    };

    if (socketClient.connected) subscribe();
    socketClient.onConnect = subscribe;

    return () => {
      subscription?.unsubscribe();
    };
  }, [socketClient, addMessage]);

  if (loading) return <Spinner />;
  return <>{children}</>;
}
