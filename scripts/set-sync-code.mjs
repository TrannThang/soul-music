// Tạo mã đồng bộ ngẫu nhiên và đặt vào Worker: npm run set-sync-code
// Mã chỉ hiện trong terminal này, không ghi vào file nào trong repo.
import { spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789' // bỏ các ký tự dễ nhầm: i, l, o, 0, 1
const group = () => Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
const code = Array.from({ length: 4 }, group).join('-')

const { status } = spawnSync('npx --yes wrangler@4 secret put SYNC_CODE -c sync/wrangler.jsonc', {
  input: code,
  shell: true,
  stdio: ['pipe', 'inherit', 'inherit'],
})
if (status !== 0) {
  console.error('\nChưa đặt được mã. Kiểm tra đăng nhập bằng: npx wrangler@4 login')
  process.exit(1)
}
console.log(`\nMã đồng bộ: ${code}\nNhập mã này ở Library trên từng máy. Lưu lại, vì không xem lại được.`)
