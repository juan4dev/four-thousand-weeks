# 4000 Marks

[![Build and deploy](https://github.com/juan4dev/four-thousand-weeks/actions/workflows/pages.yml/badge.svg?branch=main&event=push)](https://github.com/juan4dev/four-thousand-weeks/actions/workflows/pages.yml?query=branch%3Amain+event%3Apush)

A personal board for reflecting on the time you've lived. Enter your date of birth and watch one square fill for each completed week. No countdowns, streaks, or accounts. Your board stays in your browser.

**[Open the board](https://juan4dev.github.io/four-thousand-weeks/)**
Install it from your browser menu to open it as an app. On iPhone or iPad, use Safari's Share → Add to Home Screen. After the first successful online load, the board can also open offline.

An independent project by [Juan López](https://juan4.dev), inspired by *Four Thousand Weeks* by Oliver Burkeman and a wooden week-by-week board.

## Run locally

Requires Node.js 24 and Python 3 for the local server.

```sh
npm ci
npm test
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). Use `npm run build` to build without running the tests.

## Maintenance

GitHub Actions tests pull requests and publishes `main` to GitHub Pages. Dependabot proposes updates; only verified TypeScript patches are eligible for automatic merging. See the [workflows](.github/workflows) for details.

## License

[MIT](LICENSE)
