# Felt

Felt is a blackjack strategy tool. Set the table rules and select the cards to compare your options. Use the Session tab to estimate results for a given bet, bankroll, and session length.

## Why it runs in the browser

Your browser does the calculations and saves your settings on your device. This keeps your inputs on your device and lets a static web host serve the app without a backend.

## Run it locally

Run `npm ci`, then run `npm run dev`. Open the local address that Vite shows.

Run `npm run build` to make the static files in `dist/`.

The [Expo app](mobile/README.md) uses the same blackjack model for iPhone and Android.
