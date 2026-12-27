import type { Messages } from './types'

const en: Messages = {
  loading: 'Loading dictionary',
  loadError: 'Could not load the dictionary. Reload the page.',
  menu: 'Menu',
  ranking: 'Word ranking',
  emptyRanking: 'Get a word right to start your ranking.',
  uses: (n) => `${n} ${n === 1 ? 'use' : 'uses'}`,
  howToPlay: 'How to play',
  restart: 'Restart',
  language: 'Language',
  score: (points, record) =>
    `${points} ${points === 1 ? 'point' : 'points'} · best ${record}`,
  startHint: 'The timer starts when you type',
  gameOver: 'Game over',
  checking: (word) => `Checking ${word}… timer paused`,
  rejectedTooShort: 'Type at least two hanzi',
  rejectedUsed: (word) => `${word} is already in the web`,
  rejectedNoLink: 'Use a hanzi from any word in the web',
  rejectedUnknown: (word) => `${word} is not in the dictionary`,
  accepted: (word, linked) =>
    linked.length === 1
      ? `${word} linked to ${linked[0]!}`
      : `${word} linked to ${linked.length} words`,
  inputLabel: 'Mandarin word',
  inputPlaceholder: 'Type in Mandarin',
  submit: 'Submit',
  playAgain: 'Play again',
  webLabel: (words) => `Word web: ${words.join(', ')}`,
  helpTitle: 'How to play',
  helpIntro:
    'Type a simplified Chinese word with two or more hanzi. It must share a hanzi with any word in the web and links to every word it matches.',
  helpExample: 'Example: 学生 connects to 生日 and 学习.',
  helpRules:
    'Each match is worth 1 point and resets the 30-second timer. Drag to move the web and use the mouse wheel or two fingers to zoom. Press Esc to pause.',
  startPlaying: 'Got it, let’s play!',
  gotIt: 'Got it',
  pauseTitle: 'Game paused',
  pauseBody: 'Your timer is frozen.',
  resume: 'Continue',
  overTitle: 'Time is up',
  overBody: (words, seed, record) =>
    `You linked ${words} ${words === 1 ? 'word' : 'words'} to ${seed}. Your best is ${record}.`,
  bestCombo: (combo) => `Best combo: x${combo}.`,
  viewWeb: 'View web',
}

export default en
