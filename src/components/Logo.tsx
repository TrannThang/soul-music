export function Logo({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={`fill-accent ${className}`}>
      <rect x="0" y="7" width="3" height="6" rx="1.5" />
      <rect x="5.67" y="3" width="3" height="14" rx="1.5" />
      <rect x="11.33" y="0" width="3" height="20" rx="1.5" />
      <rect x="17" y="6" width="3" height="8" rx="1.5" />
    </svg>
  )
}
