package com.corykim2.queueon.domain.reservation;

import com.corykim2.queueon.domain.reservation.dto.HoldResult;
import com.corykim2.queueon.domain.reservation.service.ReservationService;
import com.corykim2.queueon.domain.schedule.repository.ScheduleRepository;
import com.corykim2.queueon.domain.show.entity.Show;
import com.corykim2.queueon.global.util.RedisKeys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
public class ReservationHoldLimitConcurrencyTest {

    @Autowired ReservationService reservationService;
    @Autowired ScheduleRepository scheduleRepository;
    @Autowired StringRedisTemplate redisTemplate;

    @Test
    void 같은_유저_서로_다른_좌석_동시_선점_한도까지만_성공() throws InterruptedException {
        // ── 준비 ──
        int threadCount = 10;          // 서로 다른 좌석 10개에 동시에
        Long userId = 1L;              // ← 실제 users id로
        Long scheduleId = 15L;         // ← 실제 schedules id로 (좌석 10개 이상인 회차)
        int firstSeat = 11;            // 11 ~ 20번 좌석 사용

        Show show = scheduleRepository.findWithShowById(scheduleId).orElseThrow().getShow();
        int limit = show.getMaxPerUser();   // 공연의 1인 한도 (예: 4)

        // 이전 실행 흔적 정리 (hold, blocked, 유저 인덱스)
        for (int i = 0; i < threadCount; i++) {
            redisTemplate.delete(RedisKeys.hold(scheduleId, firstSeat + i));
        }
        redisTemplate.delete(RedisKeys.blocked(scheduleId));
        redisTemplate.delete(RedisKeys.userSeats(show.getId(), userId));

        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);

        Map<HoldResult, AtomicInteger> results = new ConcurrentHashMap<>();
        AtomicInteger errorCount = new AtomicInteger(0);

        // ── 같은 유저가 서로 다른 좌석 10개를 동시에 선점 ──
        for (int i = 0; i < threadCount; i++) {
            int seatNumber = firstSeat + i;
            executor.submit(() -> {
                try {
                    startLatch.await();
                    HoldResult result = reservationService.holdSeat(userId, scheduleId, seatNumber);
                    results.computeIfAbsent(result, k -> new AtomicInteger()).incrementAndGet();
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                } catch (Exception e) {
                    errorCount.incrementAndGet();
                    e.printStackTrace();
                } finally {
                    doneLatch.countDown();
                }
            });
        }

        startLatch.countDown();
        doneLatch.await();
        executor.shutdown();

        // ── 검증 ──
        int held = results.getOrDefault(HoldResult.HELD, new AtomicInteger()).get();
        int exceeded = results.getOrDefault(HoldResult.LIMIT_EXCEEDED, new AtomicInteger()).get();
        System.out.println("한도: " + limit + ", 결과: " + results + ", 예외: " + errorCount.get());

        assertThat(errorCount.get()).isZero();
        assertThat(held).isEqualTo(limit);                          // 정확히 한도만큼만 성공
        assertThat(exceeded).isEqualTo(threadCount - limit);        // 나머지는 한도 초과
        assertThat(redisTemplate.opsForSet().size(RedisKeys.userSeats(show.getId(), userId)))
                .isEqualTo((long) limit);                           // 인덱스도 한도만큼
        assertThat(redisTemplate.opsForSet().size(RedisKeys.blocked(scheduleId)))
                .isEqualTo((long) limit);                           // 한도 초과 좌석은 blocked에 안 들어감
    }
}