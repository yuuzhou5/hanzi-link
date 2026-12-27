import type { Messages } from './types'

const ptBR: Messages = {
  loading: 'Carregando dicionário',
  loadError: 'Não foi possível carregar o dicionário. Recarregue a página.',
  menu: 'Menu',
  ranking: 'Ranking de palavras',
  emptyRanking: 'Acerte uma palavra para começar seu ranking.',
  uses: (n) => `${n} ${n === 1 ? 'uso' : 'usos'}`,
  howToPlay: 'Como jogar',
  restart: 'Reiniciar',
  language: 'Idioma',
  score: (points, record) =>
    `${points} ${points === 1 ? 'ponto' : 'pontos'} · recorde ${record}`,
  startHint: 'O tempo começa quando você digitar',
  gameOver: 'Fim de jogo',
  checking: (word) => `Verificando ${word}… tempo parado`,
  rejectedTooShort: 'Digite pelo menos dois hanzi',
  rejectedUsed: (word) => `${word} já está na teia`,
  rejectedNoLink: 'Use um hanzi de qualquer palavra da teia',
  rejectedUnknown: (word) => `${word} não está no dicionário`,
  accepted: (word, linked) =>
    linked.length === 1
      ? `${word} ligada a ${linked[0]!}`
      : `${word} ligada a ${linked.length} palavras`,
  inputLabel: 'Palavra em mandarim',
  inputPlaceholder: 'Digite em mandarim',
  submit: 'Enviar',
  playAgain: 'Jogar de novo',
  webLabel: (words) => `Teia de palavras: ${words.join(', ')}`,
  helpTitle: 'Como jogar',
  helpIntro:
    'Digite uma palavra em chinês simplificado com dois ou mais hanzi. Ela precisa ter um hanzi em comum com qualquer palavra da teia e se liga a todas que combinam.',
  helpExample: 'Exemplo: de 学生 saem 生日 e 学习.',
  helpRules:
    'Cada acerto vale 1 ponto e renova os 30 segundos. Arraste para mover a teia e use a roda do mouse ou dois dedos para dar zoom. Pressione Esc para pausar.',
  startPlaying: 'Entendi, vamos jogar!',
  gotIt: 'Entendi',
  pauseTitle: 'Jogo pausado',
  pauseBody: 'O tempo está parado.',
  resume: 'Continuar',
  overTitle: 'Tempo esgotado',
  overBody: (words, seed, record) =>
    `Você ligou ${words} ${words === 1 ? 'palavra' : 'palavras'} a ${seed}. Seu recorde é ${record}.`,
  bestCombo: (combo) => `Maior combo: x${combo}.`,
  viewWeb: 'Ver a teia',
}

export default ptBR
