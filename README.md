<div align="center">

# 栞 Shiori

Desktop focus sanctuary with a timestamp-accurate timer, offline music and ambience studio, spaced-repetition flashcards, a growing bonsai garden, and Hyprland or Niri Zen tiling.

[![Latest Release](https://img.shields.io/github/v/release/DebL0g/-Shiori-Focus-Sanctuary?style=flat-square&color=68cfc5&label=Release)](https://github.com/DebL0g/-Shiori-Focus-Sanctuary/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-e8b4c4?style=flat-square)](#download)
[![License](https://img.shields.io/badge/Free-Non--Commercial%20Project-e8cfa0?style=flat-square)](#credits-and-artwork-disclaimer)

[Download](#download) · [Rooms and features](#rooms-and-features) · [Sound studio](#sound-parlor-and-ambience-studio) · [Bonsai garden](#bonsai-garden-and-16-worlds) · [Zen mode](#zen-mode) · [Your files](#your-files) · [Shortcuts](#keyboard-shortcuts)

<br>

![Shiori Sanctuary](screenshots/sanctuary.png)

</div>

---

Shiori is a free, non-commercial desktop study app built in vanilla JavaScript and Electron. It runs around 203 MB of RAM at idle, pauses background animation behind modals and the Garden view, and skips CPU software blurs so laptop fans stay quiet while you study.

## Rooms and features

| Room | What it does |
| --- | --- |
| **一 Sanctuary** | Timestamp-accurate timer (`Deep Focus`, `Tea Break`, `Long Rest`, `Flow ∞`), custom durations, intentions, craft tags, auto-cycle, breathing pauses, reflection prompts, and the 16-Worlds switcher (`01/16`). |
| **二 Sound** | Four-tab Sound Parlor: **Music Packs** (47 live-verified tracks across 9 curated packs plus favorites), **Search** (in-app YouTube search with no API key), **Offline Packs** (7 one-click CC/PD downloadable study packs plus local folders), and **Ambience** (8-channel procedural Web Audio studio plus 4 downloadable CC0 field recordings). |
| **三 Recall** | 3D-flip SM-2 spaced-repetition flashcards with one-click folder sync and bulk import from `.txt`, `.csv`, `.tsv` (Anki/Quizlet), and `.json`. |
| **四 Garden** | Living pixel-art and colored ASCII bonsai courtyard. Four species (*Sakura*, *Kuromatsu Pine*, *Momiji Maple*, *Fuji Wisteria*) grow across 5 stages from your real focus hours, with koi pond, stone lantern, hanging *fūrin*, and non-destructive growth preview. |
| **五 Rhythm** | Daily goal ring, streak, 7-day bars, craft breakdown, 28-day consistency heatmap, session journal, and portable JSON backups. |
| **Zen mode (`Z`)** | Distraction-free window-manager workspace supporting **Hyprland** (dwindle tiling) and **Niri** (scrollable tabs). Switch live with `Alt+M`. |
| **Settings and updates** | Searchable preferences (`Ctrl+,`), portable `My Shiori` library folder, Shoji book-spread startup splash, and SHA-256 verified in-app Quick Patches. |

## Startup splash and focus sanctuary

- **Shoji book-spread splash:** Preloads fonts, artwork, and local music behind three hanging bookmark panels tinted to your last active world (click or press `Esc` to skip, or toggle in Settings).
- **Timestamp-based timer:** Calculates remaining time from wall-clock timestamps, so the clock stays accurate when minimized to the system tray.
- **Session rituals:** Tag each block with an intention and craft (*Study, Create, Code, Read, Write, Recall*), take Box `4-4-4-4` or Calm `4-7-8` breathing pauses, and save optional mood and journal notes after each session.

![Startup Shoji Book-Spread Splash](screenshots/boot-splash.png)

## Sound parlor and ambience studio

- **Curated packs and search:** Browse 9 curated packs (47 verified playable tracks including *Look Back*, *Your Name*, *A Silent Voice*, *Minecraft*, *Anime OST*, *Summer*, *Late Night*, *Lo-Fi & Piano*, and *Miku*) or search YouTube directly inside the app with zero API keys.
- **Offline study packs:** Download 7 free Creative Commons and Public Domain study packs in one click, or drop `.mp3`, `.flac`, `.wav`, `.m4a`, `.ogg`, or `.opus` files into `My Shiori/Music/`. Subfolders appear as packs automatically.
- **8-channel Ambience Studio:** Mix 8 offline stereo Web Audio channels (*Rain on Eaves*, *Fireplace*, *Bamboo Breeze*, *Shrine Coast*, *Glass Fūrin*, *Summer Night*, *Quiet Tea Room*, *Warm Vinyl*) through shared cedar-room reverb, or layer 4 downloadable CC0 real field recordings stored in `My Shiori/Ambience/`.
- **Mini player and tray:** Pin the compact always-on-top mini player or control timer and music from the system tray.

| Music Packs (47 tracks · 9 packs) | 8-Channel Ambience Studio + Field Packs |
| :---: | :---: |
| ![Sound Parlor Music Packs](screenshots/miku-sound.png) | ![Sound Parlor Ambience Studio](screenshots/sound-ambience.png) |

<p align="center"><img src="screenshots/mini.png" alt="Mini player" width="400"></p>

## Bonsai garden and 16 worlds

- **Living bonsai courtyard:** Your real focus time grows a bonsai across 5 stages (*Seedling*, *Sprout*, *Sapling*, *Blossoming*, *Ancient Sanctuary*). Trees never wither.
- **Four unlockable species:** *Sakura* (0m), *Kuromatsu Pine* (2h), *Momiji Maple* (5h), and *Fuji Wisteria* (10h). Use **Preview Growth** to inspect future stages without changing your recorded stats, or click **Water & Tend** for droplets, fireflies, pond ripples, and a glass chime.
- **16-Worlds Picker:** Click the `01/16` badge on Sanctuary (or `16 Worlds` in Garden) to switch between 16 curated artwork themes, each with its own palette, typography, ambience mix, and pixel-art panel wraps.

| Sakura · Ancient Sanctuary | Fuji Wisteria · Cascading Racemes |
| :---: | :---: |
| ![Sakura Bonsai Garden](screenshots/garden.png) | ![Fuji Wisteria Bonsai Garden](screenshots/garden-wisteria.png) |

![16-Worlds Picker Modal](screenshots/gallery.png)

## Recall flashcards

- 3D-flip flashcards scheduled with **SM-2 spaced repetition** (`F` to flip, then `1` Again, `2` Good, or `3` Easy).
- Drop `.txt`, `.tsv`, `.csv`, or `.json` files into `My Shiori/Flashcards/` and click **Sync** to import new cards without duplicating existing ones or touching your study history.

![Recall Decks](screenshots/recall.png)

<details>
<summary><strong>Supported flashcard formats (.txt, .tsv, .csv, .json)</strong></summary>

1. **Plain text (`.txt` or `.tsv`):** Works with `Front :: Back` lines and Anki/Quizlet tab-separated exports.
   ```text
   # German A1 · Basics
   der Bahnhof :: train station
   die Verspätung :: delay
   Entschuldigung! :: Excuse me! / Sorry!
   ```
2. **Spreadsheet (`.csv`):** Two columns (`Front,Back`) exported from Excel, Google Sheets, or Notion.
   ```csv
   Front,Back
   "der Apfel (die Äpfel)","apple"
   "das Frühstück","breakfast"
   ```
3. **JSON (`.json`):** Exported from Recall or generated programmatically.
   ```json
   {
     "name": "My Study Deck",
     "cards": [
       { "front": "Active Recall", "back": "Testing yourself from memory instead of rereading." }
     ]
   }
   ```

</details>

## Focus rhythm and session journal

Track your daily goal ring, total focus time, streak, 7-day bars, craft distribution, 28-day heatmap, and session journal reflections. Export or import full portable JSON backups from the Rhythm toolbar.

![Focus Rhythm](screenshots/rhythm.png)

## Zen mode

Press `Z` to open the tiled workspace. Switch between **Hyprland** and **Niri** anytime with `Alt+M`, the dock button, or Settings > Zen Mode.

| Hyprland dwindle tiling | Niri scrollable tabs |
| :---: | :---: |
| ![Hyprland Zen Tiling](screenshots/zen.png) | ![Niri Scrollable Tabs](screenshots/zen-niri.png) |
| Splits Art, Timer, Sound, Gallery, and Rhythm automatically. Drag gaps to resize, double-click to reset 50/50, and press `Alt+S` to flip splits. | Arranges windows in a horizontal strip with the active column centered. Use `Alt+Left/Right` or `Shift+Wheel` to slide and `Alt+R` to cycle column width (`50%`, `66%`, `85%`, `100%`). |

## Your files

Shiori creates a portable `My Shiori` folder beside the executable (falling back to `Documents/My Shiori` when installed in a read-only system directory):

```text
My Shiori/
├── Music/          Offline study packs and your own audio files
├── Ambience/       Optional downloaded CC0 field recordings
├── Flashcards/     .txt, .csv, .tsv, and .json flashcard decks for one-click Sync
├── Data/           Auto-synced shiori-profile.json copy of stats, decks, and settings
├── Backups/        Default save folder for manual JSON backups
└── HOW-TO-USE.txt
```

Open or relocate `My Shiori` anytime in Settings > Library & Files.

| Settings (`Ctrl+,`) | Portable `My Shiori` Library |
| :---: | :---: |
| ![Settings Window](screenshots/settings.png) | ![My Shiori Library](screenshots/settings-library.png) |

## Keyboard shortcuts

| Context | Key | Action |
| --- | --- | --- |
| **General** | `Space` / `R` | Start or pause timer / reset timer |
| | `P` / `N` | Play or pause music / next track |
| | `A` / `M` | Toggle ambience / mute all sound |
| | `Left` / `Right` | Previous or next artwork world |
| | `G` / `B` | Cycle background art style / breathing pause |
| | `Z` / `Ctrl+,` | Toggle Zen mode / open Settings |
| | `Esc` / Right-click | Close dialog or exit Zen / open quick menu |
| **Recall** | `F`, then `1` `2` `3` | Flip flashcard, then rate Again / Good / Easy |
| **Zen mode** | `Alt+1` through `Alt+5` | Toggle Artwork, Timer, Sound, Gallery, or Rhythm |
| | `Alt+M` | Switch between Hyprland and Niri |
| | `Alt+Arrows` or `Alt+HJKL` | Focus tile (Hyprland) or slide columns (Niri) |
| | `Alt+Shift+Left/Right` | Swap tile (Hyprland) or reorder column (Niri) |
| | `Alt+R` / `Alt+S` | Cycle Niri column width (or reset Hyprland) / flip split |
| | `Alt+F` / `Alt+Q` | Fullscreen focused window / close window |

## Download

Download the latest build from [GitHub Releases](https://github.com/DebL0g/-Shiori-Focus-Sanctuary/releases/latest).

| Platform | File | How to run |
| --- | --- | --- |
| **Windows 10 / 11** | `Shiori-Setup-x.y.z.exe` | Run the installer. Because the app is not code-signed, SmartScreen may warn you: click **More info**, then **Run anyway**. |
| **Linux (AppImage)** | `Shiori-x.y.z-x86_64.AppImage` | Run `chmod +x Shiori-*.AppImage && ./Shiori-*.AppImage`. |
| **Linux (portable)** | `Shiori-x.y.z-x64.tar.gz` | Extract the archive and run `./shiori`. |

## Development

Requires [Node.js](https://nodejs.org/) 22 or later.

```bash
git clone https://github.com/DebL0g/-Shiori-Focus-Sanctuary.git
cd -Shiori-Focus-Sanctuary
npm install
npm run lint          # run Oxlint (@cloudflare/oxlint-config)
npm start             # run in development
npm run dist          # build Windows installer into dist/
npm run dist:linux    # build Linux AppImage and tar.gz
```

## Project structure

```text
├── main.js              Main process: local HTTP server, updater, My Shiori library, tray, mini player, IPC
├── Preload.js           Sandboxed preload bridge
├── index.html           Main shell, views, Settings modal, 16-Worlds picker, boot splash, update cutscene
├── mini.html / mini.css Always-on-top mini player
├── style.css            Theme styles, Zen layouts, Sound Parlor, Garden HUD, modals
├── oxlint.config.mjs    Oxlint configuration (@cloudflare/oxlint-config)
├── assets/              16 world artworks, cutscene artworks, icons
├── fonts/               Locally bundled fonts (SIL OFL)
└── js/
    ├── core.js          Event bus, shared state, toast, confirm and prompt dialogs
    ├── scenes.js        16 world themes, palettes, fonts, and per-mode ambience mixes
    ├── storage.js       localStorage persistence, SM-2 scheduling, curated packs, deck import, profile sync
    ├── audio.js         8-channel procedural Web Audio studio + looping field-recording mixer
    ├── radio.js         YouTube IFrame and local audio player
    ├── creative.js      Pixel-art backgrounds and panel wraps
    ├── motion.js        Micro-interactions (squash, magnetic, glide, tilt, origin menu)
    ├── timer.js         Timestamp-based focus timer and reflection journal
    ├── sound.js         4-tab Sound Parlor UI, visualizer, offline packs, and mini-player bridge
    ├── zen.js           Hyprland dwindle tiling and Niri scrollable tabs
    ├── recall.js        Flashcards and folder sync
    ├── garden.js        High-render pixel + colored ASCII bonsai courtyard
    ├── rhythm.js        Analytics, 28-day heatmap, journal, and backups
    ├── breathe.js       Breathing cadence modal
    ├── cutscene.js      Colored ASCII updating cutscene
    ├── boot.js          Shoji book-spread startup splash
    ├── settings.js      Searchable Settings window and update alerts
    ├── mini.js          Mini player script
    └── app.js           Navigation, 16-Worlds modal, shortcuts, and quick menu
```

## Credits and artwork disclaimer

- **Non-commercial:** Shiori is a free, non-commercial project. Nothing in it is sold or monetized.
- **Artwork and icons:** None of the illustrations in `assets/gallery/`, `assets/cutscene/`, `assets/icon.*`, or the screenshots are owned by the author. Images were collected from Pinterest and X (Twitter) for personal, non-commercial use. Rights belong to their original artists (including visible credits such as `Wwtemx`, `@4869ntmmmm`, `@pahoejoe`, `@8lensrc`, and Takehiko Inoue).
- **Music and characters:** Hatsune Miku and embedded YouTube tracks belong to Crypton Future Media, Inc. and their respective artists and rights holders. Music streams through YouTube's official embedded player; downloadable offline packs and field recordings use Creative Commons or Public Domain audio from Internet Archive.
- **Fonts:** Cormorant Garamond, Fraunces, Kiwi Maru, Shippori Mincho, and Silkscreen are bundled under the SIL Open Font License.
- **Credit or removal:** If you are the artist or rights holder of any image in this repository and want attribution added or artwork removed, open an issue and it will be updated promptly.
