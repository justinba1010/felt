# Felt for iPhone and Android

Keep the full repository together. The Expo app in `mobile/` uses the strategy engine, table presets, and session model in `../src/`.

## Run on your Mac

Use Node.js 22.13 or later. Install Xcode for iOS and Android Studio for Android if you plan to build locally.

```sh
cd mobile
npm ci
npm run ios
# With an Android emulator running
npm run android
```

Open the Hand, Strategy, and Session tabs. Test a named rules preset, open a matchup from the chart, restart to check saved settings, and repeat with airplane mode on.

## Build and submit

Use `dev.jbaum.felt` for the new iOS and Android app records, or update both identifiers in `app.json` before the first store build if you already reserved others. Run the following from `mobile/` and link the app to your Expo account when prompted.

```sh
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform ios --latest
```

- **Apple** — Test the signed build in TestFlight. In App Store Connect, complete the listing, screenshots, privacy and age-rating questions, then submit for review. [Expo iOS submission](https://docs.expo.dev/submit/ios/)
- **Google Play** — Upload the signed Android app bundle to an internal or closed testing track. Complete the store listing, screenshots, Data safety, and content rating forms before production. New personal accounts may need a closed test with 12 testers for 14 days. [Android upload](https://docs.expo.dev/submit/android-manual/), [Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)

Use `https://blackjack.jbaum.dev/privacy.html` as the privacy policy URL. Felt is an offline blackjack analysis tool. It takes hypothetical inputs and does not accept bets, transfer money, or give prizes. Use the actual app behavior when you complete the store questionnaires.
