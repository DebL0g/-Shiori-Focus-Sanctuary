# 栞 Shiori — Focus Sanctuary

A serene, art-driven deep-focus desktop studio built with **Electron**. Designed for uninterrupted study, creative flow, and active recall — pairing an orbital focus timer with **Hatsune Miku Study Radio**, an offline procedural ambient soundscape mixer, 3D spaced-repetition flashcards, and dynamic high-resolution portrait themes.

![Shiori Focus Sanctuary](screenshots/sanctuary.png)

---

## Features

### 1. Deep Focus Sanctuary
- **Orbital SVG Timer** with **Deep Focus** (`15m`, `25m`, `50m`, `90m`), **Short Rest** (`5m`), **Long Rest** (`15m`), and **Flow ∞** (open stopwatch) modes.
- **Single Mindful Intention** anchor with craft tags (*Study, Create, Code, Read, Write, Recall*).
- **Auto-Cycle** mode to automatically transition between Focus and Rest blocks, with desktop notifications and a synthesized completion chime.
- **Breathing Reset Guide** (*Box 4-4-4-4* and *Calm 4-7-8* animated cadence).
- **Zen Mode** (`Z`) for full-bleed artwork + floating timer, and a **Compact Desk Widget** (`420×580`) with pin-on-top support.

### 2. Miku Study Radio & Ambient Soundscape
- Built-in **Miku Study Radio** streaming official **STUDY WITH MIKU** sessions and relaxing Vocaloid piano instrumentals directly inside the app, plus support for adding any custom YouTube URL or video ID.
- **Offline Procedural Web Audio Mixer** with 5 mixable channels (*Rain, Night Breeze, Warm Vinyl, Harmonic Drone, Glass Chimes*) and a live waveform visualizer — layer rain or vinyl right underneath Miku Radio.

![Miku Radio and Ambient Soundscape](screenshots/miku-sound.png)

### 3. Recall Studio (3D Flashcards)
- Active-recall **3D flip flashcards** with custom decks, card creation, shuffle, mastery progress tracking, and keyboard shortcuts (`F` to flip, `1` / `2` / `3` to rate *Again / Good / Mastered*).

![Recall Flashcard Studio](screenshots/recall.png)

### 4. Curated High-Res Portrait Gallery
- **12 curated portrait artworks** with dynamic theme palettes — selecting any scene shifts the editorial hero frame, atmospheric backdrop, and UI accent color.

![Sanctuary Gallery](screenshots/gallery.png)

### 5. Focus Rhythm & Daily Goal
- Configurable **Daily Focus Goal** (`1h` / `2h` / `3h` / `4h`) with live progress tracking.
- Local analytics including total deep time, completed blocks, daily streak, 7-day breakdown, craft distribution, and a **28-day consistency heatmap**.

![Focus Rhythm Analytics](screenshots/rhythm.png)

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start / Pause focus timer |
| `R` | Reset timer |
| `Z` | Toggle Zen Mode |
| `M` | Toggle ambient soundscape |
| `F` | Flip flashcard (in Recall view) |
| `1` / `2` / `3` | Rate card: Again / Good / Mastered (in Recall view) |
| `Esc` | Exit Zen Mode or close modal |

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or later)

### Installation & Run
```bash
git clone https://github.com/DebL0g/To-Do-list.git
cd To-Do-list
npm install
npm start
```

---

## Project Structure

```text
├── main.js              # Electron main process, frameless window & YouTube referer handling
├── Preload.js           # Secure IPC bridge for window controls
├── index.html           # Application shell & studio views
├── style.css            # Editorial glassmorphism styling & dynamic scene variables
├── js/
│   ├── scenes.js        # 12 curated high-res portrait themes & accent palettes
│   ├── audio.js         # Offline procedural Web Audio ambient synthesizer
│   ├── storage.js       # LocalStorage persistence, decks, tracks & analytics
│   └── app.js           # Timer, Miku Radio, Recall Studio & UI controller
├── assets/gallery/      # High-resolution portrait artwork collection
└── screenshots/         # App preview screenshots
```

---

## Credits & Artwork Disclaimer

- **Artwork & Icons:** I do **not** own any of the illustrations used in `assets/gallery/`, `assets/icon.*`, or the screenshots above. All images were collected from **Pinterest** and **X (Twitter)** for personal, non-commercial use only. All rights belong strictly to their respective original artists and copyright holders (including visible credits such as `Wwtemx`, `@4869ntmmmm`, and Takehiko Inoue / *Vagabond*).
- **Music & Characters:** Hatsune Miku and all embedded *STUDY WITH MIKU* / Vocaloid music streams belong to **Crypton Future Media, Inc.** and their respective creators on YouTube.
- **Credit or Removal:** If you are the artist or rights holder of any image in this repository and would like proper attribution added or your artwork removed, please open an issue on this repository and it will be updated or taken down promptly.

