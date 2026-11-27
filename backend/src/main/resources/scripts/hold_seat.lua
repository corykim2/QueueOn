-- hold_seat.lua (RESV-02: 좌석 선점 + 1인 한도 검사)
-- KEYS[1] = hold 키        (hold:{scheduleId}:{seatNo})
-- KEYS[2] = blocked 키     (blocked:{scheduleId})
-- KEYS[3] = 유저 좌석 인덱스 (userSeats:{showId}:{userId})  ← 역방향 인덱스
-- ARGV[1] = userId
-- ARGV[2] = 좌석번호
-- ARGV[3] = TTL(초)
-- ARGV[4] = 1인 최대 구매 수 (Show.maxPerUser, Java에서 MySQL 조회 후 전달)
-- ARGV[5] = 인덱스 항목 ("{scheduleId}:{seatNo}")
--
-- 반환: 1 = 선점 성공 / 0 = 이미 선점·판매된 좌석 / -1 = 1인 한도 초과
-- Lua 전체가 원자적으로 실행되므로 "세기 → 잡기 → 늘리기" 사이에 다른 요청이 못 끼어듦

-- 1. 한도 검사: 이 공연에서 이미 가진 좌석(선점+확정) 수
--    (좌석을 건드리기 전에 먼저 → 한도 초과면 아무것도 안 바꿈)
if redis.call('SCARD', KEYS[3]) >= tonumber(ARGV[4]) then
    return -1
end

-- 2. hold에 없을 때만 저장 (NX), 만료 시간 지정 (EX)
local result = redis.call('SET', KEYS[1], ARGV[1], 'NX', 'EX', ARGV[3])

-- 3. 성공/실패와 상관없이 blocked에 좌석 추가 (이미 잡힌 좌석이면 blocked 보장)
redis.call('SADD', KEYS[2], ARGV[2])

if not result then
    return 0   -- 이미 선점·판매됨 (인덱스는 안 건드림)
end

-- 4. 선점 성공 → 내 인덱스에 추가 (hold와 같은 스크립트 안이라 둘이 어긋나지 않음)
redis.call('SADD', KEYS[3], ARGV[5])
return 1