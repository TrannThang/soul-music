const KEY = 'soul-player'

interface Saved {
  songId?: string
  volume?: number
}

// localStorage có thể bị chặn (chế độ riêng tư): khi đó player vẫn chạy bình thường.
export function loadSaved(): Saved {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    if (typeof raw !== 'object' || raw === null) return {}
    const { songId, volume } = raw as Record<string, unknown>
    return {
      songId: typeof songId === 'string' ? songId : undefined,
      volume: typeof volume === 'number' && volume >= 0 && volume <= 1 ? volume : undefined,
    }
  } catch {
    return {}
  }
}

export function save(state: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Bỏ qua: không lưu được thì chỉ mất phần ghi nhớ.
  }
}
