import { render } from 'svelte/server'
import App from './App.svelte'
import { messages } from './i18n/messages'

export const labels = Object.fromEntries(
  Object.entries(messages).map(([locale, message]) => [locale, message.loading]),
)

export function prerender() {
  return render(App).body
}
