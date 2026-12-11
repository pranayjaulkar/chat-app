package com.example.demo.dto;

import java.util.UUID;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatEventData {

    private String event;
    private MessageResponse message;
    private UUID roomId;
    private Integer unreadCount;
    private Boolean isDeleted;

}
