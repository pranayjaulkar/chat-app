import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useUserStore } from "@/hooks/useUserStore";
import toast from "react-hot-toast";
import { AxiosError } from "axios";
import { isErrorResponse } from "@/types/";
import { GEN_ERROR_MESSAGE } from "@/utils/constants";
import { useRoomStore } from "@/hooks/useRoomsStore";
import type { Room } from "@/types/room";
import { createRoom, updateRoom } from "@/api/rooms";

type Props = {
	roomToEdit: Room | null;
	onClose: () => void;
};

export default function NewChatModal({ roomToEdit, onClose }: Props) {
	const user = useUserStore((state) => state.user);
	const { upsertRoom, setSelectedRoomId } = useRoomStore();

	const [participantId, setParticipantId] = useState("");
	const [chatName, setChatName] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const isEditMode = !!roomToEdit;

	useEffect(() => {
		if (!roomToEdit || !user?.id) return;

		const editableParticipant = roomToEdit.participants.find(
			(participant) => participant.id !== user.id,
		);
		setParticipantId(editableParticipant?.id || "");
		setChatName(roomToEdit.name || "");
	}, [roomToEdit, user?.id]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!user?.id) {
			toast.error("User ID is missing");
			return;
		}
		if (!participantId.trim()) {
			toast.error("Participant ID is required");
			return;
		}
		if (!chatName.trim()) {
			toast.error("Chat name is required");
			return;
		}

		setIsSubmitting(true);

		try {
			const payload = {
				name: chatName.trim(),
				type: "DIRECT" as const,
				participants: [participantId.trim()],
			};

			const room =
				isEditMode && roomToEdit
					? await updateRoom(roomToEdit.id, payload)
					: await createRoom(payload);

			upsertRoom(room);
			setSelectedRoomId(room.id);
			toast.success(isEditMode ? "Chat updated" : "Chat created");
			onClose();
		} catch (error) {
			if (
				error instanceof AxiosError &&
				isErrorResponse(error.response?.data)
			) {
				if (error.response.data.errorCode !== "UNKNOWN_ERROR") {
					toast.error(error.response.data.message);
					return;
				}
			}
			toast.error(GEN_ERROR_MESSAGE);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="fixed top-0 left-0 w-screen h-screen flex items-center justify-center z-50 bg-[rgba(0,0,0,0.4)]">
			<div className="text-white p-4 w-96 rounded-lg border border-gray-700 bg-zinc-800">
				<form
					className="flex flex-col space-y-4"
					onSubmit={handleSubmit}
				>
					<div className="flex flex-col space-y-2">
						<h3 className="text-lg">Participant ID</h3>
						<Input
							type="text"
							value={participantId}
							onChange={(e) => setParticipantId(e.target.value)}
						/>
					</div>
					<div className="flex flex-col space-y-2">
						<label>Chat name</label>
						<Input
							type="text"
							value={chatName}
							onChange={(e) => setChatName(e.target.value)}
						/>
					</div>
					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="secondary"
							className="cursor-pointer"
							onClick={onClose}
							disabled={isSubmitting}
						>
							Cancel
						</Button>
						<Button
							className="cursor-pointer"
							type="submit"
							disabled={isSubmitting}
						>
							{isSubmitting
								? "Saving..."
								: isEditMode
									? "Update Chat"
									: "Create Chat"}
						</Button>
					</div>
				</form>
			</div>
		</div>
	);
}
