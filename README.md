# Terminal portfolio

A portfolio you explore by typing. It is modelled on [sorb](https://github.com/SunOrangeBurger/sorb), and all five of sorb's games run in it.

## Change the content

Everything visitors read is in `content/`. No code changes are needed.

- **A section** is a Markdown file, such as `content/about.md`. Its file name becomes a command, a button and a link: `about`, and `your-site/#about`.
- **A section with several pages** is a folder, such as `content/projects/`. Every `.md` file you add to it shows up in the list. `_index.md` holds the folder's own title. Folders go one level deep.
- **The intro**, the logo and the starting theme are in `content/site.json`.

Every file starts like this:

```
---
title: VoltFlow
summary: battery storage trading with reinforcement learning
order: 2
---
```

`order` sorts the buttons and lists, lowest first. Under that, write normal Markdown. There are two extras:

- `- **speed:** 35.9M steps/sec` becomes a label and value row.
- `[Play](run:sorb-snake)` becomes a button that runs a command.

Put images in `public/` and use them as `![What it shows](./photo.jpg)`.

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev
npm test
npm run build
```

## Put it on Vercel

Import the repository at vercel.com/new. Vercel recognises Vite, so the default settings work. It is a static site and needs no server.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/shell.ts` | The commands |
| `src/marks.ts` | The ASCII signs, drawn from `src/ascii.json` |
| `tools/` | The drawings behind the signs, and the scripts that turn them into characters (needs Chrome, `playwright-core`, Python with `numpy` and `pillow`) |
| `src/style.css`, `src/themes.ts` | The colour themes |
| `src/games/` | One file per game, and `runner.ts`, which runs them |
