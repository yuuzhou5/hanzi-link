export async function loadDictionary(
  onProgress?: (progress: number) => void,
): Promise<Set<string>> {
  const response = await fetch(`${import.meta.env.BASE_URL}words.txt`)
  if (!response.ok) throw new Error(`words.txt: HTTP ${response.status}`)
  if (!response.body) {
    const words = new Set((await response.text()).split('\n'))
    onProgress?.(1)
    return words
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  const parts: string[] = []
  let received = 0
  let last = 0
  const report = (value: number) => {
    // progresso nunca regride nem passa de 1
    const next = Math.max(last, Math.min(1, value))
    if (next === last) return
    last = next
    onProgress?.(next)
  }

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    received += value.byteLength
    parts.push(decoder.decode(value, { stream: true }))
    if (__WORDS_SIZE__ > 0) report(received / __WORDS_SIZE__)
  }
  parts.push(decoder.decode())
  report(1)
  return new Set(parts.join('').split('\n'))
}
