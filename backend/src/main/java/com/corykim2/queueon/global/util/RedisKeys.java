package com.corykim2.queueon.global.util;


// key 생성은 한곳에 모으기
public class RedisKeys {
    public static final String CONFIRMED = "CONFIRMED";
    private RedisKeys() {} // 인스턴스 못 만들게 (유틸 클래스)

    //RESV-01
    public static String blocked(Long scheduleId) {
        return "blocked:" + scheduleId;
    }

    //RESV-02
    public static String hold(Long scheduleId, int seatNumber) {
        return "hold:" + scheduleId + ":" + seatNumber;
    }

    //RESV-02 역방향 인덱스: 유저가 이 공연에서 가진 좌석들 (선점+확정)
    // 항목 형식은 userSeatMember() 참고
    public static String userSeats(Long showId, Long userId) {
        return "userSeats:" + showId + ":" + userId;
    }

    //RESV-02 인덱스 항목: "{scheduleId}:{seatNo}" (공연 단위라 회차까지 구분)
    public static String userSeatMember(Long scheduleId, int seatNumber) {
        return scheduleId + ":" + seatNumber;
    }
    //QUEUE-01
    public static String queue(Long scheduleId) {
        return "queue:" + scheduleId;
    }
    //QUEUE-01
    public static String queueSeq(Long scheduleId) {
        return "queue:" + scheduleId + ":seq";
    }
}
