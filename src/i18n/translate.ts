import type { GameMessage } from '../game/game.svelte'
import type { Messages } from './types'

/** Texto da mensagem do jogo no idioma escolhido. */
export function translate(t: Messages, message: GameMessage): { text: string; bad: boolean } {
  switch (message.kind) {
    case 'start':
      return { text: t.startHint, bad: false }
    case 'over':
      return { text: t.gameOver, bad: false }
    case 'checking':
      return { text: t.checking(message.word), bad: false }
    case 'accepted':
      return { text: t.accepted(message.word, message.linked), bad: false }
    case 'rejected': {
      const text =
        message.reason === 'too-short'
          ? t.rejectedTooShort
          : message.reason === 'used'
            ? t.rejectedUsed(message.word)
            : message.reason === 'no-link'
              ? t.rejectedNoLink
              : t.rejectedUnknown(message.word)
      return { text, bad: true }
    }
  }
}
