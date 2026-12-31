<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { Game, TURN_MS, type WordSource } from '../game/game.svelte'
  import { LOCALES } from '../i18n/types'
  import { isLocale } from '../i18n/detect'
  import { i18n, setLocale } from '../i18n/locale.svelte'
  import { LOCALE_NAMES, messages } from '../i18n/messages'
  import { translate } from '../i18n/translate'
  import enVideo from '../tutorial/en.mp4'
  import koVideo from '../tutorial/ko.mp4'
  import ptVideo from '../tutorial/pt-BR.mp4'
  import ruVideo from '../tutorial/ru.mp4'
  import zhVideo from '../tutorial/zh-CN.mp4'
  import Modal from './Modal.svelte'
  import WordWeb from './WordWeb.svelte'

  const tutorials = { en: enVideo, ko: koVideo, ru: ruVideo, 'pt-BR': ptVideo, 'zh-CN': zhVideo }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  let { dictionary, seed: firstSeed }: { dictionary: WordSource; seed: number } = $props()

  const game = untrack(() => new Game(dictionary, firstSeed))
  let typed = $state('')
  const tutorialKey = 'hanzi-link:tutorial-seen'
  let modal = $state<'intro' | 'help' | 'over' | 'pause' | 'ranking' | null>(null)
  const intro = $derived(modal === 'intro')
  let height = $state(innerHeight)
  let offset = $state(0)
  let menuOpen = $state(false)
  let navigation: HTMLElement
  let menuButton: HTMLButtonElement

  function closeMenu() {
    if (!menuOpen) return
    menuOpen = false
    choosing = false
    if (!modal) game.resume()
  }

  function toggleMenu() {
    if (menuOpen) return closeMenu()
    game.pause()
    menuOpen = true
    field.blur()
  }

  function dismissMenu(event: Event) {
    if (menuOpen && !event.composedPath().includes(navigation)) closeMenu()
  }

  let choosing = false
  let stepped = -Infinity
  let compositionEnd = -Infinity

  let field: HTMLInputElement
  let status: HTMLElement
  let clock: HTMLElement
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
    menuOpen = false
    modal = null
    typed = ''
    choosing = false
    game.restart()
    focusField()
  }
  let visibleHeight = $state(0)
  let listHeight = $state(0)
  const ranking = $derived.by(() => {
    if (modal !== 'ranking') return []
    // Uma consulta pendente pode terminar com o ranking aberto.
    return game.checking ? [] : game.wordRanking()
  })
  function showRanking() {
    menuOpen = false
    choosing = false
    game.pause()
    modal = 'ranking'
  }
  function help() {
    menuOpen = false
    choosing = false
    game.pause()
    modal = 'help'
  }
  function closeModal() {
    if (modal === 'intro') {
      try {
        localStorage.setItem(tutorialKey, '1')
      } catch {
        // Sem armazenamento, o tutorial pode reaparecer na próxima visita.
      }
    }
    modal = null
    game.resume()
    focusField()
  }
  async function submit(e: SubmitEvent) {
    e.preventDefault()
    if (menuOpen) return
    if (over) return restart()
    const sent = typed
    const result = game.submit(sent)
    field.focus()
    // enquanto o dicionário não responde, dá para ir digitando a próxima palavra
    if ((typeof result === 'boolean' ? result : await result) && typed === sent) typed = ''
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
    if (!choosing && !(menuOpen && refocus)) return
    choosing = false
    if (menuOpen && refocus) closeMenu()
    else if (!menuOpen && !modal) game.resume()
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
    if (menuOpen) {
      e.preventDefault()
      closeMenu()
      menuButton.focus()
      return
    }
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
    // o cronômetro leva um soco a cada palavra do combo, mais forte até o x6
    const { combo } = game
    if (combo < 2 || reducedMotion) return
    const scale = 1 + Math.min(combo, 6) * 0.06
    const tilt = combo % 2 ? 3 : -3
    clock.animate(
      { transform: ['none', `scale(${scale}) rotate(${tilt}deg)`, 'none'], offset: [0, 0.3, 1] },
      { duration: 350, easing: 'ease-out' },
    )
  })

  $effect(() => {
    if (!over) return
    typed = ''
    menuOpen = false
    modal = 'over'
  })

  onMount(() => {
    try {
      if (!localStorage.getItem(tutorialKey)) modal = 'intro'
    } catch {
      modal = 'intro'
    }
    if (!modal) field.focus()
    // Ao passar para o layout desktop, o botão desaparece e a pausa termina.
    const observer = new ResizeObserver(() => {
      if (!menuButton.offsetWidth) closeMenu()
    })
    observer.observe(menuButton)
    const timer = setInterval(() => game.tick(), 100)
    // no iOS só o visualViewport encolhe quando o teclado abre
    const measure = () => {
      height = visualViewport?.height ?? innerHeight
      offset = visualViewport?.offsetTop ?? 0
    }
    measure()
    window.addEventListener('resize', measure)
    visualViewport?.addEventListener('resize', measure)
    visualViewport?.addEventListener('scroll', measure)
    return () => {
      observer.disconnect()
      clearInterval(timer)
      window.removeEventListener('resize', measure)
      visualViewport?.removeEventListener('scroll', measure)
      visualViewport?.removeEventListener('resize', measure)
    }
  })
</script>

<svelte:window onpointerdown={dismissMenu} onfocusin={dismissMenu} onkeydown={onWindowKeydown} />
<main class={{ over }}>
  <WordWeb graph={game.graph} {typed} combo={game.combo} overview={over} {area} />

  <div class={['hud', { compact: height < 560 }]} style:top="{offset}px" style:height="{height}px">
    <div class="bar"><i style:transform="scaleX({game.remaining / TURN_MS})"></i></div>
    <h1>Hanzi Link</h1>
    <nav bind:this={navigation}>
      <button
        class="toggle"
        bind:this={menuButton}
        aria-label={t.menu}
        aria-expanded={menuOpen}
        aria-controls="game-actions"
        onclick={toggleMenu}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d={menuOpen ? 'M5 5L19 19M19 5L5 19' : 'M3 5H21M3 12H21M3 19H21'} />
        </svg>
      </button>
      <div id="game-actions" class={['actions', { open: menuOpen }]}>
        <button onclick={showRanking}>{t.ranking}</button>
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
      </div>
    </nav>

    <div class="status" bind:this={status}>
      <div class="clock" bind:this={clock}>
        <div class={['time', { low: game.phase === 'playing' && seconds <= 5 }]} role="timer">
          00:{String(seconds).padStart(2, '0')}
        </div>
        {#if game.combo > 1 && game.comboLeft > 0}
          <div class="combo" aria-hidden="true">
            x{game.combo}
            <i style:transform="scaleX({game.comboLeft})"></i>
          </div>
        {/if}
      </div>
      <div class="score">{t.score(game.points, game.record)}</div>
    </div>

    <div class="dock" bind:this={dock}>
      <div role="status">
        {#key game.message}
          <span class={['message', { bad: message.bad }]}>
            {message.text}
            {#if game.message.kind === 'accepted'} · <strong>{t.uses(game.lastUses)}</strong>{/if}
          </span>
        {/key}
      </div>
      <form onsubmit={submit}>
        <input
          bind:this={field}
          bind:value={typed}
          oninput={() => !menuOpen && game.start()}
          oncompositionstart={() => !menuOpen && game.start()}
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

  {#if modal === 'intro' || modal === 'help'}
    <Modal title={intro ? t.howToPlay : t.helpTitle} onclose={closeModal} focusLast>
      <p>{t.helpIntro}</p>
      <video
        src={tutorials[i18n.locale]}
        preload={reducedMotion ? 'none' : 'auto'}
        aria-label={t.helpExample}
        autoplay={!reducedMotion}
        muted
        loop
        playsinline
        controls
      >{t.helpExample}</video>
      {#if !intro}
        <p>{t.helpExample}</p>
        <p>{t.helpRules}</p>
      {/if}
      {#snippet actions()}
        <button onclick={closeModal}>{intro ? t.startPlaying : t.gotIt}</button>
      {/snippet}
    </Modal>
  {:else if modal === 'ranking'}
    <Modal title={t.ranking} onclose={closeModal}>
      <div class="ranking-scroll" bind:clientHeight={visibleHeight}>
        <ol class={["ranking", { scrollable: listHeight > visibleHeight }]} bind:clientHeight={listHeight}>
          {#each ranking as [word, count] (word)}
            <li><strong lang="zh-CN">{word}</strong><span>{t.uses(count)}</span></li>
          {:else}
            <li class="empty">{game.message.kind === 'checking' ? message.text : t.emptyRanking}</li>
          {/each}
        </ol>
      </div>
      {#snippet actions()}
        <button onclick={closeModal}>{t.gotIt}</button>
      {/snippet}
    </Modal>
  {:else if modal === 'over'}
    <Modal title={t.overTitle} onclose={() => (modal = null)}>
      <p>
        {t.overBody(game.points, seed, game.record)}
        {#if game.bestCombo > 1}{t.bestCombo(game.bestCombo)}{/if}
      </p>
      <button class="ranking-link" onclick={showRanking}>{t.ranking}</button>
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
  video + p {
    padding-top: 16px;
  }
  video {
    display: block;
    width: 100%;
    aspect-ratio: 3 / 2;
    border-radius: 8px;
    background: #ba4949;
  }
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
    z-index: 1;
  }
  .toggle {
    display: none;
  }
  .actions {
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
  .clock {
    position: relative;
    width: fit-content;
    margin: 0 auto;
  }
  .combo {
    /* fora do fluxo: o cronômetro não sai do centro */
    position: absolute;
    left: calc(100% + 12px);
    top: 50%;
    translate: 0 -50%;
    font-size: 32px;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .combo i {
    display: block;
    height: 4px;
    border-radius: 2px;
    background: #fff;
    transform-origin: left;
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
  .ranking-scroll {
    max-height: 55dvh;
    overflow: auto;
  }
  .ranking {
    margin: 0;
    padding: 0;
    list-style-position: inside;
    font-variant-numeric: tabular-nums;
  }
  .ranking li {
    padding: 9px 0;
    border-bottom: 1px solid #eee;
  }
  .ranking.scrollable li {
    padding-right: 12px;
  }
  .ranking .empty {
    list-style: none;
    border: none;
  }
  .ranking span {
    float: right;
    color: #397097;
  }
  .ranking-link {
    padding: 0;
    background: transparent;
    color: #397097;
    text-decoration: underline;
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
  @media (max-width: 1160px) {
    form button {
      padding: 0 16px;
      font-size: 15px;
    }
  }
  @media (max-width: 1160px), (pointer: coarse) {
    h1 {
      display: none;
    }
    nav {
      right: 8px;
      top: 8px;
    }
    nav .toggle {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
    }
    .actions {
      display: none;
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      padding: 8px;
      border-radius: 8px;
      background: var(--bg);
      box-shadow: 0 4px 18px #0003;
    }
    .actions.open {
      display: grid;
    }
    .actions button,
    .actions select {
      width: 100%;
      min-width: 160px;
      height: 44px;
      text-align: left;
      white-space: nowrap;
    }
    .status {
      top: 10px;
    }
    .time {
      font-size: 52px;
    }
    .combo {
      left: calc(100% + 8px);
      font-size: 22px;
    }
    .score {
      font-size: 14px;
    }
    form {
      gap: 8px;
      padding: 8px 8px 12px;
    }
    input,
    form button {
      height: 42px;
    }
    input {
      padding: 0 12px;
      font-size: 17px; /* abaixo de 16px o iOS dá zoom ao focar */
    }
    input::placeholder {
      font-size: 15px;
    }
    form button {
      padding: 0 14px;
      box-shadow: 0 4px 0 #ebebeb;
      font-size: 14px;
    }
    form button:active {
      transform: translateY(4px);
    }
    .compact .status {
      top: 8px;
      left: 12px;
      right: 60px;
      transform: none;
      min-height: 44px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .compact .clock {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }
    .compact .time {
      font-size: 26px;
    }
    .compact .combo {
      position: static;
      translate: none;
      font-size: 18px;
    }
    .compact .score {
      white-space: normal;
      margin: 0;
      font-size: 13px;
    }
    .compact .dock {
      bottom: 4px;
      width: min(520px, calc(100% - 12px));
    }
    .compact .message {
      min-height: 0;
      margin-bottom: 2px;
      padding: 3px 6px;
      font-size: 13px;
      line-height: 17px;
    }
    .compact form {
      gap: 6px;
      padding: 4px 4px 8px;
    }
    .compact input,
    .compact form button {
      height: 38px;
      padding-inline: 10px;
    }
  }
</style>
