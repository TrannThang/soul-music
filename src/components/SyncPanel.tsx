import { useState, useSyncExternalStore, type FormEvent } from 'react'
import { connect, disconnect, getStatus, subscribe, syncNow, type SyncStatus } from '../sync/sync'
import { TextButton } from './TextButton'

export const useSyncStatus = () => useSyncExternalStore(subscribe, getStatus)

const MESSAGE: Record<Exclude<SyncStatus, 'off' | 'wrong-code'>, string> = {
  syncing: 'Đang đồng bộ… Giữ trang mở đến khi xong.',
  done: 'Đã đồng bộ. Nhạc và lời giống nhau trên các máy dùng chung mã.',
  failed: 'Chưa đồng bộ xong. Kiểm tra mạng và bộ nhớ máy rồi thử lại.',
}

export function SyncPanel() {
  const status = useSyncStatus()
  return (
    <section className="mt-8 px-3">
      <h2 className="font-medium">Đồng bộ giữa các máy</h2>
      {status === 'off' || status === 'wrong-code' ? (
        <CodeForm isWrong={status === 'wrong-code'} />
      ) : (
        <>
          <p
            role="status"
            className={`mt-1.5 max-w-prose text-sm leading-relaxed text-pretty ${status === 'failed' ? 'text-danger' : 'text-muted'}`}
          >
            {MESSAGE[status]}
          </p>
          <div className="mt-1 -ml-4 flex flex-wrap">
            <TextButton disabled={status === 'syncing'} onClick={() => void syncNow()}>
              Đồng bộ ngay
            </TextButton>
            <TextButton onClick={disconnect}>Tắt trên máy này</TextButton>
          </div>
        </>
      )}
    </section>
  )
}

function CodeForm({ isWrong }: { isWrong: boolean }) {
  const [code, setCode] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (code.trim()) void connect(code)
  }
  return (
    <form onSubmit={submit}>
      <label
        htmlFor="sync-code"
        className="mt-1.5 block max-w-prose text-sm leading-relaxed text-pretty text-muted"
      >
        Nhập mã đồng bộ. Nhạc và lời sẽ được lưu trên Cloudflare của bạn, chỉ ai có mã mới lấy được.
      </label>
      <div className="mt-3 flex max-w-md gap-2">
        <input
          id="sync-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-invalid={isWrong}
          aria-describedby="sync-error"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="h-11 min-w-0 flex-1 rounded-lg bg-raised px-4 text-base outline-none focus-visible:outline-2 focus-visible:outline-accent"
        />
        <TextButton primary type="submit" disabled={!code.trim()}>
          Bật
        </TextButton>
      </div>
      <p id="sync-error" role="alert" className="mt-2 text-sm text-danger empty:hidden">
        {isWrong && 'Mã đồng bộ chưa đúng. Thử lại nhé.'}
      </p>
    </form>
  )
}
