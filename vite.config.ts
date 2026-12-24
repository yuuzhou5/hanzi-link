import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// base relativa: o build funciona em qualquer subpasta
export default defineConfig({ base: './', plugins: [svelte()] })
