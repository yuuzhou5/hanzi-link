export const LOCALES = ['en', 'pt-BR', 'zh-CN', 'ko', 'ru'] as const
export type Locale = (typeof LOCALES)[number]

export interface Messages {
  loading: string
  loadError: string
  menu: string
  ranking: string
  emptyRanking: string
  uses: (n: number) => string
  howToPlay: string
  restart: string
  language: string
  score: (points: number, record: number) => string
  startHint: string
  gameOver: string
  checking: (word: string) => string
  rejectedTooShort: string
  rejectedUsed: (word: string) => string
  rejectedNoLink: string
  rejectedUnknown: (word: string) => string
  accepted: (word: string, linked: readonly string[]) => string
  inputLabel: string
  inputPlaceholder: string
  submit: string
  playAgain: string
  webLabel: (words: readonly string[]) => string
  helpTitle: string
  helpIntro: string
  helpExample: string
  helpRules: string
  startPlaying: string
  gotIt: string
  overTitle: string
  pauseTitle: string
  pauseBody: string
  resume: string
  overBody: (words: number, seed: string, record: number) => string
  bestCombo: (combo: number) => string
  viewWeb: string
}
