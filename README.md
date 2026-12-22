# Felt

Felt is a blackjack strategy tool. Set the table rules and select the cards to compare your options. Use the Session tab to estimate results for a given bet, bankroll, and session length.

## Why it runs in the browser

Your browser does the calculations and saves your settings on your device. This keeps your inputs on your device and lets a static web host serve the app without a backend.

## Run it locally

Run `npm ci`, then run `npm run dev`. Open the local address that Vite shows.

Run `npm run build` to make the static files in `dist/`.

The [Expo app](mobile/README.md) uses the same blackjack model for iPhone and Android.

## The mathematics of Felt

- [The mathematics of blackjack](docs/felt.pdf) walks through a hand and a session at an eight-deck table.
- [Blackjack by hand](docs/double-deck.pdf) derives the two-deck house edge with a ledger of all 550 opening matchups.
- [The mathematics of a session](docs/session-math.pdf) explains how to estimate variance, ending balances and the chance of running out of funds.

Editable Typst sources are alongside each PDF.

## License

[MIT](LICENSE) © 2026 Justin Baum
