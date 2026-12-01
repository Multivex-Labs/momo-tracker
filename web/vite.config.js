import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// server.fs.allow ['..'] inaruhusu web/ isome ../src (parser, summary, categories)
export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: ['..'] } },
});
