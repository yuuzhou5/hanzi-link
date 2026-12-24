<script lang="ts">
  import { i18n } from '../i18n/locale.svelte'
  import { messages } from '../i18n/messages'

  let { progress }: { progress: number } = $props()

  const t = $derived(messages[i18n.locale])
  const clamped = $derived(Math.min(1, Math.max(0, progress)))
  const percent = $derived(Math.round(clamped * 100))
</script>

<main>
  <p id="loading-label">{t.loading}</p>
  <div
    class="track"
    role="progressbar"
    aria-labelledby="loading-label"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={percent}
    aria-valuetext={`${percent}%`}
  >
    <i style:transform="scaleX({clamped})"></i>
  </div>
  <p class="percent" aria-hidden="true">{percent}%</p>
</main>

<style>
  main {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 24px;
    text-align: center;
  }
  p {
    margin: 0;
  }
  .track {
    width: min(320px, 100%);
    height: 12px;
    border-radius: 999px;
    background: #0002;
    overflow: hidden;
  }
  .track i {
    display: block;
    height: 100%;
    background: #fff;
    transform-origin: left;
    transition: transform 0.2s linear;
  }
  .percent {
    font-variant-numeric: tabular-nums;
  }
</style>
