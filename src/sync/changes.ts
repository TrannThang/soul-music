/** "local": người dùng vừa sửa trên máy này. "remote": vừa nhận bản mới từ máy khác. */
type Source = 'local' | 'remote'
export type ItemKey = `${'track' | 'lyrics'}:${string}`

const events = new EventTarget()

export const announce = (source: Source, key: ItemKey) =>
  void events.dispatchEvent(new CustomEvent<ItemKey>(source, { detail: key }))

export function onChange(source: Source, listener: (key: ItemKey) => void) {
  const handler = (event: Event) => listener((event as CustomEvent<ItemKey>).detail)
  events.addEventListener(source, handler)
  return () => events.removeEventListener(source, handler)
}
