# 栞 Shiori — Focus Sanctuary

A serene, art-driven deep-focus desktop studio built with **Electron**. Designed for uninterrupted study, creative flow, and active recall — pairing an orbital focus timer with a **native custom Sound Studio** (nostalgic summer piano, *haruka nakamura*, *STUDY WITH MIKU*, and offline procedural ambient soundscapes under one unified master mixer), 3D spaced-repetition flashcards, tactile physics interactions, and dynamic high-resolution portrait themes.

![Shiori Focus Sanctuary](screenshots/sanctuary.png)

---

## Features

### 1. Deep Focus Sanctuary
- **Orbital SVG Timer** with **Deep Focus** (`15m`, `25m`, `50m`, `90m`), **Short Rest** (`5m`), **Long Rest** (`15m`), and **Flow ∞** (open stopwatch) modes.
- **Single Mindful Intention** anchor with craft tags (*Study, Create, Code, Read, Write, Recall*).
- **Auto-Cycle** toggle to automatically transition between Focus and Rest blocks, with desktop notifications and a synthesized completion chime.
- **Breathing Reset Guide** (*Box 4-4-4-4* and *Calm 4-7-8* animated cadence).
- **Zen Mode** (`Z`) for full-bleed artwork + floating timer, and a **Compact Desk Widget** (`420×580`) with pin-on-top support.

### 2. Native Sound Studio & Unified Mixer
- **Custom Native Audio Deck** powered by a headless audio engine (zero third-party video UI) with a spinning vinyl cover, Play/Pause/Prev/Next, Loop switch, interactive seek scrubber, and live waveform visualizer.
- **17 Curated Focus Tracks** filtered by **All · Summer · Haruka · Miku · Serene** — including nostalgic summer piano (*Midsummer Dream*, *summertime record*, *at the edge of the world*, *Lit*), *haruka nakamura* (*Light Song*, *Lamp feat. Nujabes*, *Still Life*, *Blue Forest II*, *Curtain Call*), official *STUDY WITH MIKU* sessions, Nujabes, Uyama Hiroto, and Ichiko Aoba — plus custom URL importing.
- **Unified Master Volume & 6-Channel Mixer:** One **Master Volume** slider and **Master Audio** mute toggle scales **Music** and all **5 Offline Procedural Ambient Channels** (*Rain, Breeze, Vinyl, Drone, Chimes*) together.

![Shiori Sound Studio](screenshots/miku-sound.png)

### 3. Tactile Micro-Interaction Physics
- **Toggle to Squash:** Elastic capsule-stretch & spring overshoot on pill switches (*Auto-Cycle, Master Audio, Loop*).
- **Magnetic Buttons:** Cursor-tracking magnetic pull with smooth spring return on primary action controls.
- **Skeleton Handoff:** Shimmering skeleton loader that cross-fades cleanly into decoded artwork and track covers.
- **Tab Pill Glide:** Spring-gliding frosted glass highlight across Navigation Tabs, Timer Modes, and Radio Filters.
- **Origin-Aware Menu:** Click `⋯` in the titlebar or **right-click anywhere** to open the Quick Studio menu scaling directly from your cursor/anchor quadrant.
- **Velocity Tilt:** Real-time pointer-velocity 3D tilt with damped spring return on the Hero Art Frame, Album Cover, 3D Flashcards, and Gallery cards.

### 4. Recall Studio (3D Flashcards)
- Active-recall **3D flip flashcards** with custom decks, card creation, shuffle, mastery progress tracking, and keyboard shortcuts (`F` to flip, `1` / `2` / `3` to rate *Again / Good / Mastered*).

![Recall Flashcard Studio](screenshots/recall.png)

### 5. Curated High-Res Portrait Gallery
- **12 curated portrait artworks** with dynamic theme palettes — selecting any scene shifts the editorial hero frame, atmospheric backdrop, and UI accent color.

![Sanctuary Gallery](screenshots/gallery.png)

### 6. Focus Rhythm & Daily Goal
- Configurable **Daily Focus Goal** (`1h` / `2h` / `3h` / `4h`) with live progress tracking.
- Local analytics including total deep time, completed blocks, daily streak, 7-day breakdown, craft distribution, and a **28-day consistency heatmap**.

![Focus Rhythm Analytics](screenshots/rhythm.png)

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start / Pause focus timer |
| `R` | Reset timer |
| `P` | Play / Pause current music track |
| `N` | Next focus track |
| `M` | Master Mute / Unmute (Music + Ambient) |
| `Z` | Toggle Zen Mode |
| `B` | Open Breathing Reset guide |
| `F` | Flip flashcard (in Recall view) |
| `1` / `2` / `3` | Rate card: Again / Good / Mastered (in Recall view) |
| `Esc` | Close Origin Menu, close modal, or exit Zen Mode |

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
├── main.js              # Electron main process, local HTTP server & frameless window
├── Preload.js           # Secure IPC bridge for window controls
├── index.html           # Application shell, studio views & origin-aware quick menu
├── style.css            # Editorial glassmorphism, unified mixer & tactile physics CSS
├── js/
│   ├── scenes.js        # 12 curated high-res portrait themes & accent palettes
│   ├── storage.js       # LocalStorage persistence, decks, 17 focus tracks & analytics
│   ├── audio.js         # Offline procedural Web Audio ambient synthesizer + master gain
│   ├── radio.js         # Headless native audio deck engine synced with master volume
│   ├── motion.js        # Tactile physics (squash, magnetic, glide, skeleton, menu, tilt)
│   └── app.js           # Central studio controller
├── assets/
│   ├── icon.ico / .png  # Rounded Hatsune Miku app icon
│   └── gallery/         # High-resolution portrait artwork collection
└── screenshots/         # App preview screenshots
```

---

## Credits & Artwork Disclaimer

- **Artwork & Icons:** I do **not** own any of the illustrations used in `assets/gallery/`, `assets/icon.*`, or the screenshots above. All images were collected from **Pinterest** and **X (Twitter)** for personal, non-commercial use only. All rights belong strictly to their respective original artists and copyright holders (including visible credits such as `Wwtemx`, `@4869ntmmmm`, and Takehiko Inoue / *Vagabond*).
- **Music & Characters:** Hatsune Miku and all embedded *STUDY WITH MIKU*, *haruka nakamura*, *thermosento*, *Soseono*, *Nujabes*, *Uyama Hiroto*, and *Ichiko Aoba* streams belong to **Crypton Future Media, Inc.** and their respective artists and copyright holders.
- **Credit or Removal:** If you are the artist or rights holder of any image in this repository and would like proper attribution added or your artwork removed, please open an issue on this repository and it will be updated or taken down promptly.
