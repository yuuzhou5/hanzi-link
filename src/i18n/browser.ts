import { detectLocale } from './detect'

export const LOCALE_KEY = 'hanziLocale'

function readLocale(): string | null {
  try {
    return localStorage.getItem(LOCALE_KEY)
  } catch {
    return null
  }
}

export function browserLocale() {
  return detectLocale(navigator.languages, readLocale())
}
