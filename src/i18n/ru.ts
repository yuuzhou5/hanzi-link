import type { Messages } from './types'

const plurals = new Intl.PluralRules('ru')

function count(n: number, one: string, few: string, many: string) {
  const form = plurals.select(n)
  return `${n} ${form === 'one' ? one : form === 'few' ? few : many}`
}

const ru: Messages = {
  loading: 'Загрузка словаря',
  loadError: 'Не удалось загрузить словарь. Обновите страницу.',
  menu: 'Меню',
  ranking: 'Рейтинг слов',
  emptyRanking: 'Введите подходящее слово, чтобы начать свой рейтинг.',
  uses: (n) => count(n, 'раз', 'раза', 'раз'),
  howToPlay: 'Как играть',
  restart: 'Начать заново',
  language: 'Язык',
  score: (points, record) =>
    `${count(points, 'очко', 'очка', 'очков')} · рекорд ${record}`,
  startHint: 'Таймер запустится, когда вы начнёте вводить слово',
  gameOver: 'Игра окончена',
  checking: (word) => `Проверяем ${word}… Таймер остановлен`,
  rejectedTooShort: 'Введите хотя бы два иероглифа',
  rejectedUsed: (word) => `${word} уже есть в сети`,
  rejectedNoLink: 'Используйте иероглиф из любого слова в сети',
  rejectedUnknown: (word) => `Слова ${word} нет в словаре`,
  accepted: (word, linked) =>
    linked.length === 1
      ? `${word} связано с ${linked[0]!}`
      : `${word} · ${count(linked.length, 'связь', 'связи', 'связей')}`,
  inputLabel: 'Слово на китайском языке',
  inputPlaceholder: 'Введите слово по-китайски',
  submit: 'Отправить',
  playAgain: 'Играть снова',
  webLabel: (words) => `Сеть слов: ${words.join(', ')}`,
  helpTitle: 'Как играть',
  helpIntro:
    'Введите китайское слово из двух или более упрощённых иероглифов. Хотя бы один иероглиф должен встречаться в сети. Новое слово соединится со всеми словами, с которыми у него есть общие иероглифы.',
  helpExample: 'Например, 学生 соединяется с 生日 и 学习.',
  helpRules:
    'Каждая связь даёт 1 очко и заново запускает таймер на 30 секунд. Перетаскивайте сеть, чтобы перемещать её. Меняйте масштаб колёсиком мыши или двумя пальцами. Нажмите Esc для паузы.',
  startPlaying: 'Всё понятно, играем!',
  gotIt: 'Понятно',
  pauseTitle: 'Игра приостановлена',
  pauseBody: 'Таймер остановлен.',
  resume: 'Продолжить',
  overTitle: 'Время вышло',
  overBody: (words, seed, record) =>
    `Начав с ${seed}, вы связали ${count(words, 'слово', 'слова', 'слов')}. Ваш рекорд — ${record}.`,
  bestCombo: (combo) => `Лучшее комбо: ×${combo}.`,
  viewWeb: 'Посмотреть сеть',
}

export default ru
