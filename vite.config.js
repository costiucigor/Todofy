import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Icons from "unplugin-icons/vite";
import { crx } from '@crxjs/vite-plugin'
import manifest from './manifest.json' assert { type: 'json' } // Node >=17

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [vue(), crx({ manifest }), Icons({compiler: "vue3"})],
  build: {
    // The dev server writes its own extension files: keep them away from dist/,
    // which is the copy loaded in Chrome and kept fresh by `npm run watch`
    outDir: command === 'serve' ? '.crx-dev' : 'dist',
  },
}))
