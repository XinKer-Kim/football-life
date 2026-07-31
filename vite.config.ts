import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages의 저장소 하위 경로에서도 JS/CSS 경로가 깨지지 않도록 상대 경로로 생성합니다.
  base: './',
  build: { emptyOutDir: false }
});
