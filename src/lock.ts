import config from './data/password.json'

/**
 * Khóa giao diện, không phải bảo mật thật: trang tĩnh không có máy chủ để kiểm tra,
 * và mọi file trong repo công khai vẫn tải được trực tiếp. Đừng dựa vào đây để giấu file.
 */
const ITERATIONS = 600_000 // phải khớp với scripts/set-password.mjs
const KEY = 'soul-unlocked'

export const hasPassword = config.hash !== ''

export async function checkPassword(password: string) {
  const bytes = new TextEncoder().encode(password.normalize('NFC'))
  const salt = Uint8Array.from(config.salt.match(/../g) ?? [], (hex) => parseInt(hex, 16))
  const key = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits'])
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    key,
    256,
  )
  const hash = [...new Uint8Array(derived)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return hash === config.hash
}

// Lưu theo salt để khi đổi mật khẩu, các thiết bị cũ phải nhập lại.
export function isUnlocked() {
  try {
    return !hasPassword || localStorage.getItem(KEY) === config.salt
  } catch {
    return false
  }
}

export function rememberUnlock() {
  try {
    localStorage.setItem(KEY, config.salt)
  } catch {
    // Không lưu được thì lần sau nhập lại.
  }
}

export function lock() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Không có gì để xóa.
  }
  window.location.reload()
}
