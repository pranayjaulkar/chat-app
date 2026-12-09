package com.example.demo.model;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;

import org.hibernate.annotations.ColumnDefault;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@EntityListeners(AuditingEntityListener.class)
@Table(name = "room_participants")
@Getter
@Setter
@ToString
public class RoomParticipant {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id", nullable = false)
    @JsonBackReference
    private Room room;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonBackReference("user-participants")
    private User user;

    @NotNull
    @Column(nullable = false)
    @ColumnDefault("false")
    private Boolean isDeleted = false;

    @NotNull
    @Column(nullable = false)
    @ColumnDefault("false")
    private Boolean isArchived = false;

    @NotNull
    @Column(nullable = false)
    @ColumnDefault("CURRENT_TIMESTAMP")
    private Instant lastMessageReceivedAt;

    @CreatedDate
    @NotNull
    @Column(nullable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        if (this.lastMessageReceivedAt == null) {
            this.lastMessageReceivedAt = Instant.now();
        }
    }
}