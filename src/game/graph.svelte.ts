import { shares } from './rules'

export const BOX_HEIGHT = 52
const LINK_LENGTH = 125
const GAP = 22
const SETTLED = 0.004

export interface WordNode {
  word: string
  width: number
  x: number
  y: number
  vx: number
  vy: number
  degree: number
}
export interface WordLink {
  from: WordNode
  to: WordNode
}

/**
 * A teia e a simulação de forças que a organiza. Não depende do DOM.
 * As listas são reativas; as posições não, porque mudam a cada quadro.
 */
export class Graph {
  nodes = $state.raw<WordNode[]>([])
  links = $state.raw<WordLink[]>([])
  private alpha = 0

  get moving() {
    return this.alpha > SETTLED
  }

  /** Adiciona a palavra, liga a todas que combinam e devolve essas palavras. */
  add(word: string): WordNode[] {
    const near = this.nodes.filter((n) => shares(word, n.word))
    const index = this.nodes.length
    const node: WordNode = {
      word,
      width: [...word].length * 25 + 36,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      degree: near.length,
    }
    if (near.length) {
      // nasce ao lado das palavras ligadas, afastando-se do centro
      for (const n of near) {
        node.x += n.x / near.length
        node.y += n.y / near.length
      }
      const angle =
        Math.hypot(node.x, node.y) > 40
          ? Math.atan2(node.y, node.x) + (index % 2 ? 0.5 : -0.5)
          : index * 2.4
      node.x += Math.cos(angle) * 130
      node.y += Math.sin(angle) * 130
    }
    for (const n of near) n.degree++
    this.nodes = [...this.nodes, node]
    this.links = [...this.links, ...near.map((from) => ({ from, to: node }))]
    this.alpha = 1
    return near
  }

  /** Quantas ligações separam cada palavra de `start`. */
  distances(start: WordNode): Map<WordNode, number> {
    const found = new Map([[start, 0]])
    // o Map também percorre o que entra durante o laço: é a fila da busca em largura
    for (const [node, distance] of found) {
      for (const { from, to } of this.links) {
        const next = from === node ? to : to === node ? from : undefined
        if (next && !found.has(next)) found.set(next, distance + 1)
      }
    }
    return found
  }

  /** Avança um quadro. `wide` espalha a teia na horizontal. */
  step(wide: boolean) {
    const { nodes, links, alpha } = this
    for (const { from: a, to: b } of links) {
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const f = (((d - LINK_LENGTH) / d) * alpha * 0.35) / Math.min(a.degree, b.degree)
      a.vx += dx * f
      a.vy += dy * f
      b.vx -= dx * f
      b.vy -= dy * f
    }
    nodes.forEach((a, i) => {
      for (const b of nodes.slice(0, i)) {
        const dx = a.x - b.x || 0.1
        const dy = a.y - b.y || 0.1
        const f = (900 * alpha) / Math.max(900, dx * dx + dy * dy)
        a.vx += dx * f
        a.vy += dy * f
        b.vx -= dx * f
        b.vy -= dy * f
        const overlapX = (a.width + b.width) / 2 + GAP - Math.abs(dx)
        const overlapY = BOX_HEIGHT + GAP - Math.abs(dy)
        if (overlapX <= 0 || overlapY <= 0) continue
        if (overlapX < overlapY) {
          const push = Math.sign(dx) * overlapX * 0.2
          a.x += push
          b.x -= push
        } else {
          const push = Math.sign(dy) * overlapY * 0.2
          a.y += push
          b.y -= push
        }
      }
    })
    for (const n of nodes) {
      n.vx = (n.vx - n.x * alpha * (wide ? 0.02 : 0.06)) * 0.6
      n.vy = (n.vy - n.y * alpha * (wide ? 0.06 : 0.02)) * 0.6
      n.x += n.vx
      n.y += n.vy
    }
    // a palavra inicial fica sempre no centro
    if (nodes[0]) Object.assign(nodes[0], { x: 0, y: 0, vx: 0, vy: 0 })
    this.alpha *= 0.98
  }
}
