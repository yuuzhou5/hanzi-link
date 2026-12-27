import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { COMBO_MS, Game, TURN_MS, type WordSource } from './game.svelte'
import { Graph } from './graph.svelte'
import { reject } from './rules'

const words = new Set(['学生', '生日', '学校', '日记', '大学'])
const dictionary: WordSource = {
  has: (word) => words.has(word),
  check: async (word) => words.has(word),
  loadSeed: async () => {},
}

/** Dicionário que só responde quando o teste manda. */
function slow() {
  let answer!: (known: boolean) => void
  const source: WordSource = {
    has: () => undefined,
    check: () => new Promise((resolve) => (answer = resolve)),
    loadSeed: async () => {},
  }
  return { source, answer: (known: boolean) => answer(known) }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('recusa palavras inválidas pelo motivo certo', () => {
  const web = ['学生', '生日']
  expect(reject('生', web, dictionary)).toBe('too-short')
  expect(reject('shengri', web, dictionary)).toBe('too-short')
  expect(reject('学生', web, dictionary)).toBe('used')
  expect(reject('中国', web, dictionary)).toBe('no-link')
  expect(reject('生校', web, dictionary)).toBe('unknown')
  expect(reject('日记', web, dictionary)).toBeNull()
})

test('liga a qualquer palavra da teia, não só à última', () => {
  const game = new Game(dictionary, 0)
  expect(game.submit('生日')).toBe(true)
  expect(game.submit('学校')).toBe(true) // só combina com 学生
  expect(game.submit('大学')).toBe(true) // combina com 学生 e 学校
  expect(game.graph.links.map((l) => l.from.word + l.to.word)).toEqual([
    '学生生日',
    '学生学校',
    '学生大学',
    '学校大学',
  ])
  expect(game.points).toBe(3)
})

test('só o acerto renova o tempo, e a partida acaba no zero', () => {
  const game = new Game(dictionary, 0)
  vi.advanceTimersByTime(60_000)
  game.tick()
  expect(game.phase).toBe('ready')

  game.start()
  vi.advanceTimersByTime(20_000)
  expect(game.submit('中国')).toBe(false)
  expect(game.remaining).toBe(10_000)
  expect(game.submit('生日')).toBe(true)
  expect(game.remaining).toBe(TURN_MS)
  vi.advanceTimersByTime(TURN_MS)
  expect(game.submit('日记')).toBe(false)
  expect(game.phase).toBe('over')
})

test('palavras dentro do prazo somam combo; recusa e pausa não o quebram', () => {
  const game = new Game(dictionary, 0)
  game.submit('生日')
  expect(game.combo).toBe(1)
  vi.advanceTimersByTime(COMBO_MS - 1)
  game.submit('中国')
  game.pause()
  vi.advanceTimersByTime(60_000)
  game.resume()
  game.submit('学校')
  expect(game.combo).toBe(2)

  vi.advanceTimersByTime(COMBO_MS)
  game.tick()
  expect(game.comboLeft).toBe(0)
  game.submit('大学')
  expect(game.combo).toBe(1)
  expect(game.bestCombo).toBe(2)

  game.restart()
  expect(game.combo).toBe(0)
  expect(game.bestCombo).toBe(0)
})

test('a pausa congela o tempo', () => {
  const game = new Game(dictionary, 0)
  game.start()
  vi.advanceTimersByTime(5_000)
  game.pause()
  vi.advanceTimersByTime(60_000)
  game.resume()
  game.tick()
  expect(game.remaining).toBe(25_000)
})

test('pausar no instante em que o tempo acaba encerra a partida', () => {
  const game = new Game(dictionary, 0)
  game.start()
  vi.advanceTimersByTime(TURN_MS)
  game.pause()
  expect(game.phase).toBe('over')
  expect(game.remaining).toBe(0)
  expect(game.message).toEqual({ kind: 'over' })
  game.resume()
  expect(game.phase).toBe('over')
})

test('a mensagem guarda dados neutros de idioma', () => {
  const game = new Game(dictionary, 0)
  expect(game.message).toEqual({ kind: 'start' })

  game.submit('生')
  expect(game.message).toEqual({ kind: 'rejected', reason: 'too-short', word: '生' })
  game.submit('学生')
  expect(game.message).toEqual({ kind: 'rejected', reason: 'used', word: '学生' })
  game.submit('中国')
  expect(game.message).toEqual({ kind: 'rejected', reason: 'no-link', word: '中国' })
  game.submit('生校')
  expect(game.message).toEqual({ kind: 'rejected', reason: 'unknown', word: '生校' })

  game.submit('生日')
  expect(game.message).toEqual({ kind: 'accepted', word: '生日', linked: ['学生'] })
  game.submit('学校')
  expect(game.message).toEqual({ kind: 'accepted', word: '学校', linked: ['学生'] })
  game.submit('大学')
  expect(game.message).toEqual({ kind: 'accepted', word: '大学', linked: ['学生', '学校'] })

  vi.advanceTimersByTime(TURN_MS)
  game.tick()
  expect(game.message).toEqual({ kind: 'over' })

  game.restart()
  expect(game.message).toEqual({ kind: 'start' })
})

test('o relógio para enquanto o dicionário não responde', async () => {
  const { source, answer } = slow()
  const game = new Game(source, 0)
  game.start()
  vi.advanceTimersByTime(10_000)
  const result = game.submit('生日')
  expect(game.message).toEqual({ kind: 'checking', word: '生日' })
  vi.advanceTimersByTime(60_000)
  game.tick()
  expect(game.phase).toBe('playing')
  expect(game.remaining).toBe(20_000)
  expect(game.submit('学校')).toBe(false)

  answer(false)
  expect(await result).toBe(false)
  expect(game.message).toEqual({ kind: 'rejected', reason: 'unknown', word: '生日' })
  vi.advanceTimersByTime(5_000)
  game.tick()
  expect(game.remaining).toBe(15_000)
})

test('a resposta que chega durante a pausa não solta o relógio', async () => {
  const { source, answer } = slow()
  const game = new Game(source, 0)
  const result = game.submit('生日')
  game.pause()
  answer(true)
  expect(await result).toBe(true)
  expect(game.phase).toBe('paused')
  vi.advanceTimersByTime(60_000)
  game.resume()
  game.tick()
  expect(game.remaining).toBe(TURN_MS)
  expect(game.words).toEqual(['学生', '生日'])
})

test('reiniciar descarta a palavra em verificação', async () => {
  const { source, answer } = slow()
  const game = new Game(source, 0)
  const result = game.submit('生日')
  game.restart()
  answer(true)
  expect(await result).toBe(false)
  expect(game.checking).toBe(false)
  expect(game.words).toHaveLength(1)
  expect(game.message).toEqual({ kind: 'start' })
})

test('a distância conta as ligações pelo caminho mais curto', () => {
  const graph = new Graph()
  for (const w of ['学生', '生日', '日记', '大学']) graph.add(w)
  const distances = graph.distances(graph.nodes.at(-1)!)
  expect([...distances].map(([n, d]) => [n.word, d])).toEqual([
    ['大学', 0],
    ['学生', 1],
    ['生日', 2],
    ['日记', 3],
  ])
})

test('a simulação assenta com a palavra inicial no centro e sem sobreposição', () => {
  const graph = new Graph()
  for (const w of ['学生', '生日', '学校', '日记', '大学', '学习', '生活']) graph.add(w)
  while (graph.moving) graph.step(true)
  expect(graph.nodes[0]).toMatchObject({ x: 0, y: 0 })
  graph.nodes.forEach((a, i) => {
    for (const b of graph.nodes.slice(0, i)) {
      const apart =
        Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= 52
      expect(apart, `${a.word} × ${b.word}`).toBe(true)
    }
  })
})
