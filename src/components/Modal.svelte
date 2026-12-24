<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    onclose: () => void
    children: Snippet
    actions: Snippet
    focusLast?: boolean
  }
  let { title, onclose, children, actions, focusLast = false }: Props = $props()
</script>

<dialog
  aria-labelledby="modal-title"
  {onclose}
  {@attach (el) => {
    el.showModal()
    // foco inicial no botão primário só quando o diálogo pede
    if (focusLast) el.querySelector<HTMLButtonElement>('.actions button:last-child')?.focus()
  }}
>
  <h2 id="modal-title">{title}</h2>
  <div class="text">{@render children()}</div>
  <div class="actions">{@render actions()}</div>
</dialog>

<style>
  dialog {
    width: min(420px, calc(100% - 32px));
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: #fff;
    color: #555;
    line-height: 1.55;
    overflow: hidden auto;
  }
  dialog::backdrop {
    background: #0006;
  }
  h2 {
    margin: 24px 24px 8px;
    font-size: 22px;
    color: #444;
  }
  .text {
    margin: 0 24px 24px;
  }
  .text :global(p) {
    margin: 0 0 16px;
  }
  .text :global(p:last-child) {
    margin: 0;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 14px 20px;
    background: #efefef;
  }
  .actions :global(button) {
    padding: 10px 16px;
    border-radius: 4px;
    background: none;
  }
  .actions :global(button:last-child) {
    background: #333;
    color: #fff;
  }
  dialog :global(:focus-visible) {
    outline-color: #397097;
  }
</style>
