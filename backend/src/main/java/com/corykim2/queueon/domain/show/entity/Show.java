package com.corykim2.queueon.domain.show.entity;

import com.corykim2.queueon.domain.schedule.entity.Schedule;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static lombok.AccessLevel.PRIVATE;
import static lombok.AccessLevel.PROTECTED;

@Entity
@Table(name = "shows")
@Getter
@NoArgsConstructor(access = PROTECTED)
@AllArgsConstructor(access = PRIVATE)
@Builder
public class Show {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)  // 자동 증가
    private Long id;

    @Column(nullable = false, length = 50)
    private String name;                    // 공연 이름

    @Column(nullable = false)
    private int seatCount;                   // 좌석 수

    @Column(nullable = false)
    private LocalDateTime bookingOpenAt;     // 예매 오픈 시간

    @Column(nullable = false)
    private int maxPerUser;                  // 1인 최대 구매(선점+확정) 수

    @Builder.Default
    @Column(nullable = false)
    private boolean isBookable = true;       // 예매 가능 플래그 (기본 true, 관리자가 긴급상황에 false로 변경)

    @Builder.Default
    @Column(nullable = false)
    private boolean isDeleted = false;       // 삭제 표시 (기본 false)

    @Column(nullable = false)
    private LocalDateTime createdAt;         // 생성일

    @Column(nullable = false)
    private LocalDateTime updatedAt;         // 수정일

    @Builder.Default
    @OneToMany(mappedBy = "show")
    private List<Schedule> schedules = new ArrayList<>();   // 빌더로 만들어도 빈 리스트 (null 방지)

    public void update(String name, int seatCount, LocalDateTime bookingOpenAt, int maxPerUser) {
        this.name = name;
        this.seatCount = seatCount;
        this.bookingOpenAt = bookingOpenAt;
        this.maxPerUser = maxPerUser;
        this.updatedAt = LocalDateTime.now();   // 수정일 갱신
    }

    public void softDelete() {
        this.isDeleted = true;
        this.updatedAt = LocalDateTime.now();
    }
}