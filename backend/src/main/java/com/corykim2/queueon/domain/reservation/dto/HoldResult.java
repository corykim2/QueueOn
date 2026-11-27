package com.corykim2.queueon.domain.reservation.dto;

//RESV-02 선점 결과 (hold_seat.lua 반환값과 1:1)
public enum HoldResult {
    HELD,               // 201: 선점 성공          (Lua  1)
    SEAT_UNAVAILABLE,   // 409: 이미 선점·판매됨    (Lua  0)
    LIMIT_EXCEEDED      // 409: 1인 한도 초과       (Lua -1)
}