# ⚡ Electronics Inventory & Project Manager (Local Server Edition)

A self-hosted local app with persistent file-based storage. Your data lives in
`data/inventory.db` — a single SQLite file you fully own.

## Requirements

- [Node.js](https://nodejs.org) v18+

## Install & Run

```bash
npm install
npm start
```

Open http://localhost:3000

## Where is my data?

- **`data/inventory.db`** — your entire database in one portable file
- Copy this file to back up, move to another computer, or sync via Dropbox/iCloud/Git

## Browser Independence

Because data lives on disk (not in IndexedDB), you can:
- Open the app in Chrome today, Firefox tomorrow — same data
- Access from any browser on the same machine
- Access from your phone on the same Wi-Fi at `http://<your-pc-ip>:3000`

## Multi-Device Sync (Optional)

Put the whole project folder inside Dropbox / iCloud / Syncthing.
Run `npm start` on whichever machine you're using. The `.db` file syncs.
⚠️ Don't run it on two machines at the same time.

## Backup

- **Manual**: copy `data/inventory.db` anywhere
- **In-app**: click ⬇ Export for a JSON snapshot
- **Git**: `git init` in the project folder, commit the `.db` periodically

## Run on Startup (optional)

### macOS / Linux
Add to your crontab (`crontab -e`):
```
@reboot cd /path/to/electronics-inventory && /usr/local/bin/npm start
```

### Windows
Use [PM2](https://pm2.keymetrics.io/) or Task Scheduler:
```bash
npm install -g pm2
pm2 start server.js --name inventory
pm2 save
pm2 startup
```

## Access From Your Phone

1. Find your computer's local IP: `ipconfig` (Win) or `ifconfig` (Mac/Linux)
2. Open `http://192.168.x.x:3000` on your phone — same Wi-Fi network