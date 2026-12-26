export type Rejection = 'too-short' | 'used' | 'no-link' | 'unknown'

/** As duas palavras têm pelo menos um hanzi em comum? */
export function shares(a: string, b: string): boolean {
  return [...a].some((c) => b.includes(c))
}

/**
 * Motivo da recusa, null se a palavra pode entrar na teia, ou 'pending' se só
 * falta o dicionário responder.
 */
export function reject(
  word: string,
  web: readonly string[],
  dictionary: { has(word: string): boolean | undefined },
): Rejection | 'pending' | null {
  if (!/^\p{Script=Han}{2,}$/u.test(word)) return 'too-short'
  if (web.includes(word)) return 'used'
  if (!web.some((w) => shares(word, w))) return 'no-link'
  const known = dictionary.has(word)
  if (known === undefined) return 'pending'
  return known ? null : 'unknown'
}
