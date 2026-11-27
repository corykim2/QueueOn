package com.corykim2.queueon.domain.reservation.controller;

import com.corykim2.queueon.domain.reservation.dto.ConfirmResult;
import com.corykim2.queueon.domain.reservation.dto.ErrorResponse;
import com.corykim2.queueon.domain.reservation.dto.HoldResult;
import com.corykim2.queueon.domain.reservation.dto.SeatLayoutResponse;
import com.corykim2.queueon.domain.reservation.service.ReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/schedules/{scheduleId}/seats")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    //RESV-01
    @GetMapping
    public SeatLayoutResponse getSeatLayout(@PathVariable Long scheduleId) {
        return reservationService.getSeatLayout(scheduleId);
    }

    //RESV-02
    @PostMapping("/{seatNumber}/hold")
    public ResponseEntity<?> holdSeat(
            @PathVariable Long scheduleId,
            @PathVariable int seatNumber,
            @RequestHeader("X-User-Id") Long userId) {   // TODO: 로그인 도입 시 세션에서 (문서 8번)

        HoldResult result = reservationService.holdSeat(userId, scheduleId, seatNumber);

        return switch (result) {
            case HELD -> ResponseEntity.status(HttpStatus.CREATED).build();               // 201
            case SEAT_UNAVAILABLE -> ResponseEntity.status(HttpStatus.CONFLICT)           // 409
                    .body(new ErrorResponse("SEAT_UNAVAILABLE", "이미 선점된 좌석입니다."));
            case LIMIT_EXCEEDED -> ResponseEntity.status(HttpStatus.CONFLICT)             // 409
                    .body(new ErrorResponse("LIMIT_EXCEEDED", "1인 최대 구매 수를 초과했습니다."));
        };
    }

    //RESV-03 예매 확정
    @PostMapping("/{seatNumber}/confirm")
    public ResponseEntity<?> confirmSeat(
            @PathVariable Long scheduleId,
            @PathVariable int seatNumber,
            @RequestHeader("X-User-Id") Long userId
    ) {
        ConfirmResult result = reservationService.confirmSeat(userId, scheduleId, seatNumber);

        return switch (result) {
            case CONFIRMED -> ResponseEntity.status(HttpStatus.CREATED).build();          // 201
            case ALREADY_CONFIRMED -> ResponseEntity.ok().build();                        // 200
            case SEAT_UNAVAILABLE -> ResponseEntity.status(HttpStatus.CONFLICT)           // 409
                    .body(new ErrorResponse("SEAT_UNAVAILABLE", "선택 불가능한 좌석입니다."));
            case HOLD_EXPIRED -> ResponseEntity.status(HttpStatus.CONFLICT)               // 409
                    .body(new ErrorResponse("HOLD_EXPIRED", "선점이 만료되었습니다."));
        };
    }
}