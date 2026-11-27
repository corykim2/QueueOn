import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { enterQueue, myRankOf } from '../api/queue'

// 회차 (백엔드 ScheduleResponse랑 맞춤)
interface Schedule {
  id: number
  performanceDate: string
}

// 상세 응답 (백엔드 ShowDetailResponse랑 맞춤)
interface ShowDetail {
  id: number
  name: string
  seatCount: number
  bookingOpenAt: string
  bookable: boolean
  schedules: Schedule[]
}

function ShowDetailPage() {
  // 1. URL에서 showId 꺼내기 (/shows/3 → "3")
  const { showId } = useParams()
  const navigate = useNavigate()

  // 2. 상세 데이터 박스 (아직 없으면 null)
  const [show, setShow] = useState<ShowDetail | null>(null)

  // 3. 진입 요청 중인 회차 (버튼 연타 방지)
  const [entering, setEntering] = useState<number | null>(null)

  // 4. 화면 뜰 때 상세 API 호출
  useEffect(() => {
    fetch(`http://localhost:8080/api/shows/${showId}`)
      .then((res) => res.json())
      .then((data: ShowDetail) => {
        setShow(data)
      })
      .catch((err) => console.error('상세 불러오기 실패:', err))
  }, [showId])

  // 5. 예매하기 → 대기열 진입 (QUEUE-01)
  const book = async (scheduleId: number) => {
    setEntering(scheduleId)
    try {
      const sid = String(scheduleId)
      let result = await enterQueue(sid)

      if (!result.ok) {
        // 403: 오픈 전 / 예매 OFF, 그 외 에러
        alert(result.error?.message ?? `대기열 진입 실패 (status: ${result.status})`)
        return
      }

      // 이미 대기 중이면 → 다시 줄 설지 확인
      if (result.data.alreadyInQueue) {
        const rejoin = confirm(
          `이미 대기 중입니다 (현재 ${myRankOf(result.data.rank)}번째).\n` +
          `다시 줄을 서면 맨 뒤로 이동합니다. 다시 줄 서시겠어요?`
        )
        if (rejoin) {
          result = await enterQueue(sid, true)
          if (!result.ok) {
            alert(result.error?.message ?? `재진입 실패 (status: ${result.status})`)
            return
          }
        }
        // 취소면 기존 순번 그대로 진행
      }

      // 바로 입장이면 좌석 화면, 아니면 대기 화면
      if (result.data.status === 'ADMITTED') {
        navigate(`/schedules/${sid}/seats`)
      } else {
        navigate(`/schedules/${sid}/queue`, {
          state: { showId, initialRank: result.data.rank },
        })
      }
    } catch (err) {
      console.error('대기열 진입 요청 실패:', err)
      alert('서버에 연결할 수 없습니다.')
    } finally {
      setEntering(null)
    }
  }

  // 6. 아직 데이터 안 왔으면 로딩 표시
  if (show === null) {
    return <div>불러오는 중...</div>
  }

  // 7. 데이터 왔으면 상세 그리기
  return (
    <div>
      <Link to="/">← 목록으로</Link>
      <h1>{show.name}</h1>
      <p>좌석 수: {show.seatCount}개</p>
      <p>예매 오픈: {show.bookingOpenAt}</p>

      <h2>회차</h2>
      <ul>
        {show.schedules.map((schedule) => (
          <li key={schedule.id} style={{ marginBottom: 8 }}>
            {schedule.performanceDate}{' '}
            <button
              onClick={() => book(schedule.id)}
              disabled={entering !== null}
              style={{ marginLeft: 8 }}
            >
              {entering === schedule.id ? '진입 중...' : '예매하기'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default ShowDetailPage