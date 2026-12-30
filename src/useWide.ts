import { useSyncExternalStore } from 'react'

// Phải khớp với @custom-variant wide trong index.css.
const query = window.matchMedia('(min-width: 1024px), (min-width: 640px) and (max-height: 500px)')

const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Đủ rộng cho bố cục hai cột: ảnh bìa bên trái, nội dung bên phải, thanh điều khiển ở đáy. */
export const useWide = () => useSyncExternalStore(subscribe, () => query.matches)
