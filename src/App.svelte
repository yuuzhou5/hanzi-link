<script lang="ts">
  import { loadDictionary } from './game/dictionary'
  import GameScreen from './components/GameScreen.svelte'

  const dictionary = loadDictionary()
</script>

{#await dictionary}
  <p>Carregando dicionário</p>
{:then words}
  <GameScreen dictionary={words} />
{:catch}
  <p role="alert">Não foi possível carregar o dicionário. Recarregue a página.</p>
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
