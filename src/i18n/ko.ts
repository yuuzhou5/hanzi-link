import type { Messages } from './types'

const ko: Messages = {
  loading: '사전 불러오는 중',
  loadError: '사전을 불러오지 못했습니다. 페이지를 새로고침하세요.',
  menu: '메뉴',
  ranking: '단어 순위',
  emptyRanking: '단어를 맞히면 순위가 표시됩니다.',
  uses: (n) => `${n}회 사용`,
  howToPlay: '플레이 방법',
  restart: '다시 시작',
  language: '언어',
  score: (points, record) => `${points}점 · 최고 ${record}`,
  startHint: '입력하면 시간이 시작됩니다',
  gameOver: '게임 오버',
  checking: (word) => `${word} 확인 중… 시간이 멈췄습니다`,
  rejectedTooShort: '한자를 두 개 이상 입력하세요',
  rejectedUsed: (word) => `${word}: 이미 단어 웹에 있는 단어입니다`,
  rejectedNoLink: '단어 웹에 있는 단어의 한자를 사용하세요',
  rejectedUnknown: (word) => `${word}: 사전에 없는 단어입니다`,
  accepted: (word, linked) => {
    const target = linked.length === 1 ? linked[0]! : `${linked.length}개 단어`
    return `${word} 추가됨 · 연결: ${target}`
  },
  inputLabel: '중국어 단어',
  inputPlaceholder: '중국어로 입력',
  submit: '제출',
  playAgain: '다시 플레이',
  webLabel: (words) => `단어 웹: ${words.join(', ')}`,
  helpTitle: '플레이 방법',
  helpIntro:
    '한자가 두 개 이상인 중국어 간체 단어를 입력하세요. 단어 웹에 있는 단어와 한자를 하나 이상 공유해야 하며, 일치하는 모든 단어와 연결됩니다.',
  helpExample: '예: 学生 → 生日, 学习',
  helpRules:
    '정답마다 1점을 얻고 30초가 다시 시작됩니다. 드래그해서 단어 웹을 옮기고, 마우스 휠이나 두 손가락으로 확대·축소하세요. Esc를 누르면 일시정지됩니다.',
  startPlaying: '알겠어요, 시작할게요!',
  gotIt: '확인',
  pauseTitle: '게임 일시정지',
  pauseBody: '타이머가 멈췄습니다.',
  resume: '계속하기',
  overTitle: '시간 종료',
  overBody: (words, seed, record) =>
    `단어 ${words}개 연결 · 시작 단어 ${seed} · 최고 기록 ${record}`,
  bestCombo: (combo) => `· 최대 콤보 x${combo}`,
  viewWeb: '단어 웹 보기',
}

export default ko
