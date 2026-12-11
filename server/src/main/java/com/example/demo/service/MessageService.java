package com.example.demo.service;

import com.example.demo.dto.ChatEventData;
import com.example.demo.dto.CreateMessageData;
import com.example.demo.dto.MessageResponse;
import com.example.demo.exception.ApiException;
import com.example.demo.model.Message;
import com.example.demo.model.Room;
import com.example.demo.model.RoomParticipant;
import com.example.demo.model.User;
import com.example.demo.repository.MessageRepository;
import com.example.demo.repository.RoomRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.Objects;
import java.util.UUID;

@Service
public class MessageService {
    private final MessageRepository messageRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public MessageService(MessageRepository messageRepository,
            RoomRepository roomRepository,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.messageRepository = messageRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public Page<MessageResponse> getMessages(Pageable pageable, UUID roomId, UUID userId) {
        Room room = roomRepository.findById(Objects.requireNonNull(roomId))
                .orElseThrow(() -> new ApiException("ROOM_NOT_FOUND", "Room not found with ID: " + roomId));

        boolean isParticipant = room.getParticipants().stream()
                .anyMatch(participant -> participant.getUser().getId().equals(userId));
        if (!isParticipant) {
            throw new ApiException("FORBIDDEN", HttpStatus.FORBIDDEN, "You are not a participant of this room");
        }

        return this.messageRepository.findAllByRoom(room, pageable).map(MessageResponse::new);
    }

    public MessageResponse createMessage(CreateMessageData messageData, UUID roomId, UUID userId) {
        if (messageData == null || messageData.getContent() == null || messageData.getContent().isBlank()) {
            throw new ApiException("MESSAGE_VALIDATION_ERROR", "Message content is required");
        }

        Room room = roomRepository.findById(Objects.requireNonNull(roomId))
                .orElseThrow(() -> new ApiException("ROOM_NOT_FOUND", "Room not found with ID: " + roomId));
        User sender = userRepository.findById(Objects.requireNonNull(userId))
                .orElseThrow(() -> new ApiException("USER_NOT_FOUND", "User not found with ID: " + userId));

        boolean isParticipant = room.getParticipants().stream()
                .anyMatch(participant -> participant.getUser().getId().equals(userId));
        if (!isParticipant) {
            throw new ApiException("FORBIDDEN", HttpStatus.FORBIDDEN, "You are not a participant of this room");
        }

        Message message = new Message();
        message.setContent(messageData.getContent().trim());
        message.setRoom(room);
        message.setSender(sender);

        MessageResponse response = new MessageResponse(messageRepository.save(message));

        // Broadcast this message to each participant's user level topic
        for (RoomParticipant participant : room.getParticipants()) {
            User recipient = participant.getUser();

            Integer unreadCount = Objects.isNull(participant.getLastMessageReceivedAt())
                    ? messageRepository.countByRoomIdAndSenderIdNot(room.getId(), sender.getId())
                    : messageRepository.countUnreadMessages(room.getId(), sender.getId(),
                            participant.getLastMessageReceivedAt());

            
            ChatEventData chatEvent = new ChatEventData();
            chatEvent.setEvent("message-received");
            chatEvent.setMessage(response);
            chatEvent.setUnreadCount(unreadCount);
            chatEvent.setRoomId(room.getId());

            if(participant.getIsDeleted() == true){
                participant.setIsDeleted(false);
                chatEvent.setIsDeleted(false);
            }

            messagingTemplate.convertAndSendToUser(
                    Objects.requireNonNull(recipient.getUsername()),
                    "/topic/chat-events",
                    chatEvent);
        }

        return response;
    }
}
