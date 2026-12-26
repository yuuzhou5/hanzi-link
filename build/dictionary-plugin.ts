import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { encodeWords } from '../src/game/codec.ts'
import type { DictionaryFiles } from '../src/game/dictionary.ts'
import { shares } from '../src/game/rules.ts'
import { SEEDS } from '../src/game/seeds.ts'

const ID = 'virtual:dictionary-files'
const source = fileURLToPath(new URL('../data/words.txt', import.meta.url))

function generate() {
  const words = [...new Set(readFileSync(source, 'utf8').split('\n').filter(Boolean))]
  const assets = new Map<string, string>()
  const add = (name: string, list: string[]) => {
    const content = encodeWords(list)
    const hash = createHash('sha256').update(content).digest('hex').slice(0, 10)
    const url = `assets/${name}-${hash}.txt`
    assets.set(url, content)
    return { url, size: Buffer.byteLength(content), count: list.length }
  }
  const files: DictionaryFiles = {
    full: add('words', words),
    seeds: Object.fromEntries(
      SEEDS.map((seed, i) => [seed, add(`seed-${i}`, words.filter((w) => shares(w, seed)))]),
    ),
  }
  return { assets, files }
}

/** Gera, a partir de data/words.txt, os arquivos que o jogo baixa. */
export function dictionaryFiles(): Plugin {
  let cache: ReturnType<typeof generate> | undefined
  const generated = () => (cache ??= generate())
  return {
    name: 'dictionary-files',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load: (id) =>
      id === `\0${ID}` ? `export default ${JSON.stringify(generated().files)}` : undefined,
    generateBundle() {
      if (this.environment.config.consumer === 'server') return
      for (const [fileName, content] of generated().assets) {
        this.emitFile({ type: 'asset', fileName, source: content })
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0]?.slice(1) ?? ''
        if (!/^assets\/(words|seed)-/.test(path)) return next()
        const content = generated().assets.get(path)
        if (content === undefined) return next()
        response.setHeader('Content-Type', 'text/plain; charset=utf-8')
        response.end(content)
      })
    },
  }
}
