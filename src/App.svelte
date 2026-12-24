<script lang="ts">
  import { loadDictionary } from './game/dictionary'
  import GameScreen from './components/GameScreen.svelte'
  import { i18n } from './i18n/locale.svelte'
  import { messages } from './i18n/messages'

  const dictionary = loadDictionary()
  const t = $derived(messages[i18n.locale])

  $effect(() => {
    document.documentElement.lang = i18n.locale
  })
</script>

{#await dictionary}
  <p>{t.loading}</p>
{:then words}
  <GameScreen dictionary={words} />
{:catch}
  <p role="alert">{t.loadError}</p>
{/await}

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
