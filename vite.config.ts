import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { dictionaryFiles } from './build/dictionary-plugin.ts'

export default defineConfig({
  // base relativa: o build funciona em qualquer subpasta
  base: './',
  plugins: [svelte(), dictionaryFiles()],
})
