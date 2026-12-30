import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  /** Chỉ dùng cho nút bật/tắt. */
  active?: boolean
}

export function IconButton({ label, active, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`relative grid size-11 shrink-0 place-items-center rounded-full transition duration-200 hover:bg-white/8 active:scale-92 ${
        active === undefined ? 'text-ink' : active ? 'text-accent' : 'text-muted hover:text-ink'
      } ${className}`}
      {...rest}
    >
      {children}
      {active && <span className="absolute bottom-1 size-1 rounded-full bg-accent" />}
    </button>
  )
}
