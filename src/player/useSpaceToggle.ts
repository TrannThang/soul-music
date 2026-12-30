import { useEffect } from 'react'

/**
 * Space = Play/Pause trên toàn trang. Riêng người dùng đang duyệt bằng Tab thì
 * Space vẫn kích hoạt nút đang được chọn, đúng hành vi chuẩn của trình duyệt.
 */
export function useSpaceToggle(toggle: () => void) {
  useEffect(() => {
    let tabbing = false

    const isOurs = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.ctrlKey || event.metaKey || event.altKey) return false
      const target = event.target as HTMLElement
      if (target.closest('textarea, select, [contenteditable], input:not([type="range"])'))
        return false
      return !(tabbing && target.closest('button, a'))
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') tabbing = true
      if (!isOurs(event)) return
      event.preventDefault()
      if (!event.repeat) toggle()
    }
    // Firefox kích hoạt nút ở keyup nên cũng phải chặn tại đây.
    const onKeyUp = (event: KeyboardEvent) => {
      if (isOurs(event)) event.preventDefault()
    }
    const onPointerDown = () => {
      tabbing = false
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [toggle])
}
