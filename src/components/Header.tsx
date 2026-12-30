import type { View } from '../App'

const links = [
  { view: 'home', href: '#home', label: 'Home' },
  { view: 'library', href: '#library', label: 'Library' },
] as const

export function Header({ view }: { view: View }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between px-5 pt-[env(safe-area-inset-top)] wide:h-18 wide:px-12 wide:short:h-12">
      <a
        href="#home"
        translate="no"
        className="flex h-11 items-center rounded-md font-display text-2xl font-semibold tracking-tight"
      >
        Soul
      </a>
      <nav aria-label="Điều hướng chính" className="-mr-3 flex">
        {links.map(({ view: target, href, label }) => (
          <a
            key={target}
            href={href}
            aria-current={view === target ? 'page' : undefined}
            className="group flex h-11 items-center rounded-md px-3 font-medium text-muted transition-colors duration-200 hover:text-ink aria-[current]:text-ink"
          >
            <span className="border-b-2 border-transparent py-1 group-aria-[current]:border-ink">
              {label}
            </span>
          </a>
        ))}
      </nav>
    </header>
  )
}
