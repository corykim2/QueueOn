import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { getQueueRank, myRankOf, aheadCountOf, nextPollMs } from '../api/queue'

// ShowDetailPage에서 넘겨주는 값
interface QueueLocationState {
  showId?: string
  initialRank?: number     // 진입 당시 등수 (대기 바 기준점)
}

function QueuePage() {
  const { scheduleId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? {}) as QueueLocationState

  // 현재 등수 (아직 첫 응답 전이면 null)
  const [rank, setRank] = useState<number | null>(state.initialRank ?? null)

  // 대기 바 기준점: 처음 본 등수 (진입 때 등수, 없으면 첫 폴링 등수)
  const startRank = useRef<number | null>(state.initialRank ?? null)

  // 대기열에서 빠졌을 때 돌아갈 곳
  const backTo = state.showId ? `/shows/${state.showId}` : '/'

  useEffect(() => {
    if (!scheduleId) return

    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false   // 화면을 떠나면 폴링 중단

    const poll = async () => {
      try {
        const result = await getQueueRank(scheduleId)
        if (stopped) return

        if (!result.ok) {
          if (result.status === 404) {
            // 대기열에 없음 → 알리고 돌려보냄
            alert(result.error?.message ?? '대기열에 없습니다. 다시 진입해 주세요.')
            navigate(backTo, { replace: true })
            return
          }
          // 그 외 에러는 잠시 후 재시도
          timer = setTimeout(poll, 3000)
          return
        }

        const { status, rank: newRank } = result.data

        if (status === 'ADMITTED') {
          // 입장 → 좌석 화면으로 (뒤로가기로 대기 화면에 안 돌아오게 replace)
          navigate(`/schedules/${scheduleId}/seats`, { replace: true })
          return
        }

        if (startRank.current === null) startRank.current = newRank
        setRank(newRank)
        timer = setTimeout(poll, nextPollMs(aheadCountOf(newRank)))
      } catch {
        // 네트워크 오류 → 잠시 후 재시도
        if (!stopped) timer = setTimeout(poll, 3000)
      }
    }

    poll()

    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
    }
  }, [scheduleId])

  if (rank === null) {
    return <div style={{ padding: 20 }}>대기열 확인 중...</div>
  }

  // 대기 바: 진입 때 앞 사람 수 대비 얼마나 줄었는지
  const start = aheadCountOf(startRank.current ?? rank)
  const progress = start === 0 ? 100 : Math.min(100, Math.max(0, ((start - aheadCountOf(rank)) / start) * 100))

  return (
    <div style={{ padding: 20, maxWidth: 480 }}>
      <h1>예매 대기 중</h1>
      <p>잠시만 기다려 주세요. 차례가 되면 좌석 선택 화면으로 자동 이동합니다.</p>

      <div style={{ fontSize: 40, fontWeight: 700, margin: '24px 0 8px' }}>
        {myRankOf(rank).toLocaleString()}번째
      </div>
      <p style={{ margin: 0, color: '#555' }}>
        내 앞에 {aheadCountOf(rank).toLocaleString()}명
      </p>

      {/* 대기 바 */}
      <div style={{ marginTop: 20, height: 12, background: '#eee', borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ width: `${progress}%`, height: '100%', background: '#7c4dff', transition: 'width 0.5s' }} />
      </div>

      <p style={{ marginTop: 20, fontSize: 13, color: '#888' }}>
        새로고침하거나 창을 닫아도 순번은 유지됩니다.
      </p>
    </div>
  )
}

export default QueuePage