import { House, ListMusic } from 'lucide-react'
import type { View } from '../App'
import { Logo } from './Logo'

const links = [
  { view: 'home', href: '#home', label: 'Home', Icon: House },
  { view: 'library', href: '#library', label: 'Library', Icon: ListMusic },
] as const

export function Header({ view }: { view: View }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2 sm:px-8 sm:pt-6">
      <a href="#home" className="flex items-center gap-2.5 rounded-lg">
        <Logo className="size-5" />
        <span className="font-display text-xl font-semibold tracking-tight">Soul</span>
      </a>
      <nav aria-label="Điều hướng chính" className="glass flex rounded-full p-1">
        {links.map(({ view: target, href, label, Icon }) => (
          <a
            key={target}
            href={href}
            aria-current={view === target ? 'page' : undefined}
            className="flex h-10 items-center gap-2 rounded-full px-4 text-sm max-[359px]:px-3 font-medium text-muted transition-colors duration-200 hover:text-ink aria-[current]:bg-white/10 aria-[current]:text-ink"
          >
            <Icon aria-hidden className="size-4 max-[359px]:hidden" />
            {label}
          </a>
        ))}
      </nav>
    </header>
  )
}
