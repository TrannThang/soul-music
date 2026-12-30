import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Đường dẫn tương đối: chạy đúng với mọi tên repo (user.github.io/<repo>/)
  // lẫn tên miền riêng, không phải sửa cấu hình khi đổi tên repo.
  base: './',
  plugins: [react(), tailwindcss()],
})
