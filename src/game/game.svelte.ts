import { Graph } from './graph.svelte'
import { reject, type Rejection } from './rules'
import { SEEDS } from './seeds'

export const TURN_MS = 30_000
/** Prazo desde o último acerto para a próxima palavra continuar o combo. */
export const COMBO_MS = 6_000
const RECORD_KEY = 'hanziBest'

type Phase = 'ready' | 'playing' | 'paused' | 'over'

/** `has` devolve undefined quando a resposta ainda não chegou; `check` espera por ela. */
export interface WordSource {
  has(word: string): boolean | undefined
  check(word: string): Promise<boolean>
  loadSeed(seed: string): Promise<void>
}

export type GameMessage =
  | { kind: 'start' }
  | { kind: 'over' }
  | { kind: 'checking'; word: string }
  | { kind: 'rejected'; reason: Rejection; word: string }
  | { kind: 'accepted'; word: string; linked: string[] }

function readRecord(): number {
  try {
    return Number(localStorage.getItem(RECORD_KEY)) || 0
  } catch {
    return 0
  }
}
function saveRecord(value: number) {
  try {
    localStorage.setItem(RECORD_KEY, String(value))
  } catch {
    // sem armazenamento, o recorde vale só até fechar a página
  }
}

const USE_PREFIX = 'hanziWordUses:'

function readUses(word: string) {
  const count = Number(localStorage.getItem(USE_PREFIX + word))
  return Number.isSafeInteger(count) && count > 0 ? count : 0
}

export class Game {
  graph = $state.raw(new Graph())
  words = $derived(this.graph.nodes.map((n) => n.word))
  phase = $state<Phase>('ready')
  remaining = $state(TURN_MS)
  record = $state(readRecord())
  message = $state.raw<GameMessage>({ kind: 'start' })
  points = $derived(this.words.length - 1)

  /** Acertos seguidos dentro do prazo; o primeiro conta 1. */
  combo = $state(0)
  bestCombo = $state(0)
  /** Quanto resta do prazo do combo, de 1 a 0. */
  comboLeft = $derived(Math.max(0, 1 - (TURN_MS - this.remaining) / COMBO_MS))

  /** Há uma palavra esperando o dicionário; o relógio fica parado. */
  checking = $state(false)

  lastUses = $state(0)
  private sessionUses = new Map<string, number>()

  private countWordUse(word: string) {
    let count = this.sessionUses.get(word) ?? 0
    try {
      count = Math.max(count, readUses(word))
      localStorage.setItem(USE_PREFIX + word, String(count + 1))
    } catch {
      // Mantém os acertos desta sessão mesmo sem armazenamento.
    }
    this.sessionUses.set(word, count + 1)
    this.lastUses = count + 1
  }

  wordRanking() {
    const counts = new Map(this.sessionUses)
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (!key?.startsWith(USE_PREFIX)) continue
        const word = key.slice(USE_PREFIX.length)
        const count = readUses(word)
        if (word && count > (counts.get(word) ?? 0)) counts.set(word, count)
      }
    } catch {
      // O histórico local pode estar bloqueado.
    }
    return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'zh-CN'))
  }

  private round = 0
  private deadline = 0
  private seed: number

  constructor(
    private dictionary: WordSource,
    seed = Math.floor(Math.random() * SEEDS.length),
  ) {
    this.seed = seed
    this.restart()
  }

  restart() {
    const first = SEEDS[this.seed++ % SEEDS.length]!
    this.graph = new Graph()
    this.graph.add(first)
    this.round++
    this.checking = false
    this.combo = 0
    this.bestCombo = 0
    // se falhar, o dicionário completo responde quando chegar
    this.dictionary.loadSeed(first).catch(() => {})
    this.phase = 'ready'
    this.remaining = TURN_MS
    this.message = { kind: 'start' }
  }

  /** Começa ou retoma a contagem. */
  start() {
    if (this.phase !== 'ready' && this.phase !== 'paused') return
    this.deadline = performance.now() + this.remaining
    this.phase = 'playing'
  }

  pause() {
    this.tick()
    if (this.phase === 'playing') this.phase = 'paused'
  }

  resume() {
    if (this.phase === 'paused') this.start()
  }

  tick() {
    if (this.phase !== 'playing' || this.checking) return
    this.remaining = Math.max(0, this.deadline - performance.now())
    if (this.remaining) return
    this.phase = 'over'
    this.message = { kind: 'over' }
  }

  /**
   * Devolve true se a palavra entrou na teia, ou uma promessa disso quando
   * ainda falta baixar a parte do dicionário que decide.
   */
  submit(input: string): boolean | Promise<boolean> {
    if (this.checking) return false
    this.start()
    this.tick()
    if (this.phase !== 'playing') return false
    const word = input.trim()
    const reason = reject(word, this.words, this.dictionary)
    return reason === 'pending' ? this.wait(word) : this.settle(word, reason)
  }

  private async wait(word: string): Promise<boolean> {
    const round = this.round
    this.checking = true
    this.message = { kind: 'checking', word }
    const known = await this.dictionary.check(word)
    if (round !== this.round) return false // a partida recomeçou enquanto isso
    this.checking = false
    this.deadline = performance.now() + this.remaining
    return this.settle(word, known ? null : 'unknown')
  }

  private settle(word: string, reason: Rejection | null): boolean {
    if (reason) {
      this.message = { kind: 'rejected', reason, word }
      return false
    }
    this.combo = this.comboLeft > 0 ? this.combo + 1 : 1
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    const near = this.graph.add(word)
    this.countWordUse(word)
    if (this.points > this.record) {
      this.record = this.points
      saveRecord(this.record)
    }
    this.deadline = performance.now() + TURN_MS
    this.remaining = TURN_MS
    this.message = { kind: 'accepted', word, linked: near.map((n) => n.word) }
    return true
  }
}
