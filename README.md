<p align="center">
  <a href="https://hiradvayo.github.io/trip-planner/"><img src="docs/images/banner.png" alt="Trip Planner: your whole trip in one app. No account, no ads, works offline."></a>
</p>

<p align="center">
  <a href="https://github.com/hiradvayo/trip-planner/releases/latest"><img src="https://img.shields.io/github/v/release/hiradvayo/trip-planner?label=version&color=0F766E" alt="Latest version"></a>
  <a href="https://github.com/hiradvayo/trip-planner/actions/workflows/build.yml"><img src="https://github.com/hiradvayo/trip-planner/actions/workflows/build.yml/badge.svg?branch=main" alt="Build status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/hiradvayo/trip-planner?color=0F766E" alt="MIT license"></a>
</p>

<h3 align="center">
  <a href="https://hiradvayo.github.io/trip-planner/">Open the app</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/hiradvayo/trip-planner/releases/latest/download/trip-planner.apk">Download for Android</a>
  &nbsp;·&nbsp;
  <a href="docs/guide.md">User guide</a>
</h3>

Trip Planner keeps your daily plan, budget, packing list, bookings and travel notes together. Everything is saved on your own device.

## Find what you need

| I want to… | Go to |
|---|---|
| Try the app right now | [Open it in your browser](https://hiradvayo.github.io/trip-planner/) |
| Put it on my phone | [Get the app](#get-the-app) |
| See what it can do | [Features](#features) |
| Learn how to use a feature | [User guide](docs/guide.md) |
| Know what happens to my data | [Privacy](docs/privacy.md) |
| See what changed | [Changelog](CHANGELOG.md) |
| Report a problem or suggest an idea | [Open an issue](https://github.com/hiradvayo/trip-planner/issues/new/choose) |
| Run or change the code | [For developers](#for-developers) |
| Find a certain file | [Code map](docs/code-map.md) |

## Get the app

| Device | How |
|---|---|
| **Android** | [Download the APK](https://github.com/hiradvayo/trip-planner/releases/latest/download/trip-planner.apk), open it, and allow the install if your phone asks. |
| **iPhone or iPad** | Open the [web app](https://hiradvayo.github.io/trip-planner/) in Safari, tap **Share**, then **Add to Home Screen**. |
| **Computer** | Open the [web app](https://hiradvayo.github.io/trip-planner/). In Chrome or Edge you can also choose **Install**. |

The app is not on Google Play or the App Store. [Step-by-step install help](docs/guide.md#install)

<details>
<summary><b>What is different between the Android app and the web app?</b></summary>
<br>

| | Android app | Web app |
|---|:---:|:---:|
| Plans, budget, packing, bookings, journal notes | ✅ | ✅ |
| Travel day, trip pack, trip check | ✅ | ✅ |
| Backup and restore | ✅ | ✅ |
| Reminders | ✅ | – |
| Photos in the journal | ✅ | – |

The two apps do not share data by themselves. Use [backup and restore](docs/guide.md#backup-and-restore) to move your trips.

</details>

## Features

<table>
  <tr>
    <td width="33%" align="center"><img src="docs/images/itinerary.png" width="230" alt="Itinerary screen with a day of activities in Rome"></td>
    <td width="33%" align="center"><img src="docs/images/today.png" width="230" alt="Travel day screen showing the next activity and how long until it starts"></td>
    <td width="33%" align="center"><img src="docs/images/budget.png" width="230" alt="Budget screen with spending by category and who owes whom"></td>
  </tr>
  <tr>
    <td valign="top"><b><a href="docs/guide.md#itinerary">Itinerary</a></b><br>Plan each day with times and places, and open any place in your maps app.</td>
    <td valign="top"><b><a href="docs/guide.md#travel-day">Travel day</a></b><br>See what is next, how long you have, and the bookings you need today.</td>
    <td valign="top"><b><a href="docs/guide.md#budget-and-splitting-costs">Budget</a></b><br>Track spending by category and see who owes whom.</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/bookings.png" width="230" alt="Bookings screen with a flight, a hotel and a ticket"></td>
    <td align="center"><img src="docs/images/packing.png" width="230" alt="Packing list with four of six items packed"></td>
    <td align="center"><img src="docs/images/trip-pack.png" width="230" alt="Trip pack with passport check, emergency numbers and phrases"></td>
  </tr>
  <tr>
    <td valign="top"><b><a href="docs/guide.md#bookings">Bookings</a></b><br>Keep codes and addresses at hand. Paste a confirmation and the app fills in the details.</td>
    <td valign="top"><b><a href="docs/guide.md#packing">Packing</a></b><br>Tick things off, with common items one tap away.</td>
    <td valign="top"><b><a href="docs/guide.md#trip-pack">Trip pack</a></b><br>Passport check, emergency numbers, useful phrases and a currency converter.</td>
  </tr>
</table>

Available in **English and Persian (فارسی)**, with a right-to-left layout.

New: [plan a day automatically](docs/guide.md#plan-this-day), see it on a [map](docs/guide.md#map-of-the-day), check the [weather](docs/guide.md#weather) and [share a whole trip](docs/guide.md#share-a-whole-trip).

Also included: [places to explore](docs/guide.md#explore) near you or at your destination, [restaurant menus](docs/guide.md#restaurant-menus), [facts about sights](docs/guide.md#about-a-sight), a [travel journal](docs/guide.md#journal), a [trip check](docs/guide.md#trip-check) that spots gaps in your plan, [reminders](docs/guide.md#reminders), [sharing](docs/guide.md#share-your-plan), and [light and dark mode](docs/images/dark-mode.png).

*The screenshots use made-up sample trips.*

## For developers

Trip Planner is built with [Expo](https://expo.dev) and React Native. One codebase makes the Android app and the web app. You need [Node.js](https://nodejs.org) 24 or newer.

```bash
git clone https://github.com/hiradvayo/trip-planner.git
cd trip-planner
npm install
npm run web
```

| Command | What it does |
|---|---|
| `npm run web` | Runs the app in your browser |
| `npm start` | Shows a QR code to open the app with Expo Go on an iPhone (on Android, reminders stop it from starting in Expo Go) |
| `npm test` | Runs the tests |
| `npm run build:web` | Builds the installable web app into `dist/` |

```text
trip-planner/
├── App.js              Starts the app, loads and saves trips
├── src/
│   ├── screens/        The main screens
│   ├── trips.js        Rules for dates, money and trips
│   ├── paste.js        Reads the details from a pasted booking
│   └── …               Forms, colors, shared parts, files, photos, reminders
├── tests/              Tests for the rules
├── docs/               User guide, privacy, code map, images
├── public/             Files for the web app
├── assets/             App icons
└── .github/            Automatic builds and issue forms
```

- [Code map](docs/code-map.md): which file does what, and how a trip is stored
- [Contributing](CONTRIBUTING.md): how to make a change, and how releases work

## License

[MIT](LICENSE)
