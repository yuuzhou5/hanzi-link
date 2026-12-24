import { Graph } from './graph.svelte'
import { reject, type Rejection } from './rules'

export const TURN_MS = 30_000
const SEEDS = ['学生', '天气', '朋友', '中国', '音乐', '时间', '水果', '电脑']
const RECORD_KEY = 'hanziBest'

type Phase = 'ready' | 'playing' | 'paused' | 'over'

const REASONS: Record<Rejection, (word: string) => string> = {
  'too-short': () => 'Digite pelo menos dois hanzi',
  used: (word) => `${word} já está na teia`,
  'no-link': () => 'Use um hanzi de qualquer palavra da teia',
  unknown: (word) => `${word} não está no dicionário`,
}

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

export class Game {
  graph = $state.raw(new Graph())
  words = $derived(this.graph.nodes.map((n) => n.word))
  phase = $state<Phase>('ready')
  remaining = $state(TURN_MS)
  record = $state(readRecord())
  message = $state.raw({ text: '', bad: false })
  points = $derived(this.words.length - 1)

  private deadline = 0
  private seed: number

  constructor(
    private dictionary: ReadonlySet<string>,
    seed = Math.floor(Math.random() * SEEDS.length),
  ) {
    this.seed = seed
    this.restart()
  }

  restart() {
    const first = SEEDS[this.seed++ % SEEDS.length]!
    this.graph = new Graph()
    this.graph.add(first)
    this.phase = 'ready'
    this.remaining = TURN_MS
    this.message = { text: 'O tempo começa quando você digitar', bad: false }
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
    if (this.phase !== 'playing') return
    this.remaining = Math.max(0, this.deadline - performance.now())
    if (this.remaining) return
    this.phase = 'over'
    this.message = { text: 'Fim de jogo', bad: false }
  }

  /** Devolve true se a palavra entrou na teia. */
  submit(input: string): boolean {
    this.start()
    this.tick()
    if (this.phase !== 'playing') return false
    const word = input.trim()
    const reason = reject(word, this.words, this.dictionary)
    if (reason) {
      this.message = { text: REASONS[reason](word), bad: true }
      return false
    }
    const near = this.graph.add(word)
    if (this.points > this.record) {
      this.record = this.points
      saveRecord(this.record)
    }
    this.deadline = performance.now() + TURN_MS
    this.remaining = TURN_MS
    const target = near.length === 1 ? near[0]!.word : `${near.length} palavras`
    this.message = { text: `${word} ligada a ${target}`, bad: false }
    return true
  }
}
