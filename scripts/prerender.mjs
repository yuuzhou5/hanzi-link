import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { build } from 'vite'

const outDir = await mkdtemp('.prerender-')
try {
  await build({
    build: { ssr: 'src/entry-server.ts', outDir, copyPublicDir: false },
  })
  const { prerender, labels } = await import(`../${outDir}/entry-server.js`)
  await build({
    configFile: false,
    define: { __LOADING_LABELS__: JSON.stringify(labels) },
    build: {
      outDir,
      emptyOutDir: false,
      copyPublicDir: false,
      lib: { name: 'LoadingLocale', entry: 'src/loading-locale.ts', formats: ['iife'], fileName: () => 'locale.js' },
    },
  })
  const script = await readFile(`${outDir}/locale.js`, 'utf8')
  const file = 'dist/index.html'
  const html = await readFile(file, 'utf8')
  const root = '<div id="app"></div>'
  if (!html.includes(root)) throw new Error('Elemento #app ausente no HTML gerado')
  // O navegador pode pintar o HTML antes de receber o script em conexões lentas.
  const app = `<div id="app" hidden>${prerender()}</div>`
  const inline = script.replace(/<\/script/gi, '<\\/script')
  await writeFile(file, html.replace(root, () => `${app}<script>${inline}</script>`))
} finally {
  await rm(outDir, { recursive: true, force: true })
}
