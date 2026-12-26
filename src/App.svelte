<script lang="ts">
  import { onMount } from 'svelte'
  import files from 'virtual:dictionary-files'
  import { Dictionary } from './game/dictionary'
  import { SEEDS } from './game/seeds'
  import GameScreen from './components/GameScreen.svelte'
  import LoadingScreen from './components/LoadingScreen.svelte'
  import { i18n } from './i18n/locale.svelte'
  import { messages } from './i18n/messages'

  let progress = $state(0)
  let ready = $state(false)
  let failed = $state(false)

  const url = (path: string) => import.meta.env.BASE_URL + path
  const dictionary = new Dictionary({
    full: { ...files.full, url: url(files.full.url) },
    seeds: Object.fromEntries(
      Object.entries(files.seeds).map(([seed, file]) => [seed, { ...file, url: url(file.url) }]),
    ),
  })
  const seed = Math.floor(Math.random() * SEEDS.length)

  onMount(() => {
    dictionary.loadSeed(SEEDS[seed]!, (value) => (progress = value)).then(
      () => {
        ready = true
        dictionary.loadFull()
      },
      () => { failed = true },
    )
  })
  const t = $derived(messages[i18n.locale])

  $effect(() => {
    document.documentElement.lang = i18n.locale
  })
</script>

{#if failed}
  <p role="alert">{t.loadError}</p>
{:else if ready}
  <GameScreen {dictionary} {seed} />
{:else}
  <LoadingScreen {progress} />
{/if}

<style>
  p {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    padding: 24px;
    text-align: center;
  }
</style>
