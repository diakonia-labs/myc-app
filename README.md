# myc-app

**Manage Your Church** app for iOS, iPadOS, Android, Windows, macOS and Linux.

Manage Your Church (MYC) is an open source ERP for evangelical churches. This repository contains the cross-platform, **local-first** client app: it works fully offline and syncs with the cloud when a connection is available.

> 🚧 **Status:** early development. There is nothing to use yet, but you can build and run the app.

## Features

- **Members & families**: member directory, families, visitors, baptisms, membership status.
- **Ministries & groups**: ministries, small groups / cell groups, leaders, attendance.
- **Events & calendar**: services, events, room bookings, volunteers and shifts.
- **Finances**: tithes, offerings, expenses, budgets, donation receipts.
- **Multi-church**: one organization can manage several churches / campuses, with per-church roles.
- **End-to-end encrypted**: data is encrypted on your devices before it is synced. The server (official cloud or self-hosted) stores only encrypted data and cannot read it.
- **Spanish and English** user interface.

## Operating modes

On first launch you choose how the app stores your data. You can change it later in Settings.

| Mode | Account required | Where data lives |
|------|------------------|------------------|
| **Cloud** | Yes | On your device, synced end-to-end encrypted with the official Manage Your Church cloud |
| **Local only** | No | Only on your device, never sent anywhere |
| **Self-hosted** | Yes | On your device, synced end-to-end encrypted with your own server running [`myc-api`](https://github.com/diakonia-labs/myc-api) |

## Platforms

| Platform | Technology |
|----------|------------|
| iOS / iPadOS / Android | React Native (Expo) |
| Windows / macOS / Linux | React Native Web + Electron |

## Tech stack

- [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/) and Expo Router
- [React Native Web](https://necolas.github.io/react-native-web/) + [Electron](https://www.electronjs.org/) for desktop
- [PowerSync](https://www.powersync.com/) for local-first SQLite and sync with PostgreSQL
- [NativeWind](https://www.nativewind.dev/) and [React Native Reusables](https://github.com/founded-labs/react-native-reusables) for styling and UI components
- [i18next](https://www.i18next.com/) for translations
- TypeScript, pnpm
- UX/UI designed in [Penpot](https://penpot.app/)

## Architecture

```
┌──────────── myc-app ────────────┐
│  UI  ──reads/writes──▶  SQLite  │
│     encrypt ▲▼ decrypt          │
│                (PowerSync SDK)  │
└──────┬───────────────────▲──────┘
       │ encrypted changes │ encrypted changes
       ▼                   │
   myc-api (Go)  ──▶  PostgreSQL ──▶ PowerSync Service
   auth & permissions    (logical replication)
```

PowerSync stores data locally in SQLite, and the UI always works against that local database, so the app is fast and usable offline. In Cloud and Self-hosted modes, changes are encrypted on the device and uploaded to `myc-api`, which checks authentication and permissions. The PowerSync Service then streams changes back to each authorized device, where they are decrypted.

## Getting started

You need [Node.js](https://nodejs.org/) 24 or later, [pnpm](https://pnpm.io/) 12, and [Android Studio](https://developer.android.com/studio) or Xcode to build the mobile app. Expo Go is not supported, because the app will use native modules.

```bash
pnpm install
pnpm android   # or: pnpm ios
```

The first build takes several minutes. After that, `pnpm start` is enough while native dependencies don't change.

For Android builds, set `ANDROID_HOME` to your Android SDK and `JAVA_HOME` to a compatible JDK, such as the one bundled with Android Studio.

To build and open the desktop app:

```bash
pnpm desktop
```

To work on it with live reload, run `pnpm web` and, in another terminal, `pnpm desktop:dev`.

> ⚠️ In a browser (`pnpm web`), the database is not encrypted. Use made-up data only.

On Linux without a system keyring, the desktop app asks for a password. To see those screens on any system, build it and run `pnpm exec electron dist-electron/main.js --keychain=weak` with a new data folder (`--user-data-dir=<folder>`).

Databases created by earlier development builds are not converted. If the app says it can't open your data, clear its storage. On desktop, close the app and delete its `Manage Your Church Dev` data folder.

To run the desktop end-to-end tests, which use a temporary data folder:

```bash
pnpm build:web && pnpm build:electron
pnpm e2e:desktop
```

For the mobile ones, install [Maestro](https://maestro.dev/), open an Android emulator and run the commands below. They erase the app's data on the emulator.

```bash
pnpm android --variant release
pnpm e2e:android
```

Before opening a pull request, run the same checks as CI:

```bash
pnpm lint
pnpm format:check
pnpm tokens:check
pnpm typecheck
pnpm test
```

## Related repositories

- [myc-api](https://github.com/diakonia-labs/myc-api): backend API (Go + PostgreSQL), self-hostable with Docker
- [myc-web](https://github.com/diakonia-labs/myc-web): project website, tutorials and downloads

## License

[GNU Affero General Public License v3.0](LICENSE)
