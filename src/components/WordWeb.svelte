<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { BOX_HEIGHT, type Graph, type WordLink, type WordNode } from '../game/graph.svelte'
  import { shares } from '../game/rules'
  import { i18n } from '../i18n/locale.svelte'
  import { messages } from '../i18n/messages'

  interface Props {
    graph: Graph
    typed: string
    /** Acertos seguidos; do x5 em diante, a palavra nova solta uma onda. */
    combo: number
    /** Partida encerrada: enquadra a teia inteira. */
    overview: boolean
    /** Faixa vertical livre entre o cronômetro e o campo de texto. */
    area: () => { top: number; bottom: number }
  }
  let { graph, typed, combo, overview, area }: Props = $props()

  const MIN_ZOOM = 0.2
  const WAVE_COMBO = 5
  /** Tempo que a onda leva para atravessar cada ligação. */
  const WAVE_STEP = 110
  const still = new MediaQuery('prefers-reduced-motion: reduce')
  const phone = new MediaQuery('(max-width: 600px), (pointer: coarse) and (max-height: 500px)')
  // zoom da palavra inicial sozinha, máximo da teia e mínimo com texto legível
  const zooms = $derived(
    phone.current
      ? { alone: 1.2, max: 0.85, readable: 0.55 }
      : { alone: 1.8, max: 1.25, readable: 0.62 },
  )

  const nodes = $derived(graph.nodes)
  const links = $derived(graph.links)
  const t = $derived(messages[i18n.locale])

  let svg: SVGSVGElement
  let cameraEl: SVGGElement
  const nodeEls = new Map<WordNode, SVGGElement>()
  const linkEls = new Map<WordLink, SVGLineElement>()

  // Posições mudam a cada quadro e vão direto para o DOM, fora da reatividade.
  const camera = { x: 0, y: 0, k: 1 }
  let follow = true
  let frame = 0

  const box = ({ width }: WordNode) => ({
    x: -width / 2,
    y: -BOX_HEIGHT / 2,
    width,
    height: BOX_HEIGHT,
    rx: 8,
  })

  const register =
    <K, E extends Element>(map: Map<K, E>, key: K) =>
    (el: E) => {
      map.set(key, el)
      return () => map.delete(key)
    }

  function viewport() {
    const { top, bottom } = area()
    return {
      cx: innerWidth / 2,
      cy: (top + bottom) / 2,
      width: innerWidth - 40,
      height: Math.max(80, bottom - top),
    }
  }

  function redraw() {
    frame ||= requestAnimationFrame(render)
  }

  function moveCamera(view: ReturnType<typeof viewport>): boolean {
    const halfW = Math.max(...graph.nodes.map((n) => Math.abs(n.x) + n.width / 2))
    const halfH = Math.max(...graph.nodes.map((n) => Math.abs(n.y) + BOX_HEIGHT / 2))
    const fit = Math.min(
      graph.nodes.length === 1 ? zooms.alone : zooms.max,
      view.width / 2 / halfW,
      view.height / 2 / halfH,
    )
    // se a teia não couber com texto legível, segue a última palavra
    const k = Math.max(overview ? MIN_ZOOM : zooms.readable, fit)
    const last = graph.nodes.at(-1)!
    const x = halfW * k > view.width / 2 + 1 ? -last.x * k : 0
    const y = halfH * k > view.height / 2 + 1 ? -last.y * k : 0
    const ease = still.current ? 1 : 0.1
    camera.x += (x - camera.x) * ease
    camera.y += (y - camera.y) * ease
    camera.k += (k - camera.k) * ease
    return Math.abs(camera.k - k) > 0.001 || Math.hypot(camera.x - x, camera.y - y) > 0.3
  }

  function render() {
    frame = 0
    const wide = innerWidth > innerHeight
    if (still.current) while (graph.moving) graph.step(wide)
    else if (graph.moving) graph.step(wide)

    const view = viewport()
    const cameraMoving = follow && moveCamera(view)
    cameraEl.setAttribute(
      'transform',
      `translate(${view.cx + camera.x} ${view.cy + camera.y}) scale(${camera.k})`,
    )
    for (const [n, el] of nodeEls) el.setAttribute('transform', `translate(${n.x} ${n.y})`)
    for (const [{ from, to }, el] of linkEls) {
      el.setAttribute('x1', String(from.x))
      el.setAttribute('y1', String(from.y))
      el.setAttribute('x2', String(to.x))
      el.setAttribute('y2', String(to.y))
    }
    if (graph.moving || cameraMoving) redraw()
  }

  $effect(() => {
    graph
    Object.assign(camera, { x: 0, y: 0, k: 1 })
  })
  $effect(() => {
    nodes
    overview
    follow = true
    untrack(redraw)
  })
  $effect(() => {
    // as palavras que receberam a nova ligação dão um pulinho
    const last = nodes.at(-1)
    if (still.current) return
    if (last && combo >= WAVE_COMBO) return wave(last)
    for (const { from, to } of links) {
      if (to !== last) continue
      nodeEls
        .get(from)
        ?.querySelector('.body')
        ?.animate({ transform: ['scale(1)', 'scale(1.14)', 'scale(1)'] }, 350)
    }
  })

  /** O pulinho corre pela teia a partir da palavra nova, perdendo força com a distância. */
  function wave(origin: WordNode) {
    const distances = graph.distances(origin)
    for (const [node, distance] of distances) {
      if (!distance) continue // a própria palavra nova já tem a animação de entrada
      const scale = 1 + Math.max(0.08, 0.28 - distance * 0.04)
      nodeEls
        .get(node)
        ?.querySelector('.body')
        ?.animate(
          { transform: ['scale(1)', `scale(${scale})`, 'scale(1)'] },
          { duration: 400, delay: (distance - 1) * WAVE_STEP, easing: 'ease-out' },
        )
    }
    for (const link of links) {
      if (link.to === origin) continue // ainda está sendo desenhada
      const distance = Math.min(distances.get(link.from)!, distances.get(link.to)!)
      linkEls
        .get(link)
        ?.animate(
          { strokeOpacity: [0.38, 1, 0.38] },
          { duration: 400, delay: (distance - 0.5) * WAVE_STEP, easing: 'ease-out' },
        )
    }
  }

  // Arrastar move, roda ou pinça aproxima; a próxima palavra reenquadra.
  const pointers = new Map<number, { x: number; y: number }>()

  function zoom(x: number, y: number, factor: number) {
    const { cx, cy } = viewport()
    const k = Math.max(MIN_ZOOM, Math.min(3, camera.k * factor))
    const ratio = k / camera.k
    camera.x = x - cx - (x - cx - camera.x) * ratio
    camera.y = y - cy - (y - cy - camera.y) * ratio
    camera.k = k
    follow = false
    redraw()
  }
  function onpointerdown(e: PointerEvent) {
    svg.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  function onpointermove(e: PointerEvent) {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const now = { x: e.clientX, y: e.clientY }
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      const before = Math.hypot(p.x - other.x, p.y - other.y) || 1
      zoom(other.x, other.y, Math.hypot(now.x - other.x, now.y - other.y) / before)
    } else {
      camera.x += now.x - p.x
      camera.y += now.y - p.y
      follow = false
      redraw()
    }
    pointers.set(e.pointerId, now)
  }
  const release = (e: PointerEvent) => pointers.delete(e.pointerId)

  onMount(() => {
    const onwheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)))
    }
    // o Svelte registraria a roda como passiva, sem preventDefault
    svg.addEventListener('wheel', onwheel, { passive: false })
    visualViewport?.addEventListener('resize', redraw)
    visualViewport?.addEventListener('scroll', redraw)
    return () => {
      svg.removeEventListener('wheel', onwheel)
      visualViewport?.removeEventListener('resize', redraw)
      visualViewport?.removeEventListener('scroll', redraw)
      cancelAnimationFrame(frame)
    }
  })
</script>

<svelte:window onresize={redraw} />

<!-- mousedown: arrastar a teia não tira o foco do campo de texto -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<svg
  bind:this={svg}
  role="img"
  aria-label={t.webLabel(nodes.map((n) => n.word))}
  onmousedown={(e) => e.preventDefault()}
  {onpointerdown}
  {onpointermove}
  onpointerup={release}
  onpointercancel={release}
>
  <g bind:this={cameraEl}>
    {#each links as link (link)}
      <line
        class="wire new"
        pathLength="1"
        {@attach register(linkEls, link)}
        onanimationend={(e) => {
          if (e.animationName.endsWith('fade')) e.currentTarget.classList.remove('new')
        }}
      />
    {/each}
    <g lang="zh-CN">
      {#each nodes as node, i (node)}
        <g
          class={['word', { last: i === nodes.length - 1, hit: shares(typed, node.word) }]}
          {@attach register(nodeEls, node)}
        >
          {#if i}<rect class="ring" {...box(node)} />{/if}
          <g class={['body', { pop: i > 0 }]}>
            <rect class="box" {...box(node)} />
            <text y=".36em">{node.word}</text>
          </g>
        </g>
      {/each}
    </g>
  </g>
</svg>

<style>
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    touch-action: none;
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
  }
  svg:active {
    cursor: grabbing;
  }
  .wire {
    stroke: #fff;
    stroke-opacity: 0.38;
    stroke-width: 3;
    stroke-linecap: round;
  }
  .wire.new {
    stroke-opacity: 1;
    stroke-dasharray: 1 1;
    animation:
      link 0.5s ease-in-out both,
      fade 1.2s 0.7s both;
  }
  .box {
    fill: var(--node);
    stroke: transparent;
    stroke-width: 3;
    transition:
      fill 0.3s,
      stroke 0.15s;
  }
  text {
    fill: #fff;
    text-anchor: middle;
    font-size: 24px;
    font-weight: 600;
    transition: fill 0.3s;
  }
  .last .box {
    fill: #fff;
  }
  .last text {
    fill: var(--bg);
  }
  .hit .box {
    stroke: #fff;
  }
  .last.hit .box {
    stroke: #0005;
  }
  .pop {
    animation: pop 0.45s 0.4s cubic-bezier(0.3, 1.7, 0.5, 1) backwards;
  }
  .ring {
    opacity: 0;
    fill: none;
    stroke: #fff;
    stroke-width: 3;
    animation: ring 0.7s 0.6s ease-out;
  }
  @keyframes link {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes fade {
    to {
      stroke-opacity: 0.38;
    }
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.3);
    }
  }
  @keyframes ring {
    from {
      opacity: 0.8;
      transform: scale(0.8);
    }
    to {
      opacity: 0;
      transform: scale(1.9);
    }
  }
</style>
