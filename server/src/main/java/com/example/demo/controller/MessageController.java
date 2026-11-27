package com.example.demo.controller;

import com.example.demo.dto.CreateMessageData;
import com.example.demo.dto.MessageResponse;
import com.example.demo.service.CustomUserDetails;
import com.example.demo.service.MessageService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/rooms/{roomId}/messages")
public class MessageController {
    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    // get message of a room
    @GetMapping
    public Page<MessageResponse> getMessages(
            @RequestParam(defaultValue = "0") Integer page,
            @RequestParam(defaultValue = "100") Integer pageSize,
            @PathVariable UUID roomId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Pageable pageable = PageRequest.of(page, pageSize, Sort.by("createdAt").ascending());
        return messageService.getMessages(pageable, roomId, userDetails.getUserId());
    }

    @PostMapping
    public MessageResponse createMessage(
            @PathVariable UUID roomId,
            @RequestBody CreateMessageData message,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return messageService.createMessage(message, roomId, userDetails.getUserId());
    }
}
