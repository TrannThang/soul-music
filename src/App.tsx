import { useEffect, useState } from 'react'
import { Header } from './components/Header'
import { HomeView } from './components/HomeView'
import { LibraryView } from './components/LibraryView'
import { MiniPlayer } from './components/MiniPlayer'
import { PlayerBar } from './components/PlayerBar'
import { Stage } from './components/Stage'
import { usePlayer } from './player/PlayerContext'
import { useSpaceToggle } from './player/useSpaceToggle'
import { useWide } from './useWide'

export type View = 'home' | 'library'

// Điều hướng bằng hash: GitHub Pages không hỗ trợ định tuyến phía server.
const readView = (): View => (window.location.hash === '#library' ? 'library' : 'home')

export default function App() {
  const { toggle } = usePlayer()
  const [view, setView] = useState(readView)
  const isWide = useWide()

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
    <div className="wide:grid wide:h-svh wide:grid-cols-[min(100svh-var(--bar),56vw)_minmax(0,1fr)] wide:grid-rows-[minmax(0,1fr)_var(--bar)] wide:overflow-hidden">
      {isWide && <Stage />}
      <div className="flex min-h-svh min-w-0 flex-col wide:min-h-0">
        <Header view={view} />
        {view === 'home' ? <HomeView /> : <LibraryView />}
      </div>
      {isWide ? <PlayerBar /> : view === 'library' && <MiniPlayer />}
    </div>
  )
}
