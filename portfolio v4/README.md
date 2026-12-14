# The Journey — Dhruvan S S

An interactive 3D portfolio: a walkable cartoon world with chapters for projects, skills,
certificates, experiments, story and contact, plus a plain "Classic Portfolio" view.

React 19 · TypeScript · Three.js · Tailwind CSS 4 · Vite 8. It is a static site with no server
and no API keys.

## Run it

Needs Node.js 22.13 or newer. [Bun](https://bun.sh) also works, and `bun.lock` is included.

```bash
npm install        # or: bun install
npm run dev        # http://localhost:3000
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server. Rebuilds content when files in `public/content/` change. |
| `npm run build` | Production build into `dist/`. |
| `npm run preview` | Serves the built `dist/` locally. |
| `npm test` | Content checks and world logic tests. |
| `npm run lint` | TypeScript type check. |
| `npm run content` | Only rebuilds the content file. |

## Where things live

```
public/content/        Your projects, certificates and achievements (see CONTENT_GUIDE.md)
public/media/          Fallback world image and link-preview card
public/*.pdf           Résumé
scripts/content.mjs    Turns public/content/ into src/data/generated/content.json
src/data/              Profile, skills, experiments, and typed access to the content
src/components/        Interface: galleries, detail panels, viewers, navigation
src/components/World/  The 3D engine
src/scenes/, src/character/, src/physics/, src/audio/   World, character, movement, sound
docs/                  Original design reference (not shipped to visitors)
```

## Deploy

Upload `dist/` to any static host (Vercel, Netlify, GitHub Pages and so on). Build command
`npm run build`, output folder `dist`.

The site assumes it is served from the root of a domain. For a sub-path such as
`user.github.io/portfolio/`, build with `npm run build -- --base=/portfolio/` and update the
`/favicon.svg` and `/media/social-card.jpg` paths in `index.html`.

After you know the final address, change `og:image` in `index.html` to the full URL
(`https://your-domain/media/social-card.jpg`). Most sites need that to show a link preview.

## Notes

`metadata.json`, `.env.example` and `.aistudio/` are left over from Google AI Studio. The site
does not read them.
