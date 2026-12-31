import en from './en'
import ko from './ko'
import ru from './ru'
import ptBR from './pt-BR'
import zhCN from './zh-CN'
import type { Locale, Messages } from './types'

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  'pt-BR': 'Português',
  'zh-CN': '中文',
  ko: '한국어',
  ru: 'Русский',
}

export const messages: Record<Locale, Messages> = {
  en,
  'pt-BR': ptBR,
  'zh-CN': zhCN,
  ko,
  ru,
}
