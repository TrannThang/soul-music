# Soul

Website nghe nhạc cá nhân. Vite, React, TypeScript, Tailwind CSS; chạy trên GitHub Pages. Đồng bộ giữa các máy (không bắt buộc) dùng Cloudflare Worker và D1.

## Chạy trên máy

Cần Node.js 22.12 trở lên.

```bash
npm install
npm run dev
```

## Thay nhạc mẫu bằng bài hát của bạn

Hai file MP3 có sẵn là **giai điệu mẫu 24 giây** tạo bằng máy, không phải bản thu của bài hát. Chép đè file của bạn lên, giữ nguyên tên:

| Bài | File nhạc | Ảnh bìa |
| --- | --- | --- |
| Thế Giới Của Anh | `public/music/the-gioi-cua-anh.mp3` | `public/covers/the-gioi-cua-anh.svg` |
| Crying Over You | `public/music/crying-over-you.mp3` | `public/covers/crying-over-you.svg` |

Sau đó mở `src/data/songs.ts`, sửa `artist` và `duration`. Nếu dùng ảnh JPG/PNG/WebP, đặt ảnh vào `public/covers/` rồi sửa `cover`.

## Thêm nhạc từ máy (không công khai)

Trong **Library**, bấm **Thêm nhạc từ máy** rồi chọn file MP3, M4A hoặc MP4. File chỉ lưu trong trình duyệt đang dùng (IndexedDB), không lên GitHub, người khác không thấy.

- File MP4 được bỏ phần hình, phần tiếng chép nguyên nên không giảm chất lượng.
- Tên file có chứa tên bài có sẵn (có dấu hay không đều được) thì file thay cho nhạc mẫu của bài đó. Tên khác thì thành bài mới.
- Chưa bật đồng bộ thì mỗi thiết bị, mỗi trình duyệt phải thêm riêng. Xóa dữ liệu trang web là mất, nên hãy giữ file gốc.

Muốn bài mới có tên ca sĩ và ảnh bìa: thêm một mục vào `localSongs` trong `src/data/songs.ts` **trước khi** thêm file. Chỉ tên và ảnh lên GitHub, file nhạc thì không.

## Lời bài hát

Ở trình phát chính, bấm **Lời bài hát** rồi bấm **Tìm lời tự động**, dán lời, hoặc chọn file `.lrc`. Lời chỉ lưu trong trình duyệt đang dùng.

- **Tìm lời tự động** gửi tên bài và nghệ sĩ tới [lrclib.net](https://lrclib.net), thư viện lời do cộng đồng đóng góp. Đúng nghệ sĩ và thời lượng thì dùng ngay, không thì hiện danh sách để chọn. Nhớ điền `artist` trong `songs.ts` để tìm chính xác.
- Lời có mốc thời gian (`[01:23.45] câu hát`) sẽ chạy theo nhạc; bấm vào một câu để tua đến đó. Lời bị lệch đều: bấm **Sửa lời**, thêm dòng đầu `[offset:-18000]` để lời hiện trễ hơn 18 giây (số dương là sớm hơn, tính bằng mili giây).
- Lời thường (không có mốc thời gian) chỉ hiện để đọc, không chạy theo nhạc.
- Xóa lời: bấm **Sửa lời**, xóa hết chữ rồi lưu.

## Đồng bộ giữa các máy

Vào **Library → Đồng bộ giữa các máy**, nhập mã đồng bộ một lần trên mỗi máy. Nhạc và lời được lưu trong D1 trên Cloudflare; bản sửa sau cùng thắng, xóa ở một máy là xóa ở mọi máy đã bật.

Tạo hoặc đổi mã (đổi xong, mọi máy phải nhập mã mới):

```bash
npm run set-sync-code
```

Mã chỉ hiện trong terminal, không commit vào repo. Gói miễn phí của D1 chứa 500 MB, tức khoảng 85 bài cỡ 4 MB.

Dựng trên tài khoản Cloudflare khác:

1. `npx wrangler@4 login`, rồi `npx wrangler@4 d1 create soul-music-sync`; dán `database_id` vào `sync/wrangler.jsonc`, sửa `ALLOWED_ORIGIN` nếu trang ở địa chỉ khác.
2. `npx wrangler@4 d1 migrations apply DB --remote -c sync/wrangler.jsonc`
3. `npx wrangler@4 deploy -c sync/wrangler.jsonc`; dán địa chỉ Worker vào `src/data/sync.ts`.
4. `npm run set-sync-code`

Worker không tự deploy khi push: sửa `sync/worker.js` thì chạy lại bước 3.

## Mật khẩu

```bash
npm run set-password
```

Nhập mật khẩu (từ 8 ký tự), rồi commit và push. Để trống để tắt khóa. Trang nhớ thiết bị đã nhập đúng; vào **Library → Khóa trang** để khóa lại.

Đây chỉ là lớp khóa giao diện, chặn người vô tình mở link. Repo công khai nên mã nguồn và mọi file trong `public/` vẫn tải trực tiếp được. Đừng dùng mật khẩu bạn đang dùng ở nơi khác, và đừng đưa file riêng tư vào repo.

## Thêm bài mới vào trang (công khai)

1. Chép file nhạc vào `public/music/`, ảnh bìa vuông (khoảng 800×800) vào `public/covers/`.
2. Thêm một mục vào danh sách trong `src/data/songs.ts`:

```ts
{
  id: 'ten-bai-hat',               // duy nhất, không đổi về sau
  title: 'Tên Bài Hát',
  artist: 'Nghệ sĩ',
  cover: 'covers/ten-bai-hat.jpg', // không có "public/" hay "/" ở đầu
  audio: 'music/ten-bai-hat.mp3',
  duration: 245,                   // giây; 4:05 = 4 * 60 + 5
},
```

Lưu ý:

- Đặt tên file không dấu, không khoảng trắng. GitHub Pages phân biệt chữ hoa và chữ thường.
- `duration` dùng để hiển thị trước khi file được tải. Khi mở bài, player tự lấy thời lượng thật.
- MP3 hoặc M4A (AAC) chạy trên mọi trình duyệt. GitHub từ chối file trên 100 MB.
- Thiếu file nhạc thì player báo đường dẫn cần kiểm tra; thiếu ảnh bìa thì hiện biểu tượng thay thế.

## Deploy lên GitHub Pages

1. Tạo repository trống trên GitHub.
2. Vào **Settings → Pages → Build and deployment**, chọn **Source: GitHub Actions**.
3. Đẩy code lên nhánh `main`:

```bash
git init -b main
git add .
git commit -m "Soul music player"
git remote add origin https://github.com/<tên-bạn>/<tên-repo>.git
git push -u origin main
```

Mỗi lần push lên `main`, `.github/workflows/deploy.yml` tự build và deploy. Địa chỉ: `https://<tên-bạn>.github.io/<tên-repo>/`. Không cần sửa base path khi đổi tên repo.

> Trang và file nhạc trên GitHub Pages thường là công khai: ai có đường dẫn cũng nghe và tải được. Chỉ đưa lên nhạc bạn có quyền chia sẻ.

## Cấu trúc

```
public/music, public/covers   File nhạc và ảnh bìa
src/data/songs.ts             Danh sách bài hát
src/player/                   Logic phát nhạc, lưu trạng thái, phím Space
src/components/               Giao diện
src/sync/, sync/              Đồng bộ: phần trên trang và Cloudflare Worker
```
