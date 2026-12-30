import { usePlayer } from '../player/PlayerContext'

export function ErrorNotice() {
  const { song, hasError } = usePlayer()
  return (
    <div role="status">
      {hasError && (
        <p className="mt-3 w-fit rounded-lg bg-danger/10 px-4 py-2.5 text-sm leading-relaxed text-pretty text-danger">
          {song.isLocal ? (
            'Không phát được file này. Hãy xóa bài khỏi Library rồi thêm lại.'
          ) : (
            <>
              Không phát được bài này. Kiểm tra file{' '}
              <span className="font-medium break-all">public/{song.audio}</span> hoặc kết nối mạng,
              rồi bấm Phát để thử lại.
            </>
          )}
        </p>
      )}
    </div>
  )
}
