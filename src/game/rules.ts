export type Rejection = 'too-short' | 'used' | 'no-link' | 'unknown'

/** As duas palavras têm pelo menos um hanzi em comum? */
export function shares(a: string, b: string): boolean {
  return [...a].some((c) => b.includes(c))
}

/** Motivo da recusa, ou null se a palavra pode entrar na teia. */
export function reject(
  word: string,
  web: readonly string[],
  dictionary: ReadonlySet<string>,
): Rejection | null {
  if (!/^\p{Script=Han}{2,}$/u.test(word)) return 'too-short'
  if (web.includes(word)) return 'used'
  if (!web.some((w) => shares(word, w))) return 'no-link'
  if (!dictionary.has(word)) return 'unknown'
  return null
}
