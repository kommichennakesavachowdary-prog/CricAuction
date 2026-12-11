# CrickAuction Pro — IPL & Global T20 Auction Simulator

Welcome to **CrickAuction Pro**, a broadcast-grade IPL and global T20 auction game featuring all 10 IPL franchises, custom musical team anthems, RTM mechanics, and multiplayer room synchronization.

## 🚀 Deployment Instructions (GitHub & Vercel)

1. **Upload to GitHub**:

   * Create a new repository on GitHub (e.g., `crickauction`).

   * Upload all repository files (`index.html`, `style.css`, `script.js`, `players.json`, `package.json`, and `README.md`) to the root directory.

2. **Deploy on Vercel**:

   * Log into [Vercel](https://vercel.com).

   * Click **Add New...** -> **Project** and import your GitHub repository.

   * Leave build settings as default (Framework Preset: Other / Static).

   * Click **Deploy**. Vercel will instantly generate a live URL for you to share with friends!

## 🌐 Online Multiplayer Configuration (Firebase)

To enable cloud-synced multi-device multiplayer rooms:

1. Create a project on the [Firebase Console](https://console.firebase.google.com/).

2. Enable **Firestore Database** or Realtime Database in test mode.

3. Configure your security rules to allow read/write access for room documents under `/artifacts/crickauction/public/data/auction_rooms`.

```

```