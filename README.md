# Mohamed Hashin S. — Portfolio

Multi-page software engineering portfolio built with **Astro (static output)**, **TypeScript**, and **custom CSS**, designed as an Engineering Command Center with interactive browser simulations and verifiable project case studies.

Site source lives in `src/`. Images, icons, and downloads live in `public/assets/`. Astro copies `public/` into `dist/`, so the public URLs start with `/assets/`.

## Site Structure

| Route | Purpose |
| --- | --- |
| `/` | Engineering Command Center Home: identity & résumé actions, unified About / System Overview panel, 3-layer isometric stack, Featured Projects (`CompassLink`, `Cursorly`, `FairScore`), Coding Dashboard preview, and Engineering Lab entry. |
| `/projects/` | Filterable project gallery with category filters and links to case studies, source, and Lab simulations. |
| `/projects/<slug>/` | Detailed case studies for `compasslink`, `cursorly`, `fairscore`, `orbit`, and `smartwatch`. |
| `/skills/` | Categorized capabilities with interactive project/Lab evidence links. |
| `/coding/` | Public LeetCode contest rating and standings, interactive contest history, and solved totals by difficulty. |
| `/journey/` | Chronological record of education (`9.03 CGPA`), VIT Parallax Hackathon Runner-Up, builds, and credentials. |
| `/lab/` & `/lab/<slug>/` | Interactive Engineering Lab simulators (`compasslink-motion`, `cursorly-trackpad`, `orbit-migration`, `fairscore-explainability`, `engineering-workbench`, `smartwatch-replica`). |
| `/contact/` | Public email with one-click copy fallback, GitHub, LinkedIn, and downloadable PDF résumé. |

## Development, Build & Test Commands

Requires Node.js LTS (`24.19.0`, see `.nvmrc`).

```bash
npm ci                 # Install dependencies from package-lock.json
npm run dev            # Start Astro local dev server
npm run check          # Run astro check and tsc --noEmit
npm test               # Run Vitest unit tests (state machine, snapshot validation, simulation math)
npm run build          # Build static production output to dist/
npm run preview        # Preview the built static site locally
npm run test:e2e       # Run Playwright E2E + axe-core WCAG 2.2 AA tests against dist/
```

Set `PLAYWRIGHT_PORT` to use a different local preview port for browser tests. The default is `4321`.

### CompassLink Lab

At `/lab/compasslink-motion/`, drag the simulated phone or adjust pitch, roll and yaw to rotate both models. Choose Controller to open the landscape D-pad. Use the direction buttons or arrow keys to move, A to dash and B to center the ship. Reset restores the active mode. The lab runs entirely in the browser without device permissions.

### LeetCode sync

The Pages workflow is scheduled hourly and also runs on pushes to `main` or on manual dispatch. It fetches the public `mohamed_hashin_s` LeetCode profile before building. The homepage and coding dashboard use the same data, and the dashboard displays the timestamp of the last successful sync.

### Repo Conflicts - Github Pages(used routes for portfolio):

| Reserved | Reserved | Reserved |
|----------|----------|----------|
| projects | skills   | journey  |
| coding   | lab      | contact  |
| assets   | _astro   |          |

```bash
npm run refresh:coding  # Refresh the profile locally before building
```

If LeetCode is unavailable, the workflow builds with the last successful sync from the Actions cache or the checked-in snapshot. The workflow requires GitHub Actions as the Pages build source for this repository.

## Deployment

`.github/workflows/deploy.yml` runs `npm ci`, `npm run check`, `npm test`, `npm run build`, and `npm run test:e2e` before uploading `./dist` to GitHub Pages.
