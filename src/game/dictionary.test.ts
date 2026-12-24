import { afterEach, expect, test, vi } from 'vitest'
import { loadDictionary } from './dictionary'

const encoder = new TextEncoder()

function streamOf(chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk)
      controller.close()
    },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test('decodifica caractere multi-byte dividido entre blocos', async () => {
  const bytes = encoder.encode('学生\n生日\n学校\n')
  const chunks = [bytes.slice(0, 1), bytes.slice(1, 4), bytes.slice(4, 8), bytes.slice(8)]
  vi.stubGlobal('fetch', vi.fn(async () => new Response(streamOf(chunks))))

  const progress: number[] = []
  const words = await loadDictionary((p) => progress.push(p))
  expect([...words]).toEqual(['学生', '生日', '学校', ''])
  expect(progress.at(-1)).toBe(1)
  expect(progress.every((p, i) => p > 0 && p <= 1 && (i === 0 || p >= progress[i - 1]!))).toBe(
    true,
  )
})

test('progresso é monotônico e termina em 1', async () => {
  const bytes = encoder.encode('学生\n生日\n学校')
  const chunks = Array.from({ length: 3 }, (_, i) => bytes.slice(i * 5, (i + 1) * 5))
  vi.stubGlobal('fetch', vi.fn(async () => new Response(streamOf(chunks))))

  const progress: number[] = []
  await loadDictionary((p) => progress.push(p))
  expect(progress.length).toBeGreaterThan(0)
  for (let i = 1; i < progress.length; i++) {
    expect(progress[i]).toBeGreaterThanOrEqual(progress[i - 1]!)
  }
  expect(progress.at(-1)).toBe(1)
})

test('erro HTTP rejeita', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })))
  await expect(loadDictionary()).rejects.toThrow('HTTP 500')
})

test('erro no meio do stream rejeita', async () => {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode('学生'))
      controller.error(new Error('rede caiu'))
    },
  })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(stream)))
  await expect(loadDictionary()).rejects.toThrow('rede caiu')
})

test('sem body ainda carrega o dicionário', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      status: 200,
      body: null,
      text: async () => '学生\n生日',
    })),
  )
  const progress: number[] = []
  const words = await loadDictionary((p) => progress.push(p))
  expect([...words]).toEqual(['学生', '生日'])
  expect(progress).toEqual([1])
})

test('total menor que os bytes reais fica limitado a 1', async () => {
  const chunk = new Uint8Array(1 << 20).fill(97)
  let left = Math.ceil(__WORDS_SIZE__ / chunk.byteLength) + 1
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (left-- > 0) controller.enqueue(chunk)
      else controller.close()
    },
  })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(stream)))

  const progress: number[] = []
  await loadDictionary((p) => progress.push(p))
  expect(progress.every((p) => p <= 1)).toBe(true)
  expect(progress.at(-1)).toBe(1)
})
