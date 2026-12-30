import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { songs } from '../data/songs'
import { checkPassword, isUnlocked, rememberUnlock } from '../lock'
import { IconButton } from './IconButton'
import { Artwork } from './Artwork'
import { TextButton } from './TextButton'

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
    <main className="grid min-h-svh grid-rows-[38svh_1fr] wide:grid-cols-[min(100svh,56vw)_minmax(0,1fr)] wide:grid-rows-1">
      <Artwork song={songs[0]} className="size-full wide:h-svh" />
      <form
        onSubmit={submit}
        className="flex w-full max-w-md flex-col px-5 pt-8 pb-10 wide:justify-center wide:px-12 wide:py-6"
      >
        <h1
          translate="no"
          className="font-display text-5xl leading-none font-semibold tracking-tight wide:text-[clamp(3rem,6vw,5.5rem)] wide:tracking-[-0.035em] wide:short:text-4xl"
        >
          Soul
        </h1>
        <p className="mt-3 text-lg text-muted short:hidden">Góc nghe nhạc riêng</p>

        <label htmlFor="password" className="mt-8 font-medium short:mt-4">
          Mật khẩu
        </label>
        <div className="mt-2 flex items-center rounded-lg bg-raised pr-1 focus-within:outline-2 focus-within:outline-accent">
          <input
            id="password"
            type={isVisible ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={error !== ''}
            aria-describedby="lock-error"
            autoComplete="current-password"
            autoFocus
            className="h-13 min-w-0 flex-1 rounded-lg bg-transparent pl-4 text-base outline-none"
          />
          <IconButton
            label={isVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onClick={() => setIsVisible(!isVisible)}
            className="text-muted!"
          >
            <EyeIcon aria-hidden className="size-5" />
          </IconButton>
        </div>
        <p
          id="lock-error"
          role="alert"
          className="mt-2 text-sm text-pretty text-danger empty:hidden"
        >
          {error}
        </p>
        <TextButton
          primary
          type="submit"
          disabled={!password || isChecking}
          className="mt-4 grid h-13! place-items-center"
        >
          {isChecking ? (
            <LoaderCircle aria-label="Đang kiểm tra" className="size-5 animate-spin" />
          ) : (
            'Vào nghe'
          )}
        </TextButton>
      </form>
    </main>
  )
}
