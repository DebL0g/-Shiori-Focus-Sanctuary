<div align="center">

# 栞 Shiori

A calm desktop focus sanctuary — timer, study music & ambience, flashcards, a growing bonsai garden, and Zen tiling.

[![Latest Release](https://img.shields.io/github/v/release/DebL0g/-Shiori-Focus-Sanctuary?style=flat-square&color=68cfc5&label=Release)](https://github.com/DebL0g/-Shiori-Focus-Sanctuary/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-e8b4c4?style=flat-square)](#download)
[![License](https://img.shields.io/badge/Free-Non--Commercial%20Project-e8cfa0?style=flat-square)](#credits--disclaimer)

[Download](#download) · [Features](#whats-inside) · [Zen Mode](#zen-mode) · [Your Files](#your-files) · [Shortcuts](#keyboard-shortcuts)

<br>

![Shiori Sanctuary](screenshots/sanctuary.png)

</div>

---

## What's Inside

| Room | Highlights |
| --- | --- |
| **一 Sanctuary** | Deep Focus, Tea Break, Long Rest & Flow ∞ timer, intentions, craft tags, breathing pauses, and quick 16-world switcher (`01/16`) |
| **二 Sound** | Curated study music packs, YouTube search, downloadable offline packs & local music, an 8-layer ambience studio, and an always-on-top mini player |
| **三 Recall** | 3D-flip spaced-repetition flashcards with one-click folder sync for `.txt`, `.csv`, `.tsv`, and `.json` decks |
| **四 Garden** | A living pixel & ASCII bonsai courtyard that grows as you study — 4 species, 5 stages, koi pond, lantern, and wind chime |
| **五 Rhythm** | Daily goal ring, streak, 7-day chart, craft balance, 28-day heatmap, session journal, and portable backups |
| **Zen Mode (`Z`)** | Distraction-free tiling workspace with **Hyprland** (dwindle) and **Niri** (scrollable tabs) layouts |

---

## Sound Parlor & Ambience

- **Music Packs & Search:** Browse 9 curated study packs (*Look Back*, *Your Name*, *A Silent Voice*, *Minecraft*, *Anime OST*, *Summer*, *Late Night*, *Lo-Fi & Piano*, *Miku*), heart favorites, or search and save any song from YouTube.
- **Offline Listening:** Download 7 built-in offline study packs in one click, or drop your own `.mp3`, `.flac`, `.wav`, `.m4a`, or `.ogg` files into `My Shiori/Music/`.
- **Ambience Studio:** Mix 8 cozy room sounds (*Rain on Eaves*, *Fireplace*, *Bamboo Breeze*, *Shrine Coast*, *Glass Fūrin*, *Summer Night*, *Quiet Tea Room*, *Warm Vinyl*) or layer real rain, fire, forest, and café recordings.
- **Mini Player & Tray:** Keep the compact player floating above other windows, or control your timer and music from the system tray.

| Curated Music Packs | Ambience Studio |
| :---: | :---: |
| ![Sound Parlor Music Packs](screenshots/miku-sound.png) | ![Sound Parlor Ambience Studio](screenshots/sound-ambience.png) |

<p align="center"><img src="screenshots/mini.png" alt="Mini player" width="400"></p>

---

## Bonsai Garden & 16 Worlds

- **Grows with your focus:** Your bonsai matures across 5 stages (*Seedling → Ancient Sanctuary*) as you log focus hours, and never withers.
- **4 Species:** Start with *Sakura*, and unlock *Kuromatsu Pine* (2h), *Momiji Maple* (5h), and *Fuji Wisteria* (10h) — or use **Preview Growth** anytime to peek ahead.
- **16 Worlds:** Click `01/16` on Sanctuary (or `16 Worlds` in Garden) to switch themes. Every world updates the palette, fonts, pixel-art wraps, and linked ambience.

| Sakura · Ancient Sanctuary | Fuji Wisteria |
| :---: | :---: |
| ![Sakura Bonsai Garden](screenshots/garden.png) | ![Fuji Wisteria Bonsai Garden](screenshots/garden-wisteria.png) |

![16-Worlds Picker](screenshots/gallery.png)

---

## Recall Flashcards

Flip cards with `F` and rate `1` Again, `2` Good, or `3` Easy. Drop `.txt`, `.tsv`, `.csv`, or `.json` files into `My Shiori/Flashcards/` and click **Sync** to import new cards without duplicating old ones.

![Recall Decks](screenshots/recall.png)

<details>
<summary><strong>Supported deck formats (.txt, .tsv, .csv, .json)</strong></summary>

1. **Plain text (`.txt` / `.tsv`):** `Front :: Back` lines (works with Anki/Quizlet tab exports too):
   ```text
   # German A1 · Basics
   der Bahnhof :: train station
   die Verspätung :: delay
   ```
2. **Spreadsheet (`.csv`):**
   ```csv
   Front,Back
   "der Apfel","apple"
   "das Frühstück","breakfast"
   ```
3. **JSON (`.json`):**
   ```json
   {
     "name": "My Study Deck",
     "cards": [
       { "front": "Active Recall", "back": "Testing yourself from memory instead of rereading." }
     ]
   }
   ```

</details>

---

## Focus Rhythm

Track your daily goal, streak, past 7 days, time by craft, 28-day consistency, and session journal notes in one place.

![Focus Rhythm](screenshots/rhythm.png)

---

## Zen Mode

Press `Z` for a distraction-free tiled workspace. Switch between **Hyprland** and **Niri** anytime with `Alt+M`.

| Hyprland · Dwindle Tiling | Niri · Scrollable Tabs |
| :---: | :---: |
| ![Hyprland Zen Tiling](screenshots/zen.png) | ![Niri Scrollable Tabs](screenshots/zen-niri.png) |
| Splits windows automatically. Drag gaps to resize, double-click to reset, `Alt+S` to flip splits. | Centers the active column with neighbors peeking at the sides. `Alt+←/→` slides, `Alt+R` cycles width. |

---

## Your Files

Shiori keeps your music, ambience, flashcards, and backups inside a single **`My Shiori`** folder (open or move it anytime in **Settings → Library & Files**):

```text
My Shiori/
├── Music/          Offline packs & your own audio files
├── Ambience/       Downloaded rain, fire, forest & café recordings
├── Flashcards/     Deck files for one-click Sync
└── Backups/        Exported backups
```

| Settings (`Ctrl+,`) | Library & Files |
| :---: | :---: |
| ![Settings Window](screenshots/settings.png) | ![My Shiori Library](screenshots/settings-library.png) |

---

## Keyboard Shortcuts

| Context | Key | Action |
| --- | --- | --- |
| **General** | `Space` / `R` | Start or pause / reset timer |
| | `P` / `N` | Play or pause music / next track |
| | `A` / `M` | Toggle ambience / mute all |
| | `←` / `→` | Previous / next world |
| | `G` / `B` | Background art style / breathing pause |
| | `Z` / `Ctrl+,` | Zen mode / Settings |
| | `Esc` / Right-click | Close modal or exit Zen / quick menu |
| **Recall** | `F`, then `1` `2` `3` | Flip card, then rate Again / Good / Easy |
| **Zen Mode** | `Alt+1…5` | Toggle Art, Timer, Sound, Gallery, Rhythm |
| | `Alt+M` | Switch Hyprland ↔ Niri |
| | `Alt+←↑→↓` / `Alt+HJKL` | Focus tile or slide columns |
| | `Alt+Shift+←→` | Swap tile or reorder column |
| | `Alt+R` / `Alt+S` | Cycle column width / flip split |
| | `Alt+F` / `Alt+Q` | Fullscreen / close window |

---

## Download

Grab the latest release from **[GitHub Releases](https://github.com/DebL0g/-Shiori-Focus-Sanctuary/releases/latest)**.

| Platform | File | How to run |
| --- | --- | --- |
| **Windows 10 / 11** | `Shiori-Setup-x.y.z.exe` | Run the installer. If SmartScreen warns you, click **More info → Run anyway**. |
| **Linux (AppImage)** | `Shiori-x.y.z-x86_64.AppImage` | `chmod +x Shiori-*.AppImage && ./Shiori-*.AppImage` |
| **Linux (portable)** | `Shiori-x.y.z-x64.tar.gz` | Extract and run `./shiori` |

---

## Running from Source

Requires [Node.js](https://nodejs.org/) 22+.

```bash
git clone https://github.com/DebL0g/-Shiori-Focus-Sanctuary.git
cd -Shiori-Focus-Sanctuary
npm install
npm start
```

---

## Project Structure

```text
├── main.js              Electron main process, local server, updater, tray & mini player
├── Preload.js           Preload bridge
├── index.html           Main app shell, views & modals
├── mini.html / mini.css Always-on-top mini player
├── style.css            Theme styles, Zen layouts, Sound Parlor & Garden HUD
├── assets/              16 world artworks, cutscene artworks & icons
├── fonts/               Locally bundled fonts
└── js/
    ├── core.js          Event bus, shared state, toast & dialogs
    ├── scenes.js        16 world themes, palettes, fonts & ambience presets
    ├── storage.js       Persistence, curated packs, flashcards & backups
    ├── audio.js         Ambience studio & real field-recording mixer
    ├── radio.js         YouTube & local audio player
    ├── creative.js      Pixel-art backgrounds & panel wraps
    ├── motion.js        Micro-interactions (squash, magnetic, glide, quick menu)
    ├── timer.js         Focus timer & reflection journal
    ├── sound.js         Sound Parlor UI, visualizer & mini-player bridge
    ├── zen.js           Hyprland dwindle tiling & Niri scrollable tabs
    ├── recall.js        Flashcards & folder sync
    ├── garden.js        Living pixel + ASCII bonsai courtyard
    ├── rhythm.js        Stats, 28-day heatmap, journal & backups
    ├── breathe.js       Breathing pause guide
    ├── cutscene.js      Updating cutscene
    ├── boot.js          Startup splash
    ├── settings.js      Settings window & update alerts
    ├── mini.js          Mini player script
    └── app.js           Navigation, 16-Worlds picker & keyboard shortcuts
```

---

## Credits & Disclaimer

- **Strictly Non-Commercial:** Shiori is a free, personal passion project with zero commercial intent. Nothing in this app or repository is sold, monetized, ad-supported, or used for profit.
- **No Ownership Claimed Over Artwork:** I do **not** own, create, or claim copyright over any of the illustrations in `assets/gallery/`, `assets/cutscene/`, `assets/icon.*`, or the screenshots shown above. All artwork belongs solely to its respective original artists and rights holders (including visible credits such as `Wwtemx`, `@4869ntmmmm`, `@pahoejoe`, `@8lensrc`, and Takehiko Inoue) and was collected from Pinterest and X (Twitter) strictly for personal, non-commercial use.
- **Music & Characters:** Hatsune Miku (Crypton Future Media, Inc.) and all curated music, soundtracks, and artists (*Look Back*, *Your Name*, *A Silent Voice*, *Minecraft*, *STUDY WITH MIKU*, *haruka nakamura*, *RADWIMPS*, *Kensuke Ushio*, *C418*, *Nujabes*, *Ichiko Aoba*, and all other featured creators) belong entirely to their respective artists, labels, and copyright holders.
  - Shiori does **not** host, copy, or redistribute YouTube audio — all YouTube tracks stream directly through YouTube's official embedded player.
  - Optional downloadable offline music packs and real ambience recordings use free Public Domain and Creative Commons audio hosted on the Internet Archive, credited to their respective creators.
- **Fonts:** *Cormorant Garamond*, *Fraunces*, *Kiwi Maru*, *Shippori Mincho*, and *Silkscreen* are used under the SIL Open Font License (OFL).
- **Credit Updates & Immediate Removal:** If you are the artist, musician, or copyright holder of any image or asset in this repository and would like attribution added/corrected or your work removed, please open a GitHub issue and it will be updated or removed immediately — no questions asked.
