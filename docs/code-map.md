# Code map

[← Back to the main page](../README.md)

Which file to open for each part of the app.

## Screens

| In the app | File |
|---|---|
| List of trips | [src/screens/Home.js](../src/screens/Home.js) |
| New trip, edit trip | [src/TripSheet.js](../src/TripSheet.js), [src/Calendar.js](../src/Calendar.js) |
| An open trip and its tabs | [src/screens/Trip.js](../src/screens/Trip.js) |
| Itinerary | [src/screens/Itinerary.js](../src/screens/Itinerary.js) |
| Explore | [src/screens/Explore.js](../src/screens/Explore.js) |
| Things to check | [src/screens/Checks.js](../src/screens/Checks.js) |
| Budget | [src/screens/Budget.js](../src/screens/Budget.js) |
| Splitting costs | [src/screens/Split.js](../src/screens/Split.js) |
| Packing | [src/screens/Packing.js](../src/screens/Packing.js) |
| Bookings | [src/screens/Bookings.js](../src/screens/Bookings.js) |
| Journal | [src/screens/Journal.js](../src/screens/Journal.js) |
| Travel day | [src/screens/TravelDay.js](../src/screens/TravelDay.js) |
| Trip pack | [src/TripPack.js](../src/TripPack.js) |
| Restaurant menu | [src/MenuSheet.js](../src/MenuSheet.js) |
| About a sight | [src/InfoSheet.js](../src/InfoSheet.js) |
| Backup and restore | [src/BackupSheet.js](../src/BackupSheet.js) |

## Behind the screens

| Job | File |
|---|---|
| Starts the app, loads and saves trips, undo | [App.js](../App.js) |
| Rules for dates, money, checks, sharing text and backups | [src/trips.js](../src/trips.js) |
| Reads a pasted booking confirmation | [src/paste.js](../src/paste.js) |
| Emergency numbers and phrases | [src/guide.js](../src/guide.js) |
| Shamsi calendar | [src/jalali.js](../src/jalali.js) |
| Language, Persian digits | [src/i18n.js](../src/i18n.js), [src/fa.js](../src/fa.js) |
| Wikipedia lookup | [src/wiki.js](../src/wiki.js) |
| Places from OpenStreetMap | [src/places.js](../src/places.js) |
| Day planner | [src/planner.js](../src/planner.js), [src/PlanSheet.js](../src/PlanSheet.js), [src/locate.js](../src/locate.js) |
| Day map | [src/MapSheet.js](../src/MapSheet.js), [src/tiles.js](../src/tiles.js) |
| Opening hours | [src/hours.js](../src/hours.js) |
| Weather | [src/weather.js](../src/weather.js), [src/WeatherRow.js](../src/WeatherRow.js) |
| Sharing a trip | [src/ShareSheet.js](../src/ShareSheet.js) |
| Your location | [src/location.js](../src/location.js), [src/location.web.js](../src/location.web.js) |
| Saving, picking and sharing files | [src/files.js](../src/files.js), [src/files.web.js](../src/files.web.js) |
| Journal photos | [src/photos.js](../src/photos.js), [src/photos.web.js](../src/photos.web.js) |
| Reminders | [src/reminders.js](../src/reminders.js), [src/reminders.web.js](../src/reminders.web.js) |
| Colors for light and dark mode | [src/theme.js](../src/theme.js) |
| Shared buttons, cards, inputs and text | [src/ui.js](../src/ui.js) |
| Builds the web app and its offline support | [scripts/build-web.mjs](../scripts/build-web.mjs) |
| Automatic test, web app and APK builds | [.github/workflows/build.yml](../.github/workflows/build.yml) |

A file ending in `.web.js` replaces the file with the same name in the web app.

## How it fits together

```mermaid
flowchart LR
  S[Screens] -->|change a trip| A[App.js]
  A -->|save| D[(Device storage)]
  D -->|load| A
  A -->|trips| S
  S -->|ask| R[Rules in trips.js and paste.js]
  A -->|schedule| N[Reminders]
  T[Tests] --> R
```

`App.js` holds all trips and saves them after every change. The rules contain no screen code, so the tests can run them directly.

## What a trip looks like

```js
{
  id, destination, start: '2027-06-18', end: '2027-06-23',
  currency: '€', cover: '#0F766E', budget: 120000,
  activities: [{ id, day, time, name, place, type, menu, menuLink, menuPhotos, info }],
  expenses:   [{ id, name, cents, type, paidBy, sharedBy, noSplit }],
  packing:    [{ id, name, done }],
  bookings:   [{ id, type, title, code, when, address, day }],
  journal:    [{ id: '2027-06-18', note, photos }],
  people: [], remind: false,
  passport, country, language, rate,  // trip pack
  base, center, hotelGeo, weather, myName
}
```

- Money is stored in whole cents, so `120000` is €1,200.
- Dates are `YYYY-MM-DD` and times are `HH:MM`.
- `normalize` in `trips.js` fills in fields that older saved trips do not have. Add a default there when you add a field.
