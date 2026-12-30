import { Search } from 'lucide-react'
import { useRef, useState } from 'react'
import { lyricsToText, parseLyrics, type Lyrics } from '../player/lyrics'
import { TextButton } from './TextButton'

interface Props {
  lyrics: Lyrics | null
  onSave: (lyrics: Lyrics | null) => void
  onCancel: () => void
  onSearch: () => void
}

export function LyricsEditor({ lyrics, onSave, onCancel, onSearch }: Props) {
  const [text, setText] = useState(() => (lyrics ? lyricsToText(lyrics) : ''))
  const fileInput = useRef<HTMLInputElement>(null)
  const isEmpty = text.trim() === ''

  return (
    <>
      <button
        type="button"
        onClick={onSearch}
        className="glass mb-2 flex h-11 shrink-0 items-center justify-center gap-2 rounded-full font-medium transition duration-200 hover:text-accent active:scale-98"
      >
        <Search aria-hidden className="size-4.5" />
        Tìm lời tự động
      </button>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label="Lời bài hát"
        placeholder="Hoặc dán lời vào đây, mỗi câu một dòng. Có mốc thời gian dạng [01:23.45] thì lời sẽ chạy theo nhạc."
        spellCheck={false}
        className="min-h-0 w-full flex-1 resize-none rounded-2xl bg-black/25 p-4 text-base leading-relaxed placeholder:text-muted"
      />
      <input
        ref={fileInput}
        type="file"
        hidden
        accept=".lrc,.txt,text/plain"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) setText(await file.text())
        }}
      />
      <div className="mt-2 flex items-center justify-between">
        <TextButton onClick={() => fileInput.current?.click()}>Chọn file .lrc</TextButton>
        <div className="flex">
          {lyrics && <TextButton onClick={onCancel}>Hủy</TextButton>}
          <TextButton
            primary
            disabled={isEmpty && !lyrics}
            onClick={() => {
              // Không đổi gì thì giữ nguyên, để không mất phần đã canh giờ dở.
              if (lyrics && text === lyricsToText(lyrics)) onCancel()
              else onSave(parseLyrics(text))
            }}
          >
            {isEmpty && lyrics ? 'Xóa lời' : 'Lưu lời'}
          </TextButton>
        </div>
      </div>
    </>
  )
}
