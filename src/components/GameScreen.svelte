<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { Game, TURN_MS } from '../game/game.svelte'
  import { LOCALES } from '../i18n/types'
  import { isLocale } from '../i18n/detect'
  import { i18n, setLocale } from '../i18n/locale.svelte'
  import { LOCALE_NAMES, messages } from '../i18n/messages'
  import { translate } from '../i18n/translate'
  import Modal from './Modal.svelte'
  import WordWeb from './WordWeb.svelte'

  let { dictionary }: { dictionary: ReadonlySet<string> } = $props()

  const game = untrack(() => new Game(dictionary))
  let typed = $state('')
  let modal = $state<'help' | 'over' | 'pause' | null>(null)
  let height = $state(innerHeight)
  let choosing = false
  let stepped = -Infinity
  let compositionEnd = -Infinity

  let field: HTMLInputElement
  let status: HTMLElement
  let dock: HTMLElement

  const t = $derived(messages[i18n.locale])
  const over = $derived(game.phase === 'over')
  const seconds = $derived(Math.ceil(game.remaining / 1000))
  const seed = $derived(game.words[0] ?? '')
  const message = $derived(translate(t, game.message))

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
    choosing = false
    game.restart()
    focusField()
  }
  function help() {
    choosing = false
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

  // A escolha de idioma pausa o jogo; qualquer saída retoma se não houver modal nem fim.
  function beginChoice() {
    choosing = true
    game.pause()
  }
  function endChoice(refocus: boolean) {
    if (!choosing) return
    choosing = false
    if (!modal && !over) game.resume()
    if (refocus) focusField()
  }
  function choose(e: Event) {
    const value = (e.currentTarget as HTMLSelectElement).value
    if (isLocale(value)) setLocale(value)
    // com a lista fechada, cada seta já troca o idioma: o foco fica no seletor até sair
    if (e.timeStamp - stepped > 100) endChoice(true)
  }
  function pickKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && choosing) {
      e.preventDefault() // o mesmo Esc não pode chegar à janela e pausar de novo
      endChoice(true)
    } else if (e.key.startsWith('Arrow') && !e.altKey) stepped = e.timeStamp
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    // IME: o Esc que cancela a composição não pausa
    if (e.isComposing || e.keyCode === 229) return
    // o Safari pode encerrar a composição antes do keydown que a confirmou
    const justEnded = performance.now() - compositionEnd < 100
    if (modal === 'pause') {
      e.preventDefault() // controla o fechamento e impede o nativo de agir na repetição
      if (!e.repeat && !justEnded) closeModal()
      return
    }
    if (e.repeat) return
    if (justEnded) {
      e.preventDefault()
      return
    }
    if (modal) return // o fechamento nativo dos outros diálogos fica como está
    // consome o Esc: não pode fechar o diálogo recém-aberto nem travar o nativo depois
    e.preventDefault()
    if (choosing || game.phase !== 'playing') return
    game.pause()
    if (over) return // o efeito abre só o diálogo de fim de jogo
    modal = 'pause'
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

<svelte:window onkeydown={onWindowKeydown} />
<main class={{ over }}>
  <WordWeb graph={game.graph} {typed} overview={over} {area} />

  <div class="hud" style:height="{height}px">
    <div class="bar"><i style:transform="scaleX({game.remaining / TURN_MS})"></i></div>
    <h1>Hanzi Link</h1>
    <nav>
      <button onclick={help}>{t.howToPlay}</button>
      <button onclick={restart}>{t.restart}</button>
      <select
        value={i18n.locale}
        aria-label={t.language}
        onfocus={beginChoice}
        onblur={() => endChoice(false)}
        onchange={choose}
        onkeydown={pickKey}
      >
        {#each LOCALES as code (code)}
          <option value={code} onclick={() => endChoice(true)}>{LOCALE_NAMES[code]}</option>
        {/each}
      </select>
    </nav>

    <div class="status" bind:this={status}>
      <div class={['time', { low: game.phase === 'playing' && seconds <= 5 }]} role="timer">
        00:{String(seconds).padStart(2, '0')}
      </div>
      <div class="score">{t.score(game.points, game.record)}</div>
    </div>

    <div class="dock" bind:this={dock}>
      <div role="status">
        {#key game.message}
          <span class={['message', { bad: message.bad }]}>{message.text}</span>
        {/key}
      </div>
      <form onsubmit={submit}>
        <input
          bind:this={field}
          bind:value={typed}
          oninput={() => game.start()}
          oncompositionstart={() => game.start()}
          oncompositionend={() => (compositionEnd = performance.now())}
          {onkeydown}
          disabled={over}
          lang="zh-CN"
          aria-label={t.inputLabel}
          placeholder={t.inputPlaceholder}
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <button>{over ? t.playAgain : t.submit}</button>
      </form>
    </div>
  </div>

  {#if modal === 'help'}
    <Modal title={t.helpTitle} onclose={closeModal}>
      <p>{t.helpIntro}</p>
      <p>{t.helpExample}</p>
      <p>{t.helpRules}</p>
      {#snippet actions()}
        <button onclick={closeModal}>{t.gotIt}</button>
      {/snippet}
    </Modal>
  {:else if modal === 'over'}
    <Modal title={t.overTitle} onclose={() => (modal = null)}>
      <p>{t.overBody(game.points, seed, game.record)}</p>
      {#snippet actions()}
        <button onclick={() => (modal = null)}>{t.viewWeb}</button>
        <button onclick={restart}>{t.playAgain}</button>
      {/snippet}
    </Modal>
  {:else if modal === 'pause'}
    <Modal title={t.pauseTitle} onclose={closeModal} focusLast>
      <p>{t.pauseBody}</p>
      {#snippet actions()}
        <button onclick={restart}>{t.restart}</button>
        <button onclick={closeModal}>{t.resume}</button>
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
    align-items: center;
    gap: 8px;
  }
  nav button,
  nav select {
    height: 36px;
    padding: 0 12px;
    border-radius: 4px;
    background: var(--node);
    font: inherit;
    font-size: 14px;
    color: #fff;
  }
  nav button {
    cursor: pointer;
  }
  nav select {
    /* seta própria: a nativa fica colada na borda */
    appearance: none;
    field-sizing: content;
    padding-right: 28px;
    border: 0;
    background: var(--node)
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6' fill='none' stroke='%23fff' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1 1 4 4 4-4'/%3E%3C/svg%3E")
      right 12px center / 10px 6px no-repeat;
    cursor: pointer;
  }
  nav button:hover,
  nav select:hover {
    background-color: color-mix(in srgb, var(--bg), #fff 26%);
  }
  nav select option {
    background: #fff;
    color: #333;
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
  @media (max-width: 960px) {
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
  @media (max-width: 480px) {
    h1 {
      left: 12px;
      top: 10px;
      font-size: 17px;
    }
    nav {
      left: 12px;
      right: 12px;
      top: 38px;
      justify-content: flex-end;
      gap: 6px;
    }
    nav button,
    nav select {
      height: 32px;
      padding: 0 9px;
      font-size: 13px;
    }
    nav select {
      padding-right: 24px;
      background-position-x: right 9px;
    }
    .status {
      top: 78px;
    }
    .time {
      font-size: 52px;
    }
    .score {
      font-size: 14px;
    }
  }
</style>
