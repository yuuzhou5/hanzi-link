/**
 * Formato compacto do dicionário: em ordem, cada palavra vira um dígito (quantos
 * caracteres repete da anterior) e o que muda. 中国, 中国人 → "0中国2人".
 */
export function encodeWords(words: Iterable<string>): string {
  let previous = ''
  let out = ''
  for (const word of [...new Set(words)].sort()) {
    if (!/^\p{Script=Han}+$/u.test(word)) throw new Error(`Palavra inválida: ${JSON.stringify(word)}`)
    let kept = 0
    while (kept < 9 && kept < word.length - 1 && word[kept] === previous[kept]) kept++
    // não separa os dois códigos de um hanzi raro: metade dele não existe em UTF-8
    if (/[\uDC00-\uDFFF]/.test(word[kept]!)) kept--
    out += kept + word.slice(kept)
    previous = word
  }
  return out
}

/** Decodifica aos poucos, conforme o texto chega. */
export class WordDecoder {
  readonly words = new Set<string>()
  private previous = ''
  private pending = ''

  push(text: string) {
    this.pending += text
    // a última palavra só está completa quando aparece o dígito da seguinte
    let end = this.pending.length
    while (end > 0 && !isDigit(this.pending.charCodeAt(end - 1))) end--
    this.read(this.pending.slice(0, Math.max(0, end - 1)))
    this.pending = this.pending.slice(Math.max(0, end - 1))
  }

  end(): Set<string> {
    this.read(this.pending)
    this.pending = ''
    return this.words
  }

  private read(text: string) {
    for (const [, kept, rest] of text.matchAll(/(\d)(\D+)/g)) {
      this.previous = this.previous.slice(0, Number(kept)) + rest
      this.words.add(this.previous)
    }
  }
}

const isDigit = (code: number) => code >= 48 && code <= 57
