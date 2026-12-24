import { browserLocale, LOCALE_KEY } from './browser'
import type { Locale } from './types'

function saveLocale(value: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, value)
  } catch {
    // sem armazenamento, o idioma vale só até fechar a página
  }
}

export const i18n = $state({
  locale: 'pt-BR' as Locale,
})

export function initLocale() {
  i18n.locale = browserLocale()
}

export function setLocale(value: Locale) {
  i18n.locale = value
  saveLocale(value)
}
