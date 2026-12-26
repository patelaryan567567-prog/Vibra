# 🎧 VIBRA — AI Music Discovery, Streaming & JioPhone 4G Web App

> **Stream, discover, download offline, and vibe seamlessly across Smartphones, Tablets, Desktops, and JioPhone F220B (KaiOS 4G keypad phones).**

VIBRA is a full-stack music discovery and streaming platform powered by **React 19**, **Express + TypeScript**, **YouTube Data API v3**, **Gemini AI**, and a dedicated **native ES5 JioPhone F220B keypad engine** — built for zero-compromise playback, multi-language Indian & global discovery, synced lyrics, and offline listening.

---

## ✨ Key Features

### 🤖 AI Mood Discovery & Smart Radio
- **Gemini-Powered Mood Curation (`/api/ai/discover`)**: Type any vibe, activity, or emotion (e.g., *"Late night Hindi lo-fi drive"* or *"High-energy Punjabi workout"*) and VIBRA generates a curated playlist plan backed by live playable tracks.
- **Infinite Non-Stop Radio & Smart Queue**: Automatically replenishes upcoming songs with deduplication so playback never stalls in a short loop.
- **Up Next Spotlight**: Dedicated **Playing Next** preview card in the expanded player, caption bar, mini-player, and queue drawer so you always know what plays next.

### 🎤 Popular Singers Hub & Mood-Categorized Discographies
- **28+ Featured Popular Singers**: Arijit Singh, Yo Yo Honey Singh, Sidhu Moose Wala, Sonu Nigam, Diljit Dosanjh, Armaan Malik, Jubin Nautiyal, Neha Kakkar, Shreya Ghoshal, Badshah, Karan Aujla, Alka Yagnik, Atif Aslam, Kishore Kumar, Lata Mangeshkar, KK, B Praak, Guru Randhawa, AP Dhillon, and more.
- **Mood-Divided Artist Catalog**: Every singer's page organizes tracks into **Trending Hits**, **Romantic**, **Sad & Heartbreak**, **Chill & Lo-Fi**, **Party & Beats**, **Evergreen Classics**, **All Songs**, and **Music Videos**.
- **Category-Locked Auto-Load + Progressive "Load More (+New)"**:
  - Playing from a singer's category (e.g., *Arijit Singh · Romantic*) automatically loads **brand-new unrepeated songs from that exact singer and category** when the queue nears the end.
  - Independent per-category **Load More (+New)** fetches deeper pages while excluding already-loaded track IDs and titles.

### 🎵 Multi-Source Audio Engine, Video & Synced Lyrics
- **Seamless Audio + Video Toggle**: Switch instantaneously between high-res ambient artwork mode and official YouTube Music Video mode without interrupting playback.
- **Background & Screen-Off Audio Resolver (`/api/audio/resolve`, `/api/audio/stream`)**: Resolves direct audio streams and pre-warms upcoming tracks (`/api/audio/prewarm`) for fast playback startup and background listening.
- **Multi-Source Search (`/api/sources/search`)**: Aggregates direct audio streams across JioSaavn, SoundCloud, Audius, and Internet Archive alongside YouTube.
- **Live Synced Lyrics (`/api/lyrics`)**: Real-time synchronized lyrics panel with click-to-seek timestamps and AI-enhanced lyric formatting.

### 📱 Offline My Music, Library & PWA
- **Download for Offline Playback**: Save tracks directly into browser IndexedDB/offline storage with batch-download progress tracking, or export audio files straight to your device.
- **Personal Library & Backup/Restore**: Manage Favourites, custom Playlists, listening history/artist stats, and export/import JSON backups.
- **Installable PWA**: Includes Web App Manifest, service worker caching, and responsive dark-mode studio UI tailored for mobile, tablet, and desktop viewports.

### 📞 Native JioPhone F220B (KaiOS 2.5 / 4G Keypad) Support
VIBRA automatically detects genuine JioPhone / KaiOS keypad hardware in `index.html` and boots a lightweight, pure-ES5 engine (`/public/jio-f220b.js`) with **zero impact** on smartphones, tablets, or desktop browsers:
- Full Home, Search, 28 Popular Singers (with mood categories & category auto-load), AI Discovery, Player with **Up Next**, Lyrics, MP3 Download, and Saved Favourites.
- **Hardware Keypad Shortcuts**:
  | Key | Action |
  | :---: | :--- |
  | `1` | Open **Home** |
  | `3` | Open **Search** |
  | `0` | Open **Popular Singers** |
  | `2` / `8` | Scroll **Up** / **Down** |
  | `4` / `6` | **Previous** / **Next** Song |
  | `5` | **Play / Pause** |
  | `7` / `9` | Seek **-10s** / **+10s** |
  | `*` / `#` | **Volume -** / **Volume +** |
  | `D-Pad` / `OK` / `Menu` | Native virtual cursor, click, and browser menu |

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion, HLS.js
- **Backend**: Node.js, Express 4, `tsx` (TypeScript runtime), Gzip API compression & rate limiting
- **AI & Data APIs**: `@google/genai` (Gemini API), YouTube Data API v3, Multi-source Audio & Lyrics resolvers
- **Keypad Compatibility**: Pure ES5 standalone runtime (`/public/jio-f220b.js`) for Gecko 48 / KaiOS 2.5 QVGA devices

---

## 📁 Project Structure

```text
├── index.html                  # App entry + strict JioPhone/KaiOS hardware detector
├── server.ts                   # Express server, API routes, proxy streaming & Vite/static serving
├── server/
│   ├── youtube.ts              # YouTube search, trending, artist profiles, paginated category songs & key rotation
│   ├── gemini.ts               # Gemini mood discovery plans, lyrics enhancement & key rotation
│   ├── audioResolver.ts        # Stream resolution, pre-warming, multi-source search & HTTP range proxy
│   └── lyrics.ts               # Synced & plain lyrics fetcher
├── public/
│   └── jio-f220b.js            # Native ES5 engine for JioPhone F220B & KaiOS keypad phones
└── src/
    ├── App.tsx                 # Main SPA layout, navigation & PWA install prompt
    ├── pages/                  # HomePage, ExplorePage, SearchPage, ArtistPage, FavouritesPage, LibraryPage
    ├── components/             # PersistentPlayer, TrackCard, PopularSingersSection, LyricsPanel, AiDiscoveryPanel, etc.
    ├── context/                # PlayerContext, LibraryContext, OfflineMusicContext, OfflinePlayerContext, etc.
    ├── constants/              # Featured 28 singers metadata & mood classification rules
    └── services/               # Typed client API wrappers
```

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Copy `.env.example` to `.env` and add your API keys:
```bash
cp .env.example .env
```

```env
# Gemini API (supports backup keys: GEMINI_API_KEY_2, GEMINI_API_KEY_3, ... or GEMINI_API_KEYS)
GEMINI_API_KEY="your_gemini_api_key"

# YouTube Data API v3 (supports backup keys: YOUTUBE_API_KEY_2, ... or YOUTUBE_API_KEYS)
YOUTUBE_API_KEY="your_youtube_api_key"

# Public URL where the app is hosted
APP_URL="http://localhost:3000"
```

> **Tip:** Both Gemini and YouTube clients support **automatic multi-key rotation** via numbered env vars (`*_2`, `*_3`, ...) or comma-separated `GEMINI_API_KEYS` / `YOUTUBE_API_KEYS` to gracefully handle quota limits.

### 4. Run in development
```bash
npm run dev
```
The server starts on **`http://localhost:3000`** with Express API routes and Vite middleware mounted together.

### 5. Build & run in production
```bash
npm run build
npm start
```

### 6. Type-check / Lint
```bash
npm run lint
```

---

## 🔌 Main API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/config-status` | Checks whether YouTube & Gemini keys are configured |
| `GET` | `/api/youtube/trending` | Trending music tracks with region & language filters |
| `GET` | `/api/youtube/category` | Mood & discovery category feeds (`trending`, `energetic`, `sad`, `discover`) |
| `GET` | `/api/youtube/search` | Paginated YouTube song & video search |
| `GET` | `/api/youtube/artist` | Artist discography, poster & related artists |
| `POST` | `/api/youtube/artist/songs` | Paginated, deduplicated songs for a specific singer & mood category |
| `POST` | `/api/ai/discover` | Gemini-powered mood playlist generation |
| `GET` | `/api/lyrics` | Fetch synced or plain lyrics for a playing track |
| `GET` | `/api/audio/resolve` | Resolve background-playable audio stream |
| `GET` | `/api/audio/stream` | Range-capable audio stream & MP3/audio download proxy |
| `POST` | `/api/audio/prewarm` | Pre-warm upcoming track streams for instant playback |
| `GET` | `/api/sources/search` | Search JioSaavn, SoundCloud, Audius & Internet Archive |

---

## 📱 Testing JioPhone F220B Mode on Desktop

Want to preview the JioPhone keypad experience on your laptop browser? Append `?f220b=1` to the URL:
```text
http://localhost:3000/?f220b=1
```
To return to the standard smartphone/desktop experience, remove the parameter or use `?desktop=1`.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to fork the repo and open a pull request.

## 📄 License

This project is intended for educational and personal use. Ensure your usage of YouTube Data API v3 and third-party media sources complies with their respective Terms of Service.
