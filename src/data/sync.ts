/** Địa chỉ Worker đồng bộ (thư mục sync/). Để trống thì ẩn tính năng này. */
export const SYNC_URL: string = 
  import.meta.env.VITE_SYNC_URL ?? 'https://soul-music-sync.s-studio-ui.workers.dev'
