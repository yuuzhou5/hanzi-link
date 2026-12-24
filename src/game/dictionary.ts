export async function loadDictionary(): Promise<Set<string>> {
  const response = await fetch(`${import.meta.env.BASE_URL}words.txt`)
  if (!response.ok) throw new Error(`words.txt: HTTP ${response.status}`)
  return new Set((await response.text()).split('\n'))
}
