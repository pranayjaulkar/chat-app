package com.example.demo.dto;

import com.example.demo.model.Message;

import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
public class MessageResponse {
    private UUID id;
    private String content;
    private Instant createdAt;
    private UserResponse sender;
    private UUID roomId;

    public MessageResponse(Message message) {
        this.id = message.getId();
        this.content = message.getContent();
        this.createdAt = message.getCreatedAt();
        this.sender = new UserResponse(message.getSender());
        this.roomId = message.getRoom().getId();
    }
}
