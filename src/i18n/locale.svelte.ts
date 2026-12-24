import { detectLocale } from './detect'
import type { Locale } from './types'

const LOCALE_KEY = 'hanziLocale'

function readLocale(): string | null {
  try {
    return localStorage.getItem(LOCALE_KEY)
  } catch {
    return null
  }
}
function saveLocale(value: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, value)
  } catch {
    // sem armazenamento, o idioma vale só até fechar a página
  }
}

export const i18n = $state({
  locale: detectLocale(navigator.languages, readLocale()),
})

export function setLocale(value: Locale) {
  i18n.locale = value
  saveLocale(value)
}
