import type { ButtonHTMLAttributes } from 'react'

export function TextButton({
  primary = false,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={`h-11 shrink-0 rounded-lg px-4 text-[15px] font-medium whitespace-nowrap transition duration-200 enabled:active:scale-98 disabled:opacity-45 ${
        primary
          ? 'bg-ink text-ground enabled:hover:bg-white'
          : 'text-muted enabled:hover:bg-white/8 enabled:hover:text-ink'
      } ${className}`}
      {...rest}
    />
  )
}
