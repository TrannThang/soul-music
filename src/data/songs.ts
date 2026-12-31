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

/**
 * Tên, nghệ sĩ, ảnh bìa cho nhạc thêm từ máy. Trang không kèm file nhạc của các bài này:
 * bài chỉ hiện khi máy có file, với tên file bắt đầu bằng tên bài.
 */
export const localSongs: Pick<Song, 'id' | 'title' | 'artist' | 'cover'>[] = [
  {
    id: 'lo-thuong-nhau',
    title: 'Lỡ Thương Nhau',
    artist: 'Nguyễn Hùng, Mounter',
    cover: 'covers/lo-thuong-nhau.svg',
  },
  {
    id: 'phep-mau',
    title: 'Phép Màu',
    artist: 'MAYDAYs, Minh Tốc & Lam',
    cover: 'covers/phep-mau.svg',
  },
  {
    id: 'she-neva-knows',
    title: 'She Neva Knows',
    artist: 'JustaTee',
    cover: 'covers/she-neva-knows.svg',
  },
  {
    id: 'anh-van-o-day',
    title: 'Anh Vẫn Ở Đây',
    artist: 'Quang Đăng Trần, ViAM',
    cover: 'covers/anh-van-o-day.svg',
  },
  {
    id: 'mot-doi',
    title: 'Một Đời',
    artist: '14 Casper, Bon Nghiêm, buitruonglinh',
    cover: 'covers/mot-doi.svg',
  },
  {
    id: 'laviem',
    title: 'LAVIEM',
    artist: 'TINH HÀ SAY HI, Quang Hùng MasterD, CAPTAIN BOY, Pháp Kiều, CoolKid, Danny Chung',
    cover: 'covers/laviem.svg',
  },
]

/** Đổi đường dẫn trong public/ thành URL đúng khi deploy ở thư mục con. */
export const assetUrl = (path: string) =>
  path.startsWith('blob:') ? path : import.meta.env.BASE_URL + path
