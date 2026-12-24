import { browserLocale } from './i18n/browser'
import type { Locale } from './i18n/types'

declare const __LOADING_LABELS__: Record<Locale, string>

const locale = browserLocale()
document.documentElement.lang = locale
document.getElementById('loading-label')!.textContent = __LOADING_LABELS__[locale]
document.getElementById('app')!.hidden = false
