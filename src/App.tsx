import { useEffect, useState } from 'react'
import { Backdrop } from './components/Backdrop'
import { Header } from './components/Header'
import { HomeView } from './components/HomeView'
import { LibraryView } from './components/LibraryView'
import { MiniPlayer } from './components/MiniPlayer'
import { usePlayer } from './player/PlayerContext'
import { useSpaceToggle } from './player/useSpaceToggle'

export type View = 'home' | 'library'

// Điều hướng bằng hash: GitHub Pages không hỗ trợ định tuyến phía server.
const readView = (): View => (window.location.hash === '#library' ? 'library' : 'home')

export default function App() {
  const { toggle } = usePlayer()
  const [view, setView] = useState(readView)
  const [mainPlayerVisible, setMainPlayerVisible] = useState(false)

  useSpaceToggle(toggle)

  useEffect(() => {
    const onHashChange = () => {
      setView(readView())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-x-clip">
      <Backdrop />
      <Header view={view} />
      {view === 'home' ? (
        <HomeView onControlsVisible={setMainPlayerVisible} />
      ) : (
        <LibraryView />
      )}
      {/* Không lặp lại hai bộ nút khi trình phát chính đang ở trước mắt. */}
      {!(view === 'home' && mainPlayerVisible) && <MiniPlayer />}
    </div>
  )
}
