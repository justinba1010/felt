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

Felt is linked to `@justinba1010/felt-blackjack` on Expo. Both platforms use `dev.jbaum.felt`. Run these commands from `mobile/` for new releases.

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile production --auto-submit
npx eas-cli@latest build --platform android --profile production
```

- **Apple** — Test the signed build in TestFlight. In App Store Connect, complete the listing, screenshots, privacy and age-rating questions, then submit for review. [Expo iOS submission](https://docs.expo.dev/submit/ios/)
- **Google Play** — Create the app in Play Console and connect a Google service account to EAS. Run `npx eas-cli@latest submit --platform android --profile production --id BUILD_ID` with the Android build ID to create an internal testing draft. Review and roll out the draft in Play Console. [Expo setup](https://docs.expo.dev/submit/android/), [manual upload](https://docs.expo.dev/submit/android-manual/), [Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)

Use `https://blackjack.jbaum.dev/privacy.html` as the privacy policy URL. Felt is an offline blackjack analysis tool. It takes hypothetical inputs and does not accept bets, transfer money, or give prizes. Use the actual app behavior when you complete the store questionnaires.
