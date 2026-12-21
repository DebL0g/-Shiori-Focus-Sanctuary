<div align="center">

# 栞 Shiori

**A calm, pixel-art focus sanctuary for desktop.**  
Timestamp-accurate focus timer · curated study music & offline ambience · spaced-repetition flashcards · Hyprland & Niri Zen tiling · 16 hand-wrapped artwork modes · in-app updates.

[![Latest Release](https://img.shields.io/github/v/release/DebL0g/-Shiori-Focus-Sanctuary?style=flat-square&color=68cfc5&label=Release)](https://github.com/DebL0g/-Shiori-Focus-Sanctuary/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-e8b4c4?style=flat-square)](#download)
[![License](https://img.shields.io/badge/Free-Non--Commercial%20Passion%20Project-e8cfa0?style=flat-square)](#credits--artwork-disclaimer)

[Download](#download) · [Features](#features) · [Zen Mode](#zen-mode--hyprland--niri) · [Your Files (`My Shiori`)](#your-files--the-my-shiori-library) · [Shortcuts](#keyboard-shortcuts)

<br>

![Shiori Sanctuary](screenshots/sanctuary.png)

</div>

---

> *A free, non-commercial passion project built to feel quiet, warm, and genuinely light on your CPU, GPU, and RAM while you study or work.*

## At a Glance

| Room / Feature | What it gives you |
| --- | --- |
| **一 Sanctuary** | Timestamp-based timer (`Deep Focus`, `Tea Break`, `Long Rest`, `Flow ∞`), custom durations, intentions, craft tags, auto-cycle, breathing pauses & reflection prompts |
| **二 Sound** | 17 curated YouTube study tracks, custom YouTube videos/playlists, **offline local music folder**, 6-channel procedural Web Audio ambience mixer, live 60+ fps visualizer & always-on-top mini player |
| **三 Recall** | 3D-flip SM-2 spaced-repetition flashcards with **1-click Sync Folder** and bulk import from `.txt`, `.csv`, `.tsv` (Anki/Quizlet), and `.json` |
| **四 Gallery** | **16 artwork modes** — each recolours the entire app and wraps every room in hand-made 60+ fps pixel art (auto-throttling when idle, unfocused, or on battery) |
| **五 Rhythm** | Daily goal ring, streak, 7-day bars, time by craft, 28-day heatmap, session journal & portable JSON backups |
| **Zen Mode (`Z`)** | Full window-manager workspace with **Hyprland (Dwindle tiling)** and **Niri (Scrollable tabs)** — switch live anytime with `Alt+M` |
| **Settings & Updates** | Searchable desktop preferences (`Ctrl+,`), organized **`My Shiori`** user library folder, and **in-app Quick Patch updates** with calm pixel-art + ASCII cutscenes |

---

## Features

### Focus Sanctuary
- **Timestamp-accurate timer** that stays exact even when minimized to the system tray.
- **Customizable durations** for Deep Focus, Tea Break, Long Rest, and Daily Goal (plus **Flow ∞** open stopwatch).
- **Intention & craft tags** (*Study, Create, Code, Read, Write, Recall*), **Auto-cycle**, gentle **breathing pauses** (Box `4-4-4-4` and Calm `4-7-8`), desktop notifications, chimes, and optional **reflection journal** notes after each block.

---

### Zen Mode — Hyprland & Niri

Press `Z` to turn the sanctuary into a distraction-free **window-manager workspace** with two layout engines (switch live anytime with `Alt+M`, the dock pill, or **Settings → Zen Mode**):

| Hyprland · Dwindle Tiling | Niri · Scrollable Tabs |
| :---: | :---: |
| ![Hyprland Zen Tiling](screenshots/zen.png) | ![Niri Scrollable Tabs](screenshots/zen-niri.png) |
| Splits Art, Timer, Sound, Gallery & Rhythm automatically. Drag gaps to resize, double-click to reset 50/50, `Alt+S` to flip splits, focus follows mouse. | Windows glide along a horizontal strip with the focused column centered and neighbors peeking at the edges. `Alt+←/→` or `Shift+Wheel` slides, `Alt+R` cycles column width (`50% → 66% → 85% → 100% Tab`). |

- Configurable gaps (`Compact` / `Cozy` / `Spacious`), animated accent border, bottom audio visualizer ribbon, and full layout persistence between sessions.

---

### Sound Parlor & Mini Player
- **17 curated study tracks** (summer piano, *haruka nakamura*, STUDY WITH MIKU, Nujabes, Uyama Hiroto, Ichiko Aoba), plus **any YouTube video or playlist** URL.
- **Offline local music:** drop `.mp3`, `.flac`, `.wav`, `.m4a`, `.ogg`, or `.opus` files into `My Shiori/Music` (auto-linked!) or pick any folder on your computer.
- **6-channel procedural ambience** (Rain, Breeze, Waves, Vinyl, Drone, Chimes) generated completely offline via Web Audio, with per-scene linked mixes and a live 60+ fps visualizer.
- **Always-on-top mini player** + **system tray** controls and optional close-to-tray behavior.

![Sound Parlor](screenshots/miku-sound.png)

<p align="center"><img src="screenshots/mini.png" alt="Mini player" width="400"></p>

---

### Recall — Spaced-Repetition Flashcards
- 3D-flip flashcards powered by **SM-2 spaced repetition** (`F` to flip, then `1` Again / `2` Good / `3` Easy).
- Create, rename, and manage decks; practice anytime even when caught up.
- **Fast bulk import & 1-click folder sync:** drop `.txt`, `.tsv`, `.csv`, or `.json` files into `My Shiori/Flashcards` and click **Sync Folder** (or click **Import Deck…** to pick any file). Duplicates are skipped and your sessions, music, and other decks are never touched.

![Recall](screenshots/recall.png)

<details>
<summary><strong>Quick deck authoring formats (.txt / .tsv / .csv / .json)</strong></summary>

1. **Plain text (`.txt` / `.tsv`) — fastest** *(works with Anki & Quizlet tab exports too)*:
   ```text
   # German A1 · Basics
   der Bahnhof :: train station
   die Verspätung :: delay
   Entschuldigung! :: Excuse me! / Sorry!

   # German A1 · Verbs
   fahren (fährt) :: to drive / ride / travel
   aufstehen :: to get up (separable)
   ```
2. **Spreadsheet (`.csv`)** — two columns (`Front,Back`) exported from Excel, Google Sheets, or Notion:
   ```csv
   Front,Back
   "der Apfel (die Äpfel)","apple"
   "das Frühstück","breakfast"
   ```
3. **JSON (`.json`)** — exported via **Recall → Export Decks**, or a simple AI-generated file:
   ```json
   {
     "name": "My Study Deck",
     "cards": [
       { "front": "Active Recall", "back": "Testing yourself from memory instead of rereading." }
     ]
   }
   ```

> **Recall vs. Rhythm Import/Export:**
> - **Recall (`Sync Folder` / `Import Deck…` / `Export Decks`):** Flashcard decks **only** — merges cleanly without touching your other data.
> - **Rhythm (`Import Backup` / `Export Backup`):** Full portable JSON snapshot of everything (sessions, journal, streak, decks, music & settings) for moving Shiori to a new PC.

</details>

---

### Gallery & 60+ fps Pixel Art
- **16 artwork modes** that recolour the entire interface, swap typography & ambience, and wrap panels in bespoke hand-made pixel art: vines, bamboo, shrine lanterns, hydrangea garlands, Miku's twin-tails, goldfish, leviathan whale, cobalt fish school, yuki-onna hair, ghost-dragon tail, and kasa-obake.
- **Every room has its own piece:** headphones, coiled cord & cassette in **Sound**; standing books & silk *shiori* bookmarks in **Recall**; morning glories & a moon-phase week in **Rhythm**.
- **Built to stay genuinely light:** runs smoothly at ~60–72 fps while active using batched Canvas paths, 1:1 crisp wrap canvases, automatic VRAM release for inactive rooms, and smart throttling (~30 fps when idle/on battery, ~15 fps when unfocused, 0 fps when minimized). Includes a **Frosted glass blur** toggle in Settings for older laptops.

![Gallery](screenshots/gallery.png)

<details>
<summary><strong>Preview 8 of the 16 artwork modes</strong></summary>

| | |
| :---: | :---: |
| ![Sakura Gaze](screenshots/modes/sakura-gaze.png) | ![Bamboo Wanderer](screenshots/modes/bamboo-wanderer.png) |
| **Sakura Gaze**: blossom vines | **Bamboo Wanderer**: bamboo & leaves |
| ![Vermilion Koi](screenshots/modes/goldfish-dream.png) | ![Crimson Ribbon](screenshots/modes/crimson-ribbon.png) |
| **Vermilion Koi**: goldfish & ring bubbles | **Crimson Ribbon**: shrine lanterns |
| ![Winter Silk](screenshots/modes/frost-kimono.png) | ![Phantom Dragon](screenshots/modes/phantom-dragon.png) |
| **Winter Silk**: yuki-onna hair & ice crystals | **Phantom Dragon**: ghost-dragon tail & darts |
| ![Spider Lily](screenshots/modes/spider-lily.png) | ![Kasa Spirit](screenshots/modes/kasa-spirit.png) |
| **Spider Lily**: crimson lilies | **Kasa Spirit**: kasa-obake & oak leaves |

</details>

---

### Focus Rhythm & Session Journal
- Daily goal ring, total deep time, streak, 7-day bar chart, craft breakdown, 28-day consistency heatmap, and a **Session Journal** storing your reflection moods and notes.

![Focus Rhythm](screenshots/rhythm.png)

---

### Settings, `My Shiori` Library & In-App Updates

Open **Settings** anytime via the gear icon in the top-right bar or `Ctrl+,` — featuring live search across all preferences, custom duration steppers, visual performance presets, Hyprland/Niri Zen layout pickers, close-to-tray, and launch-at-login.

| Redesigned Settings (`Ctrl+,`) | Organized `My Shiori` Library |
| :---: | :---: |
| ![Settings Window](screenshots/settings.png) | ![My Shiori Library](screenshots/settings-library.png) |

#### Your Files — The `My Shiori` Library
Shiori automatically creates a clean **`My Shiori`** folder right inside your install folder (e.g. `D:\Shiori\My Shiori`, falling back to `Documents\Shiori` if installed in read-only `Program Files` or Linux AppImage) so you never need to dig into `AppData`:

```text
My Shiori/
├── Music/          ← Drop .mp3 / .flac / .wav / .m4a / .ogg here (auto-linked!)
├── Flashcards/     ← Drop .txt / .csv / .tsv / .json decks here (1-click Sync Folder!)
├── Backups/        ← Default location for Export Backup & Import Backup
└── HOW-TO-USE.txt
```

You can open or relocate `My Shiori` anytime in **Settings → Library & Files**. Your internal database stays safely stored in `%APPDATA%\shiori-focus-sanctuary` (Windows) or `~/.config/shiori-focus-sanctuary` (Linux), so updates never wipe your history.

#### In-App Quick Patches & Calm Updating Cutscenes
No more manually downloading a 100 MB installer for every update. Shiori checks GitHub Releases automatically, alerts you when a new version drops, and applies lightweight SHA-256-verified **Quick Patches** right inside the app — accompanied by a calm pixel-art & soft colored ASCII updating cutscene (previewable anytime in **Settings → Updates & Keys → Preview Cutscene**):

| Calm Pixel + Soft ASCII Veil | Sunlit Reveal into Full-HD |
| :---: | :---: |
| ![Updating Cutscene](screenshots/update-cutscene.png) | ![Sunlit Reveal Morph](screenshots/update-morph.png) |

---

## Keyboard Shortcuts

| Context | Key | Action |
| --- | --- | --- |
| **General** | `Space` / `R` | Start-pause / reset the focus timer |
| | `P` / `N` | Play-pause music / next track |
| | `A` / `M` | Toggle ambience / mute everything |
| | `←` / `→` | Previous / next artwork mode |
| | `G` / `B` | Cycle background art style / breathing pause |
| | `Z` / `Ctrl+,` | Enter Zen mode / open Settings |
| | `Esc` / Right-click | Close active dialog or leave Zen / quick menu |
| **Recall** | `F`, then `1` `2` `3` | Flip flashcard, then rate Again / Good / Easy |
| **Zen Mode** | `Alt+1…5` | Toggle Artwork, Timer, Sound, Gallery, Rhythm |
| | `Alt+M` | Switch live between **Hyprland** and **Niri** |
| | `Alt+←↑→↓` / `Alt+HJKL` | Focus tile (Hyprland) or glide columns (Niri) |
| | `Alt+Shift+←→` | Swap tile (Hyprland) or reorder column (Niri) |
| | `Alt+R` / `Alt+S` | Cycle Niri column width (or reset Hyprland) / flip split |
| | `Alt+F` / `Alt+Q` | Fullscreen focused window / close window |

---

## Download

Grab the latest release from **[GitHub Releases](https://github.com/DebL0g/-Shiori-Focus-Sanctuary/releases/latest)** — no Node.js or setup required.

| Platform | File | How to run |
| --- | --- | --- |
| **Windows 10 / 11** | `Shiori-Setup-x.y.z.exe` | Run the installer. Because Shiori isn't code-signed, SmartScreen may warn you: click **More info → Run anyway**. |
| **Linux** (recommended) | `Shiori-x.y.z-x86_64.AppImage` | `chmod +x Shiori-*.AppImage && ./Shiori-*.AppImage`, or Properties → *Allow executing as program*. |
| **Linux** (portable) | `Shiori-x.y.z-x64.tar.gz` | Extract anywhere and run `./shiori`. |

> **Offline note:** All artwork, pixel art, fonts, and procedural ambience work 100% offline. The 17 curated YouTube tracks stream over the internet; drop your own audio files into `My Shiori/Music` for fully offline listening.

---

## Getting Started (Development)

Requires [Node.js](https://nodejs.org/) 18 or later.

```bash
git clone https://github.com/DebL0g/-Shiori-Focus-Sanctuary.git
cd -Shiori-Focus-Sanctuary
npm install
npm start             # run in development
npm run dist          # build Windows installer into dist/
npm run dist:linux    # build Linux AppImage + tar.gz (on Linux or WSL)
```

### Making a Release
Releases are built automatically by GitHub Actions (`.github/workflows/release.yml`), including the Windows installer, Linux AppImage / `.tar.gz`, and the lightweight `shiori-patch.tar.gz` + `shiori-patch.json` hot-patch bundle:

```bash
git tag v2.5.1
git push origin v2.5.1
```

---

## Project Structure

```text
├── main.js              # Main process: whitelist local server, hot-patch updater, My Shiori library, tray, mini player, IPC
├── Preload.js           # Sandboxed preload bridge (window, mini player, YouTube lookup, library, decks, updater)
├── index.html           # App shell, rooms, Settings modal & update cutscene overlay
├── mini.html / mini.css # Always-on-top mini player
├── style.css            # Shoji glass theme, Zen Hyprland/Niri layouts, Settings & cutscene styling
├── assets/              # 16 gallery artworks, 7 cutscene artworks & icons
├── fonts/               # Locally bundled web fonts (SIL OFL)
└── js/
    ├── core.js          # Event bus, shared state, toast, confirm / prompt dialogs
    ├── scenes.js        # 16 artwork modes: palettes, fonts, ambience
    ├── storage.js       # localStorage persistence, SM-2 scheduling, multi-format deck import & backups
    ├── audio.js         # Procedural Web Audio ambience + master gain
    ├── radio.js         # Music engine: YouTube video / playlist & local files
    ├── creative.js      # 60+ fps batched pixel-art engine: flowing backgrounds & room-wrapping pieces
    ├── motion.js        # Micro-interactions (squash, magnetic, glide, tilt, origin menu)
    ├── timer.js         # Timestamp-based focus timer, custom durations & reflection journal
    ├── sound.js         # Sound parlor UI, 60+ fps visualizer & mini-player bridge
    ├── zen.js           # Dual window manager: Hyprland dwindle tiling + Niri scrollable tabs
    ├── recall.js        # Flashcards + 1-click Flashcards folder sync
    ├── rhythm.js        # Analytics, 28-day heatmap, journal & full backups
    ├── breathe.js       # Breathing guide
    ├── cutscene.js      # Calm pixel-art + soft colored ASCII updating cutscene engine
    ├── settings.js      # Searchable Settings window, My Shiori library UI & update alerts
    ├── mini.js          # Mini player window
    └── app.js           # App shell: views, scenes, keyboard shortcuts & quick menu
```

---

## Credits & Artwork Disclaimer

- **Non-commercial:** Shiori is a free passion project with no commercial intent. Nothing in it is sold or monetised, and no money is made from any of the artwork, music, or characters included.
- **Artwork & icons:** I do **not** own any of the illustrations in `assets/gallery/`, `assets/cutscene/`, `assets/icon.*`, or the screenshots above. All images were collected from **Pinterest** and **X (Twitter)** for personal, non-commercial use only. All rights belong to their original artists and copyright holders (including visible credits such as `Wwtemx`, `@4869ntmmmm`, `@pahoejoe`, `@8lensrc`, and Takehiko Inoue / *Vagabond*).
- **Music & characters:** Hatsune Miku and all embedded *STUDY WITH MIKU*, *haruka nakamura*, *thermosento*, *Soseono*, *Nujabes*, *Uyama Hiroto*, and *Ichiko Aoba* streams belong to **Crypton Future Media, Inc.** and their respective artists and copyright holders. Music is streamed through YouTube's official embedded player.
- **Fonts:** Cormorant Garamond, Fraunces, Kiwi Maru, Shippori Mincho, and Silkscreen are used under the SIL Open Font License.
- **Credit or removal:** If you are the artist or rights holder of any image in this repository and would like attribution added or your artwork removed, please open an issue and it will be updated or taken down promptly.
