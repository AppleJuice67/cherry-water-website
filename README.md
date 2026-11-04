# Cherry Water Management System

A point-of-sale and bookkeeping app for a small water refilling station. It is built for a tablet at the counter, also works on a desktop PC, and **runs fully offline**: all data is stored on the device, and the app can be installed like a normal app.

## Features

- **New Order:** big touch-friendly product tiles with quantity steppers, one-tap recent customers, cash shortcuts, and automatic change.
- **Delivery pricing:** ₱30 pickup plus ₱5 per gallon delivery (₱35).
- **Dashboard:** sales, orders, expenses, and a "kept after expenses" ring for today, the last 7 days, all time, or any date.
- **Sales History:** searchable transactions and totals.
- **Inventory:** simple stock counts per item and category.
- **Expenses:** daily purchases, categories, and a water vs electricity bill comparison.
- **Backup & data:** download or import a backup file, load sample data, or erase everything (click the initials in the top right).

## Tech

React 19, TypeScript, Vite, MUI, IndexedDB for storage, and a small service worker for offline use. There is no server and no database to host.

## Run it

```bash
npm install
npm run dev        # http://localhost:8443
npm run build      # production build in dist/
npm run preview    # try the production build, including offline mode
```

## Offline and install

After the first visit, the service worker saves the whole app, so it loads with no internet. Open the deployed site (it must be `https`) and choose **Install app** or **Add to Home Screen**. Offline mode only works in the production build (`npm run build`, then `npm run preview`), not in `npm run dev`.

## Where the data lives

Sales, expenses, and stock are saved in the browser's IndexedDB on each device. They are **not shared between devices**, and clearing the browser's site data erases them. Use **Backup & data → Download backup** regularly, and import that file to move to another device.

## Moving data from the old SQLite version

```bash
npm install
npm run export-legacy -- data/cherry-water.db cherry-water-backup.json
```

Then open the app, click your initials, choose **Import backup**, and select the file.

## Deploy to Vercel

1. Push the project to GitHub (the `.gitignore` already skips `node_modules`, `dist`, and database files).
2. In Vercel choose **Add New → Project**, import the repository, and keep the defaults (Vite, `npm run build`, `dist`).
3. Visitors get their own private, empty copy of the data. Use **Load sample data** to explore the demo.

## Project layout

```
src/
  api/          thin functions the pages call (Dashboard, Sales, Inventory, Expenses)
  db/           storage and business rules: IndexedDB, price checks, totals, backup
  pages/        one file per screen
  components/   top navigation, backup dialog
  theme.ts      MUI theme (Ripple design tokens)
  index.css     CSS variables and layout
public/         manifest, icons, service worker (sw.js)
scripts/        one-time export of the old SQLite database
```
