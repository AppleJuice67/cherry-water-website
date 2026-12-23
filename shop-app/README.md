# Cherry Water Management System

A point-of-sale and bookkeeping app for a small water refilling station. It is built for a tablet at the counter, also works on a desktop PC or phone, and **runs fully offline**: all data is stored on the device, and the app installs like a normal app.

**Live demo:** [VERCEL_ADDRESS](https://cherry-water-management-system.vercel.app/) (use **Settings → Load sample data** to explore)

| New Order | Dashboard | Dark mode |
|---|---|---|
| ![New Order](docs/new-order.png) | ![Dashboard](docs/dashboard.png) | ![Dark mode](docs/dark.png) |

## Features

**Selling**
- **New Order:** big touch-friendly product tiles with quantity steppers, recent-customer buttons and search, cash shortcuts, and automatic change.
- **Your own prices:** change them in **Settings → Prices**. Past sales keep the price they were sold at.
- **Pay later:** save an order as unpaid and mark it paid when the customer pays.

**Bookkeeping**
- **Dashboard:** sales, orders, expenses, unpaid orders, and a "kept after expenses" ring for today, the last 7 days, all time, or any date.
- **Sales History:** searchable transactions with totals, void, delete, and mark as paid.
- **Inventory:** stock counts per item and category. Selling a container lowers the stock of the item chosen in Settings.
- **Expenses:** daily purchases, categories, and a water vs electricity bill comparison.

**Safety and experience**
- **Settings:** back up or import a file, change prices, choose the stock item and bill categories the app uses, pick light or dark, load sample data, or erase everything.
- **Backup reminder:** after closing time (5:30 PM) the app reminds you to back up if anything changed. If you miss it, the reminder stays until a backup is made.
- **Dark mode** with a water-wave transition, a loading screen, and confirmation dialogs for risky actions.
- **Installable and offline:** works with no internet after the first visit.

## Tech

React 19, TypeScript, Vite, MUI, IndexedDB for storage, and a service worker for offline use. There is no server and no database to host.

## Run it locally

You need [Node.js](https://nodejs.org) 20.19 or newer (or 22.12+).

```bash
npm install
npm run dev        # http://localhost:8443
npm run build      # production build in dist/
npm run preview    # try the production build, including offline mode
npm test           # check the sales, stock, and backup rules
npm run typecheck  # check the TypeScript types
```

Run these inside the `shop-app` folder.

## Install it as an app

Open the deployed site (it must be `https`), then:

- **Android (Chrome):** menu (⋮) → **Install app**, or use the **Install app** button in the top bar.
- **iPhone / iPad (Safari):** Share button → **Add to Home Screen**.
- **PC (Chrome or Edge):** click the install icon in the address bar.

The installed app opens full screen with no browser bar.

## Use it offline

After the first visit, the service worker saves the whole app, so it loads with no internet. To test: open the site once, switch on airplane mode, then reopen the app.

Offline mode only works in the production build (`npm run build`, then `npm run preview`) and on the deployed site, not in `npm run dev`.

## Where your data lives

Sales, expenses, and stock are saved in the browser's storage (IndexedDB) **on each device**, under the exact web address you use. They are not in the cloud and not on Vercel.

- They are **not shared between devices**. Pick one main device for real sales.
- **Clearing the browser's site data, or uninstalling the app, erases them.**
- Each web address has its own data. Always use the same production address.

**Back up regularly:** open **Settings** and click **Back up now**. On a computer this downloads a file. On a phone or tablet it opens the share menu, so you can send it to Google Drive, Messenger, or email. Keep a copy somewhere other than the device. The file contains customer names, so don't post it publicly.

**Restore or move to another device:** open the app there, go to **Settings** → **Import a backup**, and choose the file. This replaces everything on that device, including prices, so an older file also brings back its older prices.

## Moving data from the old SQLite version

Only needed if you used the earlier version that stored data in `data/cherry-water.db`:

```bash
npm install
npm run export-legacy -- data/cherry-water.db cherry-water-backup.json
```

Then open the app, go to **Settings** → **Import a backup**, and select the file.

## Deploy to Vercel

1. Push the project to GitHub (the `.gitignore` skips `node_modules`, `dist`, and database files). Commit `package-lock.json`.
2. In Vercel choose **Add New → Project**, import the repository, set **Root Directory** to `shop-app`, and keep the other defaults (Vite, `npm run build`, `dist`).
3. Use the **production address** for real use and for installing the app. Visitors each get their own private, empty copy of the data.

## Project layout

```
src/
  api/          thin functions the pages call (Dashboard, Sales, Inventory, Expenses)
  db/           storage and business rules: IndexedDB, price checks, totals, backup
  pages/        one file per screen
  components/   navigation, shared screen parts (ui.tsx), dialogs, and backup helpers
  theme/        light/dark mode and the wave transition
  index.css     CSS variables and layout
  sw.js         offline support; the build adds the file list and publishes it as /sw.js
public/         manifest and icons
scripts/        one-time export of the old SQLite database
```

## Known limitations

- Data stays on each device, with no cloud sync, by design, so the app works offline.
- There is no login. Anyone who can open the device can use the app.
- Clearing browser data erases records unless you have a backup.
