export interface Song {
  /** Duy nhất, không đổi về sau: dùng để nhớ bài đang nghe. */
  id: string
  title: string
  artist: string
  /** Đường dẫn trong thư mục public/, ví dụ "covers/ten-bai.jpg". */
  cover: string
  /** Đường dẫn trong thư mục public/, ví dụ "music/ten-bai.mp3". */
  audio: string
  /** Thời lượng (giây). Hiển thị trước khi file nhạc được tải. */
  duration: number
  /** Tự gán cho nhạc thêm từ máy; không khai báo trong danh sách dưới đây. */
  isLocal?: boolean
}

/** Nhãn thay cho tên nghệ sĩ; không dùng khi tìm lời. */
export const UNKNOWN_ARTIST = 'Chưa cập nhật nghệ sĩ'
export const LOCAL_ARTIST = 'Nhạc trên máy này'

/** Thêm bài mới: thêm một mục vào cuối danh sách này. */
export const songs: Song[] = [
  {
    id: 'the-gioi-cua-anh',
    title: 'Thế Giới Của Anh',
    artist: 'TINH HÀ SAY HI, Dương Domic, WEAN, CONGB, buitruonglinh',
    cover: 'covers/the-gioi-cua-anh.svg',
    audio: 'music/the-gioi-cua-anh.mp3',
    duration: 24,
  },
  {
    id: 'crying-over-you',
    title: 'Crying Over You',
    artist: 'JustaTee, Binz',
    cover: 'covers/crying-over-you.svg',
    audio: 'music/crying-over-you.mp3',
    duration: 24,
  },
]

/** Đổi đường dẫn trong public/ thành URL đúng khi deploy ở thư mục con. */
export const assetUrl = (path: string) =>
  path.startsWith('blob:') ? path : import.meta.env.BASE_URL + path
