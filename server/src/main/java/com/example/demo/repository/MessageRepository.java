package com.example.demo.repository;

import com.example.demo.model.Message;
import com.example.demo.model.Room;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.UUID;

@Repository
public interface MessageRepository extends JpaRepository<Message, UUID> {
    Page<Message> findAllByRoom(Room room, Pageable pageable);

    Integer countByRoomIdAndSenderIdNot(UUID roomId, UUID recipientId);

    @Query("""
                SELECT COUNT(m) FROM Message m
                WHERE m.room.id = :roomId
                AND m.sender.id <> :senderId
                AND m.createdAt > :lastReadAt
            """)
    Integer countUnreadMessages(@Param("roomId") UUID roomId, @Param("senderId") UUID senderId,
            @Param("lastReadAt") Instant lastReadAt);
}
