import { getMessages, sendMessage } from "@/api/messages";
import { useSocketStore } from "@/hooks/useSocketStore";
import { isErrorResponse } from "@/types";
import type { Message } from "@/types/message";
import type { Room } from "@/types/room";
import { GEN_ERROR_MESSAGE } from "@/utils/constants";
import { AxiosError } from "axios";
import { User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type Props = {
	room: Room | null;
	currentUserId?: string;
};

export default function ChatView({ room, currentUserId }: Props) {
	const stompClient = useSocketStore((state) => state.client);
	const [messages, setMessages] = useState<Message[]>([]);
	const [messageInput, setMessageInput] = useState("");
	const [isSending, setIsSending] = useState(false);

	const otherParticipant = room?.participants.find(
		(participant) => participant.id !== currentUserId,
	);
	const title =
		!room
			? "Select a chat"
			: room.type === "GROUP"
			? room.name
			: otherParticipant?.fullName || "Untitled chat";
      
	const subtitle = room
		? room.type === "GROUP"
			? `${room.participants.length} participants`
			: otherParticipant?.email || ""
		: "Choose a conversation from the left panel";

	const fetchMessages = async (roomId: string) => {
		try {
			const data = await getMessages(roomId, 0, 100);
			setMessages(data.content);
		} catch (error) {
			if (
				error instanceof AxiosError &&
				isErrorResponse(error.response?.data)
			) {
				toast.error(error.response.data.message);
				return;
			}
			toast.error(GEN_ERROR_MESSAGE);
		}
	};

	useEffect(() => {
		if (!room?.id) {
			setMessages([]);
			setMessageInput("");
			return;
		}

		fetchMessages(room.id);
	}, [room?.id]);

	useEffect(() => {
		if (!stompClient || !room?.id) return;

		let subscription: { unsubscribe: () => void } | null = null;
		let waitForConnectionTimer: number | null = null;
		const topic = `/topic/rooms/${room.id}/messages`;

		const subscribeToTopic = () => {
			subscription = stompClient.subscribe(topic, (frame) => {
				const incoming = JSON.parse(frame.body) as Message;
				setMessages((prev) => {
					if (prev.some((msg) => msg.id === incoming.id)) return prev;
					return [...prev, incoming];
				});
			});
		};

		if (stompClient.connected) {
			subscribeToTopic();
		} else {
			waitForConnectionTimer = window.setInterval(() => {
				if (!stompClient.connected || subscription) return;
				subscribeToTopic();
				if (waitForConnectionTimer) {
					window.clearInterval(waitForConnectionTimer);
					waitForConnectionTimer = null;
				}
			}, 300);
		}

		return () => {
			if (waitForConnectionTimer) {
				window.clearInterval(waitForConnectionTimer);
			}
			if (subscription) {
				subscription.unsubscribe();
			}
		};
	}, [stompClient, room?.id]);

	const sortedMessages = useMemo(
		() =>
			[...messages].sort(
				(a, b) =>
					new Date(a.createdAt).getTime() -
					new Date(b.createdAt).getTime(),
			),
		[messages],
	);

	const handleSend = async () => {
		if (!room?.id || !messageInput.trim() || isSending) return;

		setIsSending(true);
		try {
			await sendMessage(room.id, messageInput.trim());
			setMessageInput("");
		} catch (error) {
			if (
				error instanceof AxiosError &&
				isErrorResponse(error.response?.data)
			) {
				toast.error(error.response.data.message);
				return;
			}
			toast.error(GEN_ERROR_MESSAGE);
		} finally {
			setIsSending(false);
		}
	};

	return (
		<div className="flex flex-col flex-grow bg-zinc-800">
			<div className="flex items-center py-2 px-4">
				<div className="flex items-center space-x-4">
					<div className="size-10 bg-zinc-600 text-white rounded-full flex items-center justify-center">
						<User />
					</div>
					<div className="flex flex-col">
						<h3 className="text-white">{title}</h3>
						<p className="text-gray-400 text-sm">{subtitle}</p>
					</div>
				</div>
			</div>

			<div className="w-full h-full flex-1 bg-zinc-900 p-4 overflow-y-auto space-y-2">
				{sortedMessages.map((message) => {
					const isOwn = message.sender.id === currentUserId;
					return (
						<div
							key={message.id}
							className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
						>
							<div
								className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${isOwn ? "bg-blue-600 text-white" : "bg-zinc-700 text-gray-100"}`}
							>
								<p>{message.content}</p>
								<p
									className={`text-[10px] mt-1 ${isOwn ? "text-blue-100" : "text-gray-300"}`}
								>
									{isOwn ? "You" : message.sender.fullName} •{" "}
									{new Date(
										message.createdAt,
									).toLocaleTimeString()}
								</p>
							</div>
						</div>
					);
				})}
			</div>

			<div className="border-t border-zinc-700 bg-zinc-900 p-3 flex gap-2">
				<input
					value={messageInput}
					onChange={(e) => setMessageInput(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") {
							e.preventDefault();
							handleSend();
						}
					}}
					disabled={!room || isSending}
					className="flex-1 bg-zinc-700 text-white rounded px-3 py-2 text-sm outline-none"
					placeholder={
						room
							? "Type a message"
							: "Select a chat to send messages"
					}
				/>
				<button
					type="button"
					onClick={handleSend}
					disabled={!room || isSending || !messageInput.trim()}
					className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
				>
					Send
				</button>
			</div>
		</div>
	);
}
