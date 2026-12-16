package com.example.demo.service;

import com.example.demo.common.RoomData;
import com.example.demo.dto.CreateRoomData;
import com.example.demo.dto.RoomResponse;
import com.example.demo.dto.UpdateRoomData;
import com.example.demo.exception.ApiException;
import com.example.demo.model.Room;
import com.example.demo.model.RoomParticipant;
import com.example.demo.model.RoomType;
import com.example.demo.model.User;
import com.example.demo.repository.RoomParticipantRepository;
import com.example.demo.repository.RoomRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
// import org.slf4j.Logger;
// import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class RoomService {
    private final RoomRepository roomRepository;
    private final RoomParticipantRepository roomParticipantRepository;
    private final UserRepository userRepository;
    // private static final Logger logger =
    // LoggerFactory.getLogger(RoomService.class);

    public RoomService(RoomRepository roomRepository, UserRepository userRepository,
            RoomParticipantRepository roomParticipantRepository) {
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.roomParticipantRepository = roomParticipantRepository;
    }

    public List<String> validateRoom(RoomData room) {
        List<String> errors = new ArrayList<>();

        if (room == null) {
            errors.add("room data is required");
            return errors;
        }

        if (room.getName() == null || room.getName().isBlank())
            errors.add("'name' is required");

        if (room.getType() == null
                || !EnumSet.allOf(RoomType.class).stream().map(type -> type.name()).toList()
                        .contains(room.getType().name()))
            errors.add("'type' is required");

        if (room.getParticipants() == null || room.getParticipants().isEmpty())
            errors.add("'participants' is required");

        return errors;
    }

    public Page<RoomResponse> getRoomsByUser(UUID userId, Pageable pageable) {
        if (userId == null)
            throw new ApiException("USER_ID_REQ", HttpStatus.BAD_REQUEST, "User ID is required");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("USER_NOT_FOUND", "user not found with ID: " + userId));
        return roomRepository.findRoomsByUser(user, pageable).map(RoomResponse::new);
    }

    public RoomResponse createRoom(CreateRoomData roomData, UUID userId) {
        List<String> errors = validateRoom(roomData);
        if (!errors.isEmpty())
            throw new ApiException("ROOM_VALIDATION_ERROR", errors.toString());
        Room room = new Room();
        room.setName(roomData.getName());
        room.setType(roomData.getType());
        room.setCreatedBy(userId);
        Set<RoomParticipant> participants = new HashSet<>();
        Set<UUID> participantIds = new HashSet<>(roomData.getParticipants());
        participantIds.add(userId);

        for (UUID participantId : roomData.getParticipants()) {
            User user = userRepository.findById(Objects.requireNonNull(participantId)).orElseThrow(
                    () -> new ApiException("USER_NOT_FOUND", "user not found with ID: " + userId.toString()));
            RoomParticipant participant = new RoomParticipant();
            participant.setUser(user);
            participant.setRoom(room);
            participant.setIsArchived(false);
            participant.setIsDeleted(false);
            participants.add(participant);
        }

        room.setParticipants(participants);

        return new RoomResponse(roomRepository.save(room));
    }

    public RoomResponse updateRoom(UpdateRoomData roomData, UUID roomId) {

        List<String> errors = validateRoom(roomData);
        if (!errors.isEmpty())
            throw new ApiException("ROOM_VALIDATION_ERROR", errors.toString());

        Room room = roomRepository.findById(Objects.requireNonNull(roomId))
                .orElseThrow(() -> new ApiException("ROOM_NOT_FOUND", "Room not found with ID: " + roomId));

        room.setName(roomData.getName());
        room.setType(roomData.getType());

        Set<UUID> newParticipantIds = new HashSet<>(roomData.getParticipants());
        Set<UUID> existingParticipantIds = new HashSet<>();

        for (RoomParticipant rp : room.getParticipants()) {
            existingParticipantIds.add(rp.getUser().getId());
        }

        Set<UUID> toAdd = new HashSet<>(newParticipantIds);
        toAdd.removeAll(existingParticipantIds);

        Set<UUID> toRemove = new HashSet<>(existingParticipantIds);
        toRemove.removeAll(newParticipantIds);

        if (!toRemove.isEmpty()) {
            room.getParticipants().removeIf(rp -> toRemove.contains(rp.getUser().getId()));
        }

        if (!toAdd.isEmpty()) {
            List<User> newUsers = userRepository.findAllById(toAdd);

            if (newUsers.size() != toAdd.size()) {
                throw new ApiException("USER_NOT_FOUND", "Some participant IDs were not found in database");
            }

            for (User user : newUsers) {
                RoomParticipant participant = new RoomParticipant();
                participant.setUser(user);
                participant.setRoom(room);
                room.getParticipants().add(participant);
            }
        }

        Room updatedRoom = roomRepository.save(room);
        return new RoomResponse(updatedRoom);
    }

    // Mark the room as deleted for the requested user
    public void deleteRoom(UUID roomId, UUID userId) {
        Room room = roomRepository.findById(Objects.requireNonNull(roomId))
                .orElseThrow(() -> new ApiException("ROOM_NOT_FOUND", "Room not found with ID: " + roomId));

        if (!room.getCreatedBy().equals(userId)) {
            throw new ApiException("FORBIDDEN", HttpStatus.FORBIDDEN, "You are not allowed to delete this room");
        }

        Boolean isAllDeleted = room.getParticipants().stream().filter(p -> !p.getUser().getId().equals(userId))
                .allMatch(p -> p.getIsDeleted());

        if (isAllDeleted) {
            roomRepository.deleteById(roomId);
        } else {
            RoomParticipant userParticipant = room.getParticipants().stream()
                    .filter(p -> p.getUser().getId().equals(userId)).findFirst()
                    .orElseThrow(() -> new ApiException("ROOM_NOT_A_MEMBER", HttpStatus.UNAUTHORIZED,
                            "You are not a member of this room"));

            userParticipant.setIsDeleted(true);
            roomParticipantRepository.save(userParticipant);
        }
    }

    // Mark the room as archived for the requested user
    public void archiveRoom(UUID roomId, UUID userId) {
        Room room = roomRepository.findById(Objects.requireNonNull(roomId))
                .orElseThrow(() -> new ApiException("ROOM_NOT_FOUND", "Room not found with ID: " + roomId));

        if (!room.getCreatedBy().equals(userId)) {
            throw new ApiException("FORBIDDEN", HttpStatus.FORBIDDEN, "You are not allowed to archive this room");
        }

        RoomParticipant userParticipant = room.getParticipants().stream()
                .filter(p -> p.getUser().getId().equals(userId)).findFirst()
                .orElseThrow(() -> new ApiException("USER_NOT_A_MEMBER", HttpStatus.UNAUTHORIZED,
                        "You are not a member of this room"));

        userParticipant.setIsArchived(true);
        roomParticipantRepository.save(userParticipant);
    }
}
