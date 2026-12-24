<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { Game, TURN_MS } from '../game/game.svelte'
  import Modal from './Modal.svelte'
  import WordWeb from './WordWeb.svelte'

  let { dictionary }: { dictionary: ReadonlySet<string> } = $props()

  const game = untrack(() => new Game(dictionary))
  let typed = $state('')
  let modal = $state<'help' | 'over' | null>(null)
  let height = $state(innerHeight)

  let field: HTMLInputElement
  let status: HTMLElement
  let dock: HTMLElement

  const over = $derived(game.phase === 'over')
  const seconds = $derived(Math.ceil(game.remaining / 1000))
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

  const area = () => ({
    top: status.getBoundingClientRect().bottom + 14,
    bottom: dock.getBoundingClientRect().top - 14,
  })

  async function focusField() {
    await tick() // o campo pode ainda estar desativado
    field.focus()
  }
  function restart() {
    modal = null
    typed = ''
    game.restart()
    focusField()
  }
  function help() {
    game.pause()
    if (!over) modal = 'help'
  }
  function closeModal() {
    modal = null
    game.resume()
    focusField()
  }
  function submit(e: SubmitEvent) {
    e.preventDefault()
    if (over) return restart()
    if (game.submit(typed)) typed = ''
    field.focus()
  }
  function onkeydown(e: KeyboardEvent) {
    // o Safari dispara Enter ao confirmar o ideograma no teclado pinyin
    if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault()
  }

  $effect(() => {
    if (!over) return
    typed = ''
    modal = 'over'
  })

  onMount(() => {
    field.focus()
    const timer = setInterval(() => game.tick(), 100)
    // no iOS só o visualViewport encolhe quando o teclado abre
    const measure = () => (height = visualViewport?.height ?? innerHeight)
    measure()
    visualViewport?.addEventListener('resize', measure)
    return () => {
      clearInterval(timer)
      visualViewport?.removeEventListener('resize', measure)
    }
  })
</script>

<main class={{ over }}>
  <WordWeb graph={game.graph} {typed} overview={over} {area} />

  <div class="hud" style:height="{height}px">
    <div class="bar"><i style:transform="scaleX({game.remaining / TURN_MS})"></i></div>
    <h1>Hanzi Link</h1>
    <nav>
      <button onclick={help}>Como jogar</button>
      <button onclick={restart}>Reiniciar</button>
    </nav>

    <div class="status" bind:this={status}>
      <div class={['time', { low: game.phase === 'playing' && seconds <= 5 }]} role="timer">
        00:{String(seconds).padStart(2, '0')}
      </div>
      <div class="score">
        {plural(game.points, 'ponto', 'pontos')} · recorde {game.record}
      </div>
    </div>

    <div class="dock" bind:this={dock}>
      <div role="status">
        {#key game.message}
          <span class={['message', { bad: game.message.bad }]}>{game.message.text}</span>
        {/key}
      </div>
      <form onsubmit={submit}>
        <input
          bind:this={field}
          bind:value={typed}
          oninput={() => game.start()}
          oncompositionstart={() => game.start()}
          {onkeydown}
          disabled={over}
          lang="zh-CN"
          aria-label="Palavra em mandarim"
          placeholder="Digite em mandarim"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <button>{over ? 'Jogar de novo' : 'Enviar'}</button>
      </form>
    </div>
  </div>

  {#if modal === 'help'}
    <Modal title="Como jogar" onclose={closeModal}>
      <p>
        Digite uma palavra em chinês simplificado com dois ou mais hanzi. Ela precisa ter um hanzi em
        comum com qualquer palavra da teia e se liga a todas que combinam.
      </p>
      <p>Exemplo: de 学生 saem 生日 e 学校.</p>
      <p>
        Cada acerto vale 1 ponto e renova os 30 segundos. Arraste para mover a teia e use a roda do
        mouse ou dois dedos para dar zoom.
      </p>
      {#snippet actions()}
        <button onclick={closeModal}>Entendi</button>
      {/snippet}
    </Modal>
  {:else if modal === 'over'}
    <Modal title="Tempo esgotado" onclose={() => (modal = null)}>
      <p>
        Você ligou {plural(game.points, 'palavra', 'palavras')} a {game.words[0]}. Seu recorde é
        {game.record}.
      </p>
      {#snippet actions()}
        <button onclick={() => (modal = null)}>Ver a teia</button>
        <button onclick={restart}>Jogar de novo</button>
      {/snippet}
    </Modal>
  {/if}
</main>

<style>
  main {
    --bg: #ba4949;
    --node: color-mix(in srgb, var(--bg), #fff 16%);
    --panel: color-mix(in srgb, var(--bg), #fff 10%);
    position: fixed;
    inset: 0;
    background: var(--bg);
    transition: background-color 0.6s;
  }
  main.over {
    --bg: #397097;
  }
  .hud {
    position: absolute;
    inset: 0 0 auto;
    pointer-events: none;
  }
  .hud > * {
    position: absolute;
  }
  nav,
  form {
    pointer-events: auto;
  }

  .bar {
    inset: 0 0 auto;
    height: 4px;
    background: #0002;
  }
  .bar i {
    display: block;
    height: 100%;
    background: #fff;
    transform-origin: left;
  }
  h1 {
    left: 24px;
    top: 24px;
    margin: 0;
    font-size: 20px;
    font-weight: inherit;
  }
  nav {
    right: 24px;
    top: 20px;
    display: flex;
    gap: 8px;
  }
  nav button {
    height: 36px;
    padding: 0 12px;
    border-radius: 4px;
    background: var(--node);
    font-size: 14px;
  }
  nav button:hover {
    background: color-mix(in srgb, var(--bg), #fff 26%);
  }

  .status {
    top: 14px;
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
    white-space: nowrap;
  }
  .time {
    font-size: 76px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .time.low {
    animation: beat 1s infinite;
  }
  .score {
    margin-top: 4px;
    font-size: 15px;
  }

  .dock {
    left: 50%;
    bottom: max(20px, env(safe-area-inset-bottom));
    transform: translateX(-50%);
    width: min(520px, calc(100% - 24px));
    text-align: center;
  }
  .message {
    display: inline-block;
    min-height: 32px;
    margin-bottom: 8px;
    padding: 6px 12px;
    border-radius: 4px;
    background: var(--bg);
    font-size: 15px;
    line-height: 20px;
    transition: background-color 0.6s;
  }
  .message.bad {
    animation: shake 0.3s;
  }
  form {
    display: flex;
    gap: 12px;
    padding: 14px 14px 20px;
    border-radius: 8px;
    background: var(--panel);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 50px;
    padding: 0 16px;
    border-radius: 4px;
    background: #0000002e;
    font-size: 20px;
  }
  input::placeholder {
    color: #fffc;
    font-size: 16px;
  }
  input:focus-visible {
    outline-width: 2px;
    outline-offset: 0;
  }
  form button {
    height: 50px;
    padding: 0 22px;
    border-radius: 4px;
    background: #fff;
    color: var(--bg);
    box-shadow: 0 6px 0 #ebebeb;
    font-size: 17px;
    text-transform: uppercase;
    transition: color 0.6s;
  }
  form button:active {
    transform: translateY(6px);
    box-shadow: none;
  }

  @keyframes beat {
    50% {
      transform: scale(1.08);
    }
  }
  @keyframes shake {
    25% {
      transform: translateX(-6px);
    }
    75% {
      transform: translateX(6px);
    }
  }
  @media (max-width: 700px) {
    h1 {
      left: 16px;
      top: 18px;
      font-size: 18px;
    }
    nav {
      right: 12px;
      top: 12px;
    }
    .status {
      top: 52px;
    }
    .time {
      font-size: 58px;
    }
    form button {
      padding: 0 16px;
      font-size: 15px;
    }
  }
</style>
