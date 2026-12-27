import type { Messages } from './types'

const zhCN: Messages = {
  loading: '正在加载词典',
  loadError: '词典加载失败，请刷新页面。',
  menu: '菜单',
  ranking: '用词排行',
  emptyRanking: '答对一个词后即可查看排名。',
  uses: (n) => `已使用 ${n} 次`,
  howToPlay: '玩法说明',
  restart: '重新开始',
  language: '语言',
  score: (points, record) => `${points} 分 · 最高 ${record}`,
  startHint: '开始输入即开始计时',
  gameOver: '游戏结束',
  checking: (word) => `正在查找 ${word}…计时已暂停`,
  rejectedTooShort: '请至少输入两个汉字',
  rejectedUsed: (word) => `${word} 已在词网中`,
  rejectedNoLink: '请使用词网中任意词语里的汉字',
  rejectedUnknown: (word) => `${word} 不在词典中`,
  accepted: (word, linked) =>
    linked.length === 1
      ? `${word} 已连接到 ${linked[0]!}`
      : `${word} 已连接到 ${linked.length} 个词`,
  inputLabel: '普通话词语',
  inputPlaceholder: '输入普通话词语',
  submit: '提交',
  playAgain: '再玩一次',
  webLabel: (words) => `词语网：${words.join('、')}`,
  helpTitle: '玩法说明',
  helpIntro:
    '输入由两个或以上汉字组成的简体中文词语。它需要与词网中的任意一个词有相同的汉字，并会连接到所有匹配的词。',
  helpExample: '例如：学生可连接生日和学习。',
  helpRules: '每答对一个得 1 分，并重置 30 秒倒计时。拖动可移动词网，滚轮或双指可缩放。按 Esc 可暂停游戏。',
  startPlaying: '明白了，开始游戏！',
  gotIt: '知道了',
  pauseTitle: '游戏已暂停',
  pauseBody: '计时已暂停。',
  resume: '继续',
  overTitle: '时间到',
  overBody: (words, seed, record) => `你从 ${seed} 出发连接了 ${words} 个词。最高纪录：${record}。`,
  bestCombo: (combo) => `最高连击：x${combo}。`,
  viewWeb: '查看词网',
}

export default zhCN
