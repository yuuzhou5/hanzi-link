import { afterEach, expect, it, vi } from 'vitest'
import type { GameMessage } from '../game/game.svelte'
import { detectLocale } from './detect'
import { messages } from './messages'
import { translate } from './translate'
import { LOCALES } from './types'

it("should prioritize a valid saved locale", () => {
  expect(detectLocale(['en-US'], 'ko')).toBe('ko')
  expect(detectLocale([], 'pt-BR')).toBe('pt-BR')
})

it("should ignore an invalid saved value", () => {
  expect(detectLocale(['zh-TW'], 'fr')).toBe('zh-CN')
  expect(detectLocale(['en-US'], 'pt')).toBe('en')
  expect(detectLocale([], '')).toBe('en')
})

it("should match the browser language by primary subtag", () => {
  expect(detectLocale(['pt-PT'], null)).toBe('pt-BR')
  expect(detectLocale(['zh-TW'], null)).toBe('zh-CN')
  expect(detectLocale(['en-GB'], null)).toBe('en')
  expect(detectLocale(['ko-KR'], null)).toBe('ko')
})

it("should use the first accepted language and fall back to English", () => {
  expect(detectLocale(['fr-FR', 'ko-KR', 'pt-BR'], null)).toBe('ko')
  expect(detectLocale(['fr-FR', 'de-DE'], null)).toBe('en')
  expect(detectLocale([], null)).toBe('en')
})

it("should pluralize in English and Portuguese", () => {
  expect(messages.en.score(1, 0)).toBe('1 point · best 0')
  expect(messages.en.score(3, 5)).toBe('3 points · best 5')
  expect(messages['pt-BR'].score(1, 0)).toBe('1 ponto · recorde 0')
  expect(messages['pt-BR'].score(3, 5)).toBe('3 pontos · recorde 5')

  expect(messages.en.accepted('生日', ['学生'])).toBe('生日 linked to 学生')
  expect(messages.en.accepted('大学', ['学生', '学校'])).toBe('大学 linked to 2 words')
  expect(messages['pt-BR'].accepted('生日', ['学生'])).toBe('生日 ligada a 学生')
  expect(messages['pt-BR'].accepted('大学', ['学生', '学校'])).toBe('大学 ligada a 2 palavras')

  expect(messages.en.overBody(1, '学生', 3)).toBe('You linked 1 word to 学生. Your best is 3.')
  expect(messages.en.overBody(2, '学生', 3)).toBe('You linked 2 words to 学生. Your best is 3.')
  expect(messages['pt-BR'].overBody(1, '学生', 3)).toBe('Você ligou 1 palavra a 学生. Seu recorde é 3.')
  expect(messages['pt-BR'].overBody(2, '学生', 3)).toBe(
    'Você ligou 2 palavras a 学生. Seu recorde é 3.',
  )
})

it("should not pluralize in Chinese and Korean", () => {
  expect(messages['zh-CN'].score(1, 0)).toBe('1 分 · 最高 0')
  expect(messages['zh-CN'].score(3, 5)).toBe('3 分 · 最高 5')
  expect(messages['zh-CN'].accepted('生日', ['学生'])).toBe('生日 已连接到 学生')
  expect(messages['zh-CN'].accepted('大学', ['学生', '学校'])).toBe('大学 已连接到 2 个词')
  expect(messages['zh-CN'].overBody(1, '学生', 3)).toBe('你从 学生 出发连接了 1 个词。最高纪录：3。')

  expect(messages.ko.score(1, 0)).toBe('1점 · 최고 0')
  expect(messages.ko.score(3, 5)).toBe('3점 · 최고 5')
  expect(messages.ko.accepted('生日', ['学生'])).toBe('生日 추가됨 · 연결: 学生')
  expect(messages.ko.accepted('大学', ['学生', '学校'])).toBe('大学 추가됨 · 연결: 2개 단어')
  expect(messages.ko.overBody(2, '学生', 3)).toBe('단어 2개 연결 · 시작 단어 学生 · 최고 기록 3')
})

it("should give every language the same keys and parameterized messages", () => {
  const keys = Object.keys(messages.en).sort()
  for (const locale of LOCALES) {
    expect(Object.keys(messages[locale]).sort()).toEqual(keys)
    expect(messages[locale].webLabel(['学生', '生日'])).toContain('学生')
    expect(messages[locale].rejectedUsed('学生')).toContain('学生')
    expect(messages[locale].rejectedUnknown('学生')).toContain('学生')
    expect(messages[locale].helpRules).toContain('Esc')
  }
})

it("should change the text of the same game message by language", () => {
  const cases: [GameMessage, string, boolean][] = [
    [{ kind: 'start' }, 'The timer starts when you type', false],
    [{ kind: 'over' }, 'Game over', false],
    [{ kind: 'checking', word: '生日' }, 'Checking 生日… timer paused', false],
    [{ kind: 'rejected', reason: 'too-short', word: '生' }, 'Type at least two hanzi', true],
    [{ kind: 'rejected', reason: 'used', word: '学生' }, '学生 is already in the web', true],
    [{ kind: 'rejected', reason: 'no-link', word: '中国' }, 'Use a hanzi from any word in the web', true],
    [{ kind: 'rejected', reason: 'unknown', word: '生校' }, '生校 is not in the dictionary', true],
    [{ kind: 'accepted', word: '生日', linked: ['学生'] }, '生日 linked to 学生', false],
  ]
  for (const [message, text, bad] of cases) {
    expect(translate(messages.en, message)).toEqual({ text, bad })
  }
  const used: GameMessage = { kind: 'rejected', reason: 'used', word: '学生' }
  expect(translate(messages['pt-BR'], used).text).toBe('学生 já está na teia')
  expect(translate(messages['zh-CN'], used).text).toBe('学生 已在词网中')
  expect(translate(messages.ko, used)).toEqual({ text: '学生: 이미 단어 웹에 있는 단어입니다', bad: true })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

it("should take the initial locale from the browser and survive failing storage", async () => {
  const broken = () => {
    throw new Error('bloqueado')
  }
  vi.stubGlobal('navigator', { languages: ['fr-FR', 'ko-KR'] })
  vi.stubGlobal('localStorage', { getItem: broken, setItem: broken })
  const { i18n, setLocale, initLocale } = await import('./locale.svelte')
  expect(i18n.locale).toBe('pt-BR')
  initLocale()
  expect(i18n.locale).toBe('ko')
  setLocale('zh-CN')
  expect(i18n.locale).toBe('zh-CN')
})

it("should save the chosen locale and read it back", async () => {
  const store = new Map<string, string>()
  vi.stubGlobal('navigator', { languages: ['en-US'] })
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  })
  const first = await import('./locale.svelte')
  first.initLocale()
  expect(first.i18n.locale).toBe('en')
  first.setLocale('pt-BR')

  vi.resetModules()
  const second = await import('./locale.svelte')
  second.initLocale()
  expect(second.i18n.locale).toBe('pt-BR')
})

it("should detect Russian and respect a saved Russian preference", () => {
  expect(detectLocale(['ru-RU'], null)).toBe('ru')
  expect(detectLocale(['en-US'], 'ru')).toBe('ru')
})

it("should use Russian plural forms for counts and scores", () => {
  expect(messages.ru.score(21, 30)).toBe('21 очко · рекорд 30')
  expect(messages.ru.score(22, 30)).toBe('22 очка · рекорд 30')
  expect(messages.ru.score(12, 30)).toBe('12 очков · рекорд 30')
  expect(messages.ru.uses(4)).toBe('4 раза')
  expect(messages.ru.accepted('大学', ['学生', '学校'])).toBe('大学 · 2 связи')
  expect(messages.ru.overBody(11, '学生', 30)).toContain('11 слов')
})
