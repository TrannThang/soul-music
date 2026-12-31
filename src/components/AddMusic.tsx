import { LoaderCircle, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { usePlayer } from '../player/PlayerContext'
import { useSyncStatus } from './SyncPanel'

export function AddMusic() {
  const { addFiles } = usePlayer()
  const isSyncing = useSyncStatus() !== 'off'
  const input = useRef<HTMLInputElement>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [failed, setFailed] = useState<string[]>([])
  const Icon = isAdding ? LoaderCircle : Plus

  const onPick = async (files: File[]) => {
    if (files.length === 0) return
    setIsAdding(true)
    setFailed(await addFiles(files))
    setIsAdding(false)
  }

  return (
    <div className="mt-8 px-3">
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept="audio/*,video/mp4,.mp3,.m4a,.mp4"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = '' // cho phép chọn lại đúng file vừa rồi
          void onPick(files)
        }}
      />
      <button
        type="button"
        disabled={isAdding}
        onClick={() => input.current?.click()}
        className="flex h-12 items-center gap-2 rounded-lg bg-raised pr-5 pl-4 font-medium transition duration-200 enabled:hover:bg-white/14 enabled:active:scale-98 disabled:opacity-60"
      >
        <Icon aria-hidden className={`size-5 ${isAdding ? 'animate-spin' : ''}`} />
        {isAdding ? 'Đang thêm…' : 'Thêm nhạc từ máy'}
      </button>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted">
        MP3, M4A hoặc MP4 (chỉ giữ phần tiếng).{' '}
        {isSyncing
          ? 'Nhạc được lưu trên máy này và kho đồng bộ riêng của bạn.'
          : 'Nhạc chỉ lưu trong trình duyệt này, không tải lên mạng.'}
      </p>
      <p role="alert" className="mt-2 text-sm break-words text-danger empty:hidden">
        {failed.length > 0 &&
          `Không thêm được: ${failed.join(', ')}. File có thể sai định dạng hoặc bộ nhớ trình duyệt đã đầy.`}
      </p>
    </div>
  )
}
