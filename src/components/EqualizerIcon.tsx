/** Dấu hiệu "đang phát" nhỏ trong danh sách. */
export function EqualizerIcon({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden className="flex h-4 items-center gap-[3px]">
      {[0.7, 0.45, 0.6].map((seconds, i) => (
        <span
          key={i}
          className="h-full w-[3px] rounded-full bg-accent"
          style={{
            transform: 'scaleY(0.3)',
            animation: `equalize ${seconds}s ease-in-out ${i * -0.2}s infinite alternate`,
            animationPlayState: playing ? 'running' : 'paused',
          }}
        />
      ))}
    </span>
  )
}
