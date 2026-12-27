# Contributing

Thank you for helping. You can [report a problem or suggest an idea](https://github.com/hiradvayo/trip-planner/issues/new/choose) without knowing any code.

## Change the code

1. Fork this repository and clone your copy.
2. Install and start the app. You need Node.js 24 or newer.

   ```bash
   npm install
   npm run web
   ```

3. Find the right file with the [code map](docs/code-map.md).
4. Make your change. If you change a rule in `src/trips.js` or `src/paste.js`, add a test in `tests/`.
5. Check your work:

   ```bash
   npm test
   npm run build:web
   ```

6. Open a pull request and say what you changed and how you tested it.

Try it in light and dark mode and at phone size. If your change uses photos, reminders or files, test it on a real Android phone too.

## Keep in mind

- Wrap new text in `tr()` and add its Persian line to `src/fa.js`. A test fails if one is missing.
- Trips stay on the device. Please do not add accounts, tracking or uploads.
- Old saved trips and backups must keep working.
- Use made-up trips in screenshots and tests.

## Releases

Each push to `main` runs the tests, updates the web app and publishes a new APK. Pushes that only change documentation do not make a release.

The APK is signed with the standard debug key. That is fine for direct downloads, but Google Play needs a private key.
