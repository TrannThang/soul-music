/**
 * iOS không cho trang web chỉnh âm lượng, và sẽ ngắt nhạc khi khóa màn hình
 * nếu âm thanh đi qua Web Audio. Cả hai trường hợp đều cần xử lý riêng.
 */
export const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
