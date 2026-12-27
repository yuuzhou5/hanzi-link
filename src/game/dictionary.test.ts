import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import files from 'virtual:dictionary-files'
import { encodeWords, WordDecoder } from './codec'
import { Dictionary, fetchWords, type DictionaryFiles, type WordFile } from './dictionary'
import { SEEDS } from './seeds'

const bytes = (text: string) => new TextEncoder().encode(text)
const fileOf = (url: string, words: string[]): WordFile => ({
  url,
  size: bytes(encodeWords(words)).length,
  count: words.length,
})
const streamOf = (chunks: Uint8Array[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk)
      controller.close()
    },
  })
const stubFetch = (respond: (url: string, init: RequestInit) => Response | Promise<Response>) => {
  const mock = vi.fn(async (url: string, init: RequestInit) => respond(url, init))
  vi.stubGlobal('fetch', mock)
  return mock
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it("should not lose or invent words in the compact format", () => {
  const words = readFileSync('data/words.txt', 'utf8').split('\n').filter(Boolean)
  const decoder = new WordDecoder()
  decoder.push(new TextDecoder().decode(bytes(encodeWords(words))))
  const decoded = decoder.end()
  expect(decoded.size).toBe(words.length)
  expect(words.every((w) => decoded.has(w))).toBe(true)
  expect(files.full.count).toBe(words.length)
  expect(Object.keys(files.seeds)).toEqual(SEEDS)
  for (const seed of SEEDS) expect(decoded.has(seed)).toBe(true)
})

it("should preserve hanzi outside the basic plane and long prefixes", () => {
  const words = ['𠀀𠀁', '𠀀𠀂', '中国中国中国中国中国人', '中国中国中国中国中国话']
  const decoder = new WordDecoder()
  decoder.push(new TextDecoder().decode(bytes(encodeWords(words))))
  expect([...decoder.end()].sort()).toEqual([...words].sort())
  expect(() => encodeWords(['A股'])).toThrow('inválida')
})

it("should accept chunks split at any byte with progress up to 1", async () => {
  const words = ['学校', '学校里', '学生', '生日']
  const data = bytes(encodeWords(words))
  stubFetch(() => new Response(streamOf([...data].map((b) => Uint8Array.of(b)))))
  const progress: number[] = []
  const result = await fetchWords(fileOf('x', words), (p) => progress.push(p))
  expect([...result].sort()).toEqual([...words].sort())
  expect(progress).toEqual([...progress].sort((a, b) => a - b))
  expect(progress.at(-1)).toBe(1)
})

it("should still load without a body", async () => {
  const words = ['学生', '生日']
  stubFetch(() => ({ ok: true, body: null, text: async () => encodeWords(words) }) as Response)
  expect((await fetchWords(fileOf('x', words))).size).toBe(2)
})

it("should reject on HTTP errors, incomplete files, and stalled connections", async () => {
  const file = fileOf('x', ['学生', '生日'])
  stubFetch(() => new Response('', { status: 500 }))
  await expect(fetchWords(file)).rejects.toThrow('HTTP 500')
  stubFetch(() => new Response(encodeWords(['学生'])))
  await expect(fetchWords(file)).rejects.toThrow('incompleto')
  stubFetch(
    (_, init) =>
      new Promise((_, fail) => init.signal!.addEventListener('abort', () => fail(new Error('parou')))),
  )
  const stalled = expect(fetchWords(file)).rejects.toThrow('parou')
  await vi.advanceTimersByTimeAsync(20_000)
  await stalled
})

const seedWords = ['学生', '学校', '生日']
const fullWords = [...seedWords, '日记', '中国']
const manifest: DictionaryFiles = {
  full: fileOf('full', fullWords),
  seeds: { 学生: fileOf('seed', seedWords) },
}

it("should answer from the seed and wait for the full dictionary only when needed", async () => {
  let fails = 2
  stubFetch((url) => {
    if (url === 'seed') return new Response(encodeWords(seedWords))
    return fails-- > 0 ? new Response('', { status: 503 }) : new Response(encodeWords(fullWords))
  })
  const dictionary = new Dictionary(manifest)
  await dictionary.loadSeed('学生')
  expect(dictionary.has('生日')).toBe(true)
  expect(dictionary.has('生校')).toBe(false) // tem 生: a parte inicial já decide
  expect(dictionary.has('日记')).toBeUndefined()

  const answers = Promise.all([dictionary.check('日记'), dictionary.check('日国')])
  const full = dictionary.loadFull()
  await vi.advanceTimersByTimeAsync(3_000) // duas falhas: espera 1 s e depois 2 s
  await full
  expect(await answers).toEqual([true, false])
  expect(dictionary.has('中国')).toBe(true)
})

it("should give up on the seed after three attempts", async () => {
  const mock = stubFetch(() => new Response('', { status: 500 }))
  const failed = expect(new Dictionary(manifest).loadSeed('学生')).rejects.toThrow('HTTP 500')
  await vi.advanceTimersByTimeAsync(3_000)
  await failed
  expect(mock).toHaveBeenCalledTimes(3)
})
