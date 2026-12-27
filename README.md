# Hanzi Link

Hanzi Link is a timed Chinese word game. Start with one word and grow a web by adding words that share a Chinese character (hanzi) with **any word already on the board**.

## How to play

Imagine your starting word is 学生 (*xuésheng*, student).

1. Enter 生日 (*shēngrì*, birthday). It connects to 学生 through **生**.
2. Enter 学习 (*xuéxí*, to study). It connects back to 学生 through **学**.

| 学习 | ↔ | 学生 | ↔ | 生日 |
| :---: | :---: | :---: | :---: | :---: |
| to study | **学** | student | **生** | birthday |

You can keep growing either branch. Each new word connects automatically to every word it matches.

- **Words** must contain at least two hanzi, appear in the game's simplified Chinese dictionary, and be new to the current round.
- **Time** starts when you begin typing. Each accepted word resets the clock to 30 seconds. The round ends when time runs out.
- **Scoring** gives you one point per accepted word, even if it creates several connections. Add another word in under six seconds to keep your combo going.

Drag to move the web, scroll or pinch to zoom, and press **Esc** to pause. Open **How to play** to replay the nine-second tutorial.

The interface and tutorial are available in English, Brazilian Portuguese, Simplified Chinese, and Korean.

## Run locally

Install [Bun](https://bun.sh/) and [Node.js](https://nodejs.org/) (20.19+ on the 20.x line, or 22.12 and above), then run the following commands.

```sh
git clone https://github.com/yuuzhou5/hanzi-link.git
cd hanzi-link
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Vite. The word list is included in the repository.

| Command | Purpose |
| --- | --- |
| `bun run check` | Check Svelte components and TypeScript types |
| `bun run test` | Run the Vitest suite |
| `bun run build` | Build and prerender the static site in `dist/` |
| `bun run preview` | Serve the production build locally |

## How the dictionary loads

Hanzi Link uses Svelte 5, TypeScript, and Vite. A [Vite plugin](build/dictionary-plugin.ts) turns the [word list](data/words.txt) into a full dictionary and a smaller dictionary for each [starting word](src/game/seeds.ts). The browser loads the starting word's dictionary first so you can play while the full dictionary downloads in the background.

The repository includes the [Jieba MIT license](public/LICENSE-jieba.txt) for the dictionary data.
