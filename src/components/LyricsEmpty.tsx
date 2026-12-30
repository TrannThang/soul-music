import { TextButton } from './TextButton'

export function LyricsEmpty({ onSearch, onEdit }: { onSearch: () => void; onEdit: () => void }) {
  return (
    <div className="my-auto wide:my-0">
      <h2 className="text-xl font-medium">Chưa có lời cho bài này</h2>
      <p className="mt-2 max-w-sm leading-relaxed text-pretty text-muted short:hidden">
        Tìm trong thư viện lời theo tên bài, hoặc tự dán lời của bạn.
      </p>
      <div className="mt-5 flex flex-wrap gap-2 short:mt-2">
        <TextButton primary onClick={onSearch}>
          Tìm lời tự động
        </TextButton>
        <TextButton className="bg-raised" onClick={onEdit}>
          Dán lời
        </TextButton>
      </div>
    </div>
  )
}
