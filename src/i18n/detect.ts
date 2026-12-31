import { LOCALES, type Locale } from './types'

const PRIMARY: Record<string, Locale> = {
  en: 'en',
  pt: 'pt-BR',
  zh: 'zh-CN',
  ko: 'ko',
  ru: 'ru',
}

export function isLocale(value: string | null): value is Locale {
  return (LOCALES as readonly string[]).includes(value ?? '')
}

/** Idioma salvo, senão o primeiro aceito da lista do navegador, senão inglês. */
export function detectLocale(languages: readonly string[], saved: string | null): Locale {
  if (isLocale(saved)) return saved
  for (const lang of languages) {
    const match = PRIMARY[lang.toLowerCase().split('-')[0]!]
    if (match) return match
  }
  return 'en'
}
