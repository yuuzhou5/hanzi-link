import { statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// tamanho real do dicionário descompactado, calculado no build
const wordsSize = statSync(fileURLToPath(new URL('./public/words.txt', import.meta.url))).size

export default defineConfig({
  // base relativa: o build funciona em qualquer subpasta
  base: './',
  plugins: [svelte()],
  define: { __WORDS_SIZE__: JSON.stringify(wordsSize) },
})
