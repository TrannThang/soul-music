import { Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react'
import { usePlayer, type RepeatMode } from '../player/PlayerContext'
import { IconButton } from './IconButton'
import { PlayButton } from './PlayButton'

const REPEAT_LABEL: Record<RepeatMode, string> = {
  off: 'Lặp lại: tắt',
  all: 'Lặp lại: tất cả',
  one: 'Lặp lại: một bài',
}

export function Transport({ className = '' }: { className?: string }) {
  const { shuffle, repeat, next, previous, toggleShuffle, cycleRepeat } = usePlayer()
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat

  return (
    <div className={`flex items-center ${className}`}>
      <IconButton label="Phát ngẫu nhiên" active={shuffle} onClick={toggleShuffle}>
        <Shuffle aria-hidden className="size-5" />
      </IconButton>
      <IconButton label="Bài trước" onClick={previous}>
        <SkipBack aria-hidden className="size-6" fill="currentColor" />
      </IconButton>
      <PlayButton size="large" />
      <IconButton label="Bài tiếp theo" onClick={next}>
        <SkipForward aria-hidden className="size-6" fill="currentColor" />
      </IconButton>
      <IconButton label={REPEAT_LABEL[repeat]} active={repeat !== 'off'} onClick={cycleRepeat}>
        <RepeatIcon aria-hidden className="size-5" />
      </IconButton>
    </div>
  )
}
