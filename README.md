# Sweden Business Cycle Meter

A static React dashboard for Sweden’s business cycle. The published site reads a generated JSON file; there is no runtime backend. Seed data is included so the dashboard renders immediately.

## Local development

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`, run focused scoring tests with `npm test`, or refresh the checked-in data file with `npm run update-data`. The updater calls Konjunkturinstitutet, Statistics Sweden and Sveriges Riksbank; if a source is unavailable or returns fewer observations than requested, prior values are retained and a warning is logged.

## GitHub Pages

1. Push this repository to GitHub with its default branch named `main`.
2. In **Settings → Pages**, select **GitHub Actions** as the build and deployment source.
3. Allow the workflow to run, or start **Update data and deploy** from the Actions tab with **Run workflow**.

The workflow builds and deploys on pushes to `main`, refreshes source data on weekday mornings (08:30 UTC), and supports manual refreshes. The Vite base path is derived from `GITHUB_REPOSITORY`, so project Pages URLs work without a custom domain.
