import { WordDecoder } from './codec'
import { shares } from './rules'

export interface WordFile {
  url: string
  /** Bytes descompactados. */
  size: number
  /** Quantidade de palavras, para reconhecer um arquivo incompleto. */
  count: number
}
export interface DictionaryFiles {
  full: WordFile
  /** Para cada palavra inicial, todas as palavras com algum hanzi dela. */
  seeds: Record<string, WordFile>
}

const STALL_MS = 20_000
const MAX_RETRY_MS = 15_000
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Baixa um arquivo de palavras. Desiste se a conexão ficar parada. */
export async function fetchWords(
  file: WordFile,
  onProgress?: (progress: number) => void,
  priority: RequestPriority = 'auto',
): Promise<Set<string>> {
  const controller = new AbortController()
  let stall: ReturnType<typeof setTimeout> | undefined
  const alive = () => {
    clearTimeout(stall)
    stall = setTimeout(() => controller.abort(), STALL_MS)
  }
  try {
    alive()
    const response = await fetch(file.url, { signal: controller.signal, priority })
    if (!response.ok) throw new Error(`${file.url}: HTTP ${response.status}`)
    const words = new WordDecoder()
    if (response.body) {
      const reader = response.body.getReader()
      const text = new TextDecoder()
      let received = 0
      for (;;) {
        alive()
        const { done, value } = await reader.read()
        if (done) break
        received += value.byteLength
        words.push(text.decode(value, { stream: true }))
        onProgress?.(Math.min(1, received / file.size))
      }
      words.push(text.decode())
    } else {
      words.push(await response.text())
    }
    const result = words.end()
    if (result.size !== file.count) throw new Error(`${file.url}: arquivo incompleto`)
    onProgress?.(1)
    return result
  } finally {
    clearTimeout(stall)
  }
}

/**
 * Dicionário que já serve para jogar antes de estar completo: primeiro chegam as
 * palavras que combinam com a inicial, e o resto vem em segundo plano.
 */
export class Dictionary {
  private full: ReadonlySet<string> | undefined
  private seeds = new Map<string, ReadonlySet<string>>()
  private loading = new Map<string, Promise<void>>()
  private waiting: (() => void)[] = []

  constructor(private files: DictionaryFiles) {}

  /** Carrega as palavras que combinam com a palavra inicial. */
  loadSeed(seed: string, onProgress?: (progress: number) => void): Promise<void> {
    const file = this.files.seeds[seed]
    if (this.full || this.seeds.has(seed) || !file) return Promise.resolve()
    let loading = this.loading.get(seed)
    if (!loading) {
      loading = this.fetchSeed(seed, file, onProgress).finally(() => this.loading.delete(seed))
      this.loading.set(seed, loading)
    }
    return loading
  }

  private async fetchSeed(seed: string, file: WordFile, onProgress?: (progress: number) => void) {
    for (let attempt = 1; ; attempt++) {
      try {
        this.seeds.set(seed, await fetchWords(file, onProgress))
        return this.changed()
      } catch (error) {
        if (attempt === 3) throw error
        await wait(attempt * 1000)
      }
    }
  }

  /** Carrega o dicionário completo, insistindo até conseguir. */
  async loadFull(): Promise<void> {
    for (let delay = 1000; !this.full; delay = Math.min(MAX_RETRY_MS, delay * 2)) {
      try {
        this.full = await fetchWords(this.files.full, undefined, 'low')
      } catch {
        await wait(delay)
      }
    }
    this.seeds.clear()
    this.changed()
  }

  /** A palavra existe? undefined quando ainda falta baixar a resposta. */
  has(word: string): boolean | undefined {
    if (this.full) return this.full.has(word)
    for (const [seed, words] of this.seeds) if (shares(word, seed)) return words.has(word)
    return undefined
  }

  /** Como `has`, mas espera a resposta chegar. */
  async check(word: string): Promise<boolean> {
    for (;;) {
      const known = this.has(word)
      if (known !== undefined) return known
      await new Promise<void>((resolve) => this.waiting.push(resolve))
    }
  }

  private changed() {
    for (const resolve of this.waiting.splice(0)) resolve()
  }
}
