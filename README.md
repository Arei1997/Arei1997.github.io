# Portfolio

A personal portfolio made of a few printed objects on a calm page: a pass, a contact tag, chart paper for the figure and banded listing paper for the projects, with numbered sections and serif reading text. Figure 1 is the set-up from my undergraduate thesis, solved live in the browser: a lattice Boltzmann simulation of flow past a cylinder with a hinged tail. A small PPO agent, trained from scratch on each visit, learns to turn the tail to cut the drag, on up to four copies of the flow running in web workers. The visitor can change the Reynolds number, learning rate and exploration, or hand the tail to its spring or move it themselves. It follows the visitor's light or dark setting and honours reduced motion.

The page is rendered to static HTML at build time from `src/content.ts`, so it reads fine without JavaScript. The scripts run the figure and highlight the current section in the nav. No framework and no runtime dependencies: TypeScript and Canvas, bundled with Vite.

## Develop

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build
```

## Edit the content

Everything you'd want to change lives in [`src/content.ts`](src/content.ts): name, tagline, about text, experience, projects, skills, links and email. The page title and SEO tags are generated from the same file.

To offer a CV download, put `cv.pdf` in `public/` and set `cv: '/cv.pdf'`.

The Research section shows each paper as scrollable page images. To add or update one, put the PDF in `public/research/`, run `scripts/paper-pages.sh public/research/<name>.pdf` (needs `pdftoppm` from poppler), and set its entry in `research` in `src/content.ts`.

## Deploy

Pushing to `main` builds and deploys to **GitHub Pages** via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

1. Create a GitHub repository named `<username>.github.io` (so the site is served from the root) and push.
2. In the repo, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. The site goes live at `https://<username>.github.io`.

### Custom domain

1. Buy a domain (e.g. from Cloudflare, Namecheap or Porkbun).
2. Add `public/CNAME` containing just the domain, e.g. `yourname.dev`.
3. At your DNS provider, add `A` records for the apex domain pointing to GitHub Pages
   (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and a `CNAME` for `www` pointing to `<username>.github.io`.
4. In **Settings → Pages**, enter the domain and tick **Enforce HTTPS**.
5. Update `siteUrl` in `src/content.ts`.

If you deploy to a sub-path instead (a repo not named `<username>.github.io`, with no custom domain), set `BASE_PATH: /repo-name/` as an environment variable on the build step.

## Structure

```
src/
  content.ts          all site copy
  render.ts           page markup, rendered at build time by vite.config.ts
  main.ts             client script: figure + section tracking
  lbm.ts              D2Q9 lattice Boltzmann solver: cylinder, hinged tail, drag and lift
  wake.ts             Figure 1: vorticity, the two charts and the controls
  agent.ts            the PPO agent: actor, critic, rollouts and updates
  trainer.ts          runs the learning across workers (train.worker.ts)
  lib/                HTML escaping, animation loop, section tracking
  styles/site.css     the whole design: tokens, light and dark
```
