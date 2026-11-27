import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ShowListPage from './pages/ShowListPage'
import ShowDetailPage from './pages/ShowDetailPage'
import SeatPage from './pages/SeatPage'
import QueuePage from './pages/QueuePage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ShowListPage />} />
        {/* URL이 "/" 면 → ShowListPage 보여줘 */}
        <Route path="/shows/:showId" element={<ShowDetailPage />} />
        {/* URL이 "/shows/무언가" 면 → ShowDetailPage 보여줘 */}
        <Route path="/schedules/:scheduleId/queue" element={<QueuePage />} />
        {/* URL이 "/schedules/무언가/queue" 면 → 대기 화면 (입장되면 좌석 화면으로 이동) */}
        <Route path="/schedules/:scheduleId/seats" element={<SeatPage />} />
        {/* URL이 "/schedules/무언가/seats" 면 → 좌석 화면 */}
      </Routes>
    </BrowserRouter>
  )
}

export default App