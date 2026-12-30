import { formatTime } from '../format'
import { usePlayer } from '../player/PlayerContext'
import { SeekBar } from './SeekBar'
import { Transport } from './Transport'
import { Visualizer } from './Visualizer'
import { VolumeControl } from './VolumeControl'

/** Thanh điều khiển cố định của bố cục rộng. Sóng nhạc mọc lên từ thanh tiến trình. */
export function PlayerBar() {
  const { song, currentTime, duration } = usePlayer()
  return (
    <section
      aria-label="Trình phát"
      className="relative z-10 col-span-2 grid grid-cols-[1fr_auto_1fr] items-center bg-raised px-8"
    >
      <Visualizer className="absolute inset-x-0 bottom-full h-24 short:h-10" />
      <div className="absolute inset-x-0 top-0 -translate-y-1/2">
        <SeekBar variant="edge" />
      </div>
      <div className="min-w-0 pr-6">
        <p className="truncate font-medium">{song.title}</p>
        <p className="mt-0.5 text-sm text-muted tabular-nums">
          {formatTime(currentTime)} / {formatTime(duration)}
        </p>
      </div>
      <Transport className="gap-3" />
      <VolumeControl className="w-44 justify-self-end" />
    </section>
  )
}
