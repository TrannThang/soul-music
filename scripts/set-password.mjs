// Đặt mật khẩu vào trang: npm run set-password
// Chỉ ghi mã băm vào src/data/password.json, không lưu mật khẩu gốc.
import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'

const ITERATIONS = 600_000 // phải khớp với src/lock.ts
const MIN_LENGTH = 8

// Không in lại những gì đang gõ.
const silent = new Writable({ write: (_chunk, _encoding, done) => done() })
const input = createInterface({
  input: process.stdin,
  output: silent,
  terminal: Boolean(process.stdin.isTTY),
})
input.on('SIGINT', () => process.exit(130))
const lines = input[Symbol.asyncIterator]()

async function ask(question) {
  process.stdout.write(question)
  const { value = '' } = await lines.next()
  process.stdout.write('\n')
  return value
}

function save(salt, hash) {
  const file = new URL('../src/data/password.json', import.meta.url)
  writeFileSync(file, JSON.stringify({ salt, hash }, null, 2) + '\n')
}

const password = await ask('Mật khẩu mới (chữ gõ vào sẽ không hiện; để trống để tắt khóa): ')
if (password === '') {
  save('', '')
  console.log('Đã tắt khóa.')
} else if (password.length < MIN_LENGTH) {
  console.error(`Mật khẩu cần ít nhất ${MIN_LENGTH} ký tự. Chưa thay đổi gì.`)
  process.exitCode = 1
} else if ((await ask('Nhập lại: ')) !== password) {
  console.error('Hai lần nhập không khớp. Chưa thay đổi gì.')
  process.exitCode = 1
} else {
  const salt = randomBytes(16)
  save(
    salt.toString('hex'),
    pbkdf2Sync(password.normalize('NFC'), salt, ITERATIONS, 32, 'sha256').toString('hex'),
  )
  console.log('Đã đặt mật khẩu. Commit và push để áp dụng lên trang.')
}
input.close()
