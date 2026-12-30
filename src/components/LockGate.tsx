import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { checkPassword, isUnlocked, rememberUnlock } from '../lock'
import { IconButton } from './IconButton'
import { Logo } from './Logo'

export function LockGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(isUnlocked)
  return unlocked ? children : <LockScreen onUnlock={() => setUnlocked(true)} />
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [password, setPassword] = useState('')
  const [isVisible, setIsVisible] = useState(false)
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState('')
  const EyeIcon = isVisible ? EyeOff : Eye

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!password || isChecking) return
    setIsChecking(true)
    setError('')
    try {
      if (await checkPassword(password)) {
        rememberUnlock()
        onUnlock()
        return
      }
      setError('Mật khẩu chưa đúng. Thử lại nhé.')
    } catch {
      // crypto.subtle chỉ có trên HTTPS hoặc localhost.
      setError('Trình duyệt không kiểm tra được mật khẩu. Hãy mở trang bằng địa chỉ https.')
    }
    setIsChecking(false)
  }

  return (
    <main className="relative isolate grid min-h-svh place-items-center overflow-hidden px-6 py-10">
      <div
        aria-hidden
        className="absolute top-1/2 left-1/2 -z-10 size-[min(150vw,56rem)] -translate-1/2 bg-[radial-gradient(closest-side,rgb(90_67_148/0.42),transparent)]"
      />
      <form
        onSubmit={submit}
        className="w-full max-w-xs animate-[rise-in_600ms_var(--ease-soft)] text-center"
      >
        <Logo className="mx-auto size-12" />
        <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight">Soul</h1>
        <p className="mt-2 text-muted">Góc nghe nhạc riêng</p>

        <div className="glass mt-9 flex items-center rounded-full pr-1 focus-within:outline-2 focus-within:outline-accent">
          <input
            type={isVisible ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-label="Mật khẩu"
            aria-invalid={error !== ''}
            aria-describedby="lock-error"
            placeholder="Mật khẩu"
            autoComplete="current-password"
            autoFocus
            className="h-13 min-w-0 flex-1 rounded-full bg-transparent pl-6 text-base outline-none placeholder:text-muted"
          />
          <IconButton
            label={isVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onClick={() => setIsVisible(!isVisible)}
            className="text-muted!"
          >
            <EyeIcon aria-hidden className="size-4.5" />
          </IconButton>
        </div>
        <button
          type="submit"
          disabled={!password || isChecking}
          className="mt-3 grid h-13 w-full place-items-center rounded-full bg-ink font-medium text-ground transition duration-200 enabled:hover:bg-white enabled:active:scale-98 disabled:opacity-50"
        >
          {isChecking ? (
            <LoaderCircle aria-label="Đang kiểm tra" className="size-5 animate-spin" />
          ) : (
            'Vào nghe'
          )}
        </button>
        <p id="lock-error" role="alert" className="mt-4 min-h-6 text-sm text-pretty text-danger">
          {error}
        </p>
      </form>
    </main>
  )
}
