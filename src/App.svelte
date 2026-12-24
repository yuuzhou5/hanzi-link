<script lang="ts">
  import { onMount } from 'svelte'
  import { loadDictionary } from './game/dictionary'
  import GameScreen from './components/GameScreen.svelte'
  import LoadingScreen from './components/LoadingScreen.svelte'
  import { i18n } from './i18n/locale.svelte'
  import { messages } from './i18n/messages'

  let progress = $state(0)
  let words = $state.raw<Set<string>>()
  let failed = $state(false)

  onMount(() => {
    loadDictionary((value) => (progress = value)).then(
      (result) => { words = result },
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
{:else if words}
  <GameScreen dictionary={words} />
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
