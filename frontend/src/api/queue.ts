// 대기열 API (QUEUE-01, QUEUE-02)

export const API = 'http://localhost:8080/api/schedules'

// 테스트용 유저 (지금은 하드코딩, 나중에 로그인)
export const USER_ID = '1'

export type QueueStatus = 'WAITING' | 'ADMITTED'

// QUEUE-01 진입 응답 (백엔드 QueueEntryResponse)
export interface QueueEntryResponse {
  status: QueueStatus
  rank: number             // 0부터 시작하는 등수
  alreadyInQueue: boolean
}

// QUEUE-02 순번 조회 응답 (백엔드 QueueRankResponse)
export interface QueueRankResponse {
  status: QueueStatus
  rank: number
}

// 에러 응답 (백엔드 ErrorResponse)
export interface ErrorResponse {
  code: string
  message: string
}

// fetch 결과를 "성공 데이터 or 에러"로 정리
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: ErrorResponse | null }

async function toResult<T>(res: Response): Promise<ApiResult<T>> {
  if (res.ok) {
    return { ok: true, data: (await res.json()) as T }
  }
  let error: ErrorResponse | null = null
  try {
    error = (await res.json()) as ErrorResponse
  } catch {
    // 본문 없는 에러 (예: 500)
  }
  return { ok: false, status: res.status, error }
}

// QUEUE-01 대기열 진입 (rejoin=true면 맨 뒤로 재진입)
export async function enterQueue(scheduleId: string, rejoin = false) {
  const res = await fetch(`${API}/${scheduleId}/queue${rejoin ? '?rejoin=true' : ''}`, {
    method: 'POST',
    headers: { 'X-User-Id': USER_ID },
  })
  return toResult<QueueEntryResponse>(res)
}

// QUEUE-02 순번 조회 (폴링용)
export async function getQueueRank(scheduleId: string) {
  const res = await fetch(`${API}/${scheduleId}/queue`, {
    headers: { 'X-User-Id': USER_ID },
  })
  return toResult<QueueRankResponse>(res)
}

// 화면 표시용 계산 (서버는 rank만 줌)
export const myRankOf = (rank: number) => rank + 1      // 내 순번 (1부터)
export const aheadCountOf = (rank: number) => rank      // 내 앞 대기 인원

// 다음 폴링까지 기다릴 시간 (앞 사람 수에 따라 + 지터)
// 지터: 모두가 같은 순간에 요청하지 않도록 ±20% 무작위로 흩뜨림
export function nextPollMs(aheadCount: number): number {
  let base: number
  if (aheadCount >= 1000) base = 5000
  else if (aheadCount >= 100) base = 3000
  else base = 1000

  const jitter = base * 0.2 * (Math.random() * 2 - 1)   // -20% ~ +20%
  return Math.round(base + jitter)
}