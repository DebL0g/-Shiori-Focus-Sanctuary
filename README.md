# 栞 Shiori — Focus Sanctuary

A cozy, art-driven focus desktop app built with **Electron** and plain HTML/CSS/JS. It pairs a focus timer with a music deck (YouTube videos, YouTube playlists and your own local music folder), offline procedural ambience, spaced-repetition flashcards, a session journal, and 16 artwork modes. Each mode has its own palette, fonts, ambience and pixel art that wraps around the UI.

![Shiori Focus Sanctuary](screenshots/sanctuary.png)

> **A passion project.** Shiori is a personal, non-commercial project made for fun and for studying with friends. It is not sold, has no ads, Shiori itself collects no data, and it will never be monetised.

---



---

## Features

### Focus sanctuary
- **Focus timer** with Deep Focus (`15m` / `25m` / `50m` / `90m`), Tea Break (`5m`), Long Rest (`15m`) and **Flow ∞** (open stopwatch). It is timestamp-based, so it stays accurate when minimised or in the tray.
- **Intention + craft tags** (Study, Create, Code, Read, Write, Recall) and **Auto-cycle** between focus and breaks.
- **Desktop notification + chime** when a block ends, then a short **reflection**: a mood and a note, saved to your journal.
- **Breathing pause** (Box 4-4-4-4 and Calm 4-7-8).

### Zen — Hyprland-style tiling
Press `Z` to turn the sanctuary into a **dwindle tiling workspace**:
- Windows (Art, Timer, Sound, Gallery, Rhythm) split the space automatically. Each new window halves the focused one, horizontally or vertically depending on its shape.
- Gaps, an **animated gradient border** on the focused window, pop-in animations, and focus that follows the mouse.
- **Drag the gaps** to resize splits (double-click a gap to reset it to 50/50).
- Keyboard: `Alt+1…5` toggle windows · `Alt+←↑→↓` focus · `Alt+Shift+arrows` swap · `Alt+S` flip a split · `Alt+F` fullscreen · `Alt+Q` close · `Alt+R` reset layout · `Esc` leaves fullscreen, then Zen.
- The layout is remembered between sessions.

![Zen tiling](screenshots/zen.png)

### Sound parlor
- **Listening deck** with cover, play/pause, previous/next, shuffle, repeat, seek and music volume.
- **17 curated tracks** (summer piano, *haruka nakamura*, STUDY WITH MIKU, serene picks), plus:
  - **Add any YouTube video or playlist link.** Shiori checks first that the uploader allows playback outside YouTube. Playlists play through, and next/previous move within the playlist.
  - **Local music folder.** Pick a folder of mp3 / m4a / ogg / wav / flac files and it plays fully offline.
  - Remove your own tracks (×) at any time.
- **Ambience mixer** with 6 offline procedural channels: Rain, Breeze, Waves, Vinyl, Drone and Chimes. Tap a tile to switch it on or off and slide to set its level. Presets are included, and "Follows mode" gives each artwork its own ambience.
- **One master volume / mute** covers everything. Volume, mix, repeat and shuffle are all saved.
- **Live visualizer**: the waveform under the deck dances with whatever is playing, music and ambience together.
- **Mini player**: a small always-on-top window with the timer and music controls, plus a **tray icon** menu.

![Sound parlor](screenshots/miku-sound.png)

<p align="center"><img src="screenshots/mini.png" alt="Mini player" width="400"></p>

### Recall (spaced repetition)
- 3D flip flashcards with **real spaced repetition** (SM-2 style). Cards come back when they're due, and "Again" repeats a card within the same sitting.
- Rate a card only after revealing it (`F` to flip, then `1` / `2` / `3`).
- Create, rename and delete decks; add and delete cards; "Practice anyway" when you're caught up.

![Recall](screenshots/recall.png)

### Gallery & pixel art
- **16 artwork modes.** Each one recolours the UI and brings its own fonts, ambience and pixel art.
- Hand-made pixel art wraps around the panels and scrolls with them. In the Sanctuary each mode has its own piece: vines, bamboo, lanterns, a hydrangea garland, Miku's twin-tails, a goldfish, a leviathan, a fish school, yuki-onna hair, a ghost-dragon tail and a kasa-obake.
- Every room has its own art in the mode's colours: headphones, a coiled cord and a cassette in **Sound**; books and silk *shiori* bookmarks in **Recall**; morning glories and a moon-phase week in **Rhythm**.
- Built to stay light: the art renders at low resolution and a gentle frame rate, and slows further when you're idle or in another app. **Low-power art** (Auto / On / Off) goes further on battery or with reduced motion.

![Gallery](screenshots/gallery.png)

#### A few of the modes
Each mode recolours the whole app and brings its own pixel art around the panels.

| | |
| :---: | :---: |
| ![Sakura Gaze](screenshots/modes/sakura-gaze.png) | ![Bamboo Wanderer](screenshots/modes/bamboo-wanderer.png) |
| **Sakura Gaze**: blossom vines | **Bamboo Wanderer**: bamboo & leaves |
| ![Vermilion Koi](screenshots/modes/goldfish-dream.png) | ![Crimson Ribbon](screenshots/modes/crimson-ribbon.png) |
| **Vermilion Koi**: big goldfish & ring bubbles | **Crimson Ribbon**: shrine lanterns |
| ![Winter Silk](screenshots/modes/frost-kimono.png) | ![Phantom Dragon](screenshots/modes/phantom-dragon.png) |
| **Winter Silk**: yuki-onna hair & ice crystals | **Phantom Dragon**: ghost-dragon tail & darts |
| ![Spider Lily](screenshots/modes/spider-lily.png) | ![Kasa Spirit](screenshots/modes/kasa-spirit.png) |
| **Spider Lily**: crimson lilies | **Kasa Spirit**: kasa-obake & oak leaves |

### Focus rhythm
- Daily goal ring, total time, streak, 7-day bars, time by craft and a 28-day heatmap.
- **Session journal** with your notes and moods.
- **Export / Import** a JSON backup of everything (sessions, decks, tracks, settings).

![Focus rhythm](screenshots/rhythm.png)

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start / pause the timer |
| `R` | Reset the timer |
| `P` / `N` | Play-pause music / next track |
| `A` | Ambience on / off |
| `M` | Mute / unmute everything |
| `←` / `→` | Previous / next artwork mode |
| `G` | Switch background art style |
| `Z` | Zen tiling mode |
| `B` | Breathing pause |
| `F`, then `1` `2` `3` | Flip and rate a flashcard (Recall) |
| `Esc` | Close the top-most menu, dialog or window, then leave Zen |
| Right-click | Quick menu |

---

## Download

Grab the latest build from **[Releases](https://github.com/DebL0g/Shiori/releases/latest)**. No Node.js or setup needed.

| Platform | File | How to run |
| --- | --- | --- |
| **Windows 10 / 11** | `Shiori-Setup-x.y.z.exe` | Run the installer. The app isn't code-signed, so Windows SmartScreen may warn you: click **More info → Run anyway**. |
| **Linux** (any distro) | `Shiori-x.y.z-x86_64.AppImage` | `chmod +x Shiori-*.AppImage && ./Shiori-*.AppImage`, or right-click → Properties → *Allow executing as program*. |
| **Linux** (manual) | `Shiori-x.y.z-x64.tar.gz` | Extract it anywhere and run `./shiori`. |

**What comes with the app:** all artwork, pixel art, fonts, the offline ambience sounds and the 17 curated tracks.
The curated music **streams from YouTube**, so it needs an internet connection; YouTube audio can't be bundled into the installer. To listen offline, use **Local** in the Sound parlor and pick a folder of music files you own.

Your sessions, decks, tracks and settings are stored on your own computer. Use **Rhythm → Export** to back them up or move them to another PC (**Import** there).

## Getting started

Requires [Node.js](https://nodejs.org/) 18 or later.

```bash
git clone https://github.com/DebL0g/Shiori.git
cd Shiori
npm install
npm start             # run in development
npm run dist          # build a Windows installer into dist/
npm run dist:linux    # build a Linux AppImage + tar.gz (run this on Linux or WSL)
```

Fonts are bundled in `fonts/`, so the app works fully offline except for YouTube streams.

### Making a release

Releases are built automatically by GitHub Actions (`.github/workflows/release.yml`). Bump `version` in `package.json`, commit, then push a matching tag:

```bash
git tag v2.1.0
git push origin v2.1.0
```

The workflow builds the Windows installer and the Linux AppImage / tar.gz on GitHub's machines and attaches them to a new release. The release text comes from `build/release-notes.md`.

---

## Project structure

```text
├── main.js              # Main process: local whitelist-only server, window, tray, mini player, IPC
├── Preload.js           # Secure bridge (window controls, mini player, YouTube lookup, music folder, backup)
├── index.html           # App shell and views
├── mini.html / mini.css # Always-on-top mini player
├── style.css            # All styling, including the Zen tiling
├── fonts/               # Locally bundled web fonts (SIL OFL)
└── js/
    ├── core.js          # Event bus, shared state, toast, confirm / prompt dialogs
    ├── scenes.js        # 16 artwork modes: palettes, fonts, ambience
    ├── storage.js       # localStorage persistence, spaced-repetition scheduling, backup
    ├── audio.js         # Procedural Web Audio ambience + master gain
    ├── radio.js         # Music engine: YouTube video / playlist and local files
    ├── creative.js      # Pixel-art engine: flowing backgrounds and panel-wrapping art
    ├── motion.js        # Micro-interactions (squash, magnetic, glide, tilt, menu)
    ├── timer.js         # Timestamp-based focus timer + reflection
    ├── sound.js         # Sound parlor UI, visualizers, mini-player state
    ├── zen.js           # Hyprland-style dwindle tiling manager
    ├── recall.js        # Flashcards
    ├── rhythm.js        # Analytics, journal, export / import
    ├── breathe.js       # Breathing guide
    ├── mini.js          # Mini player window
    └── app.js           # Shell: views, scenes, keyboard, quick menu
```

---

## Credits & artwork disclaimer

- **Non-commercial:** Shiori is a free passion project with no commercial intent. Nothing in it is sold or monetised, and no money is made from any of the artwork, music or characters below.
- **Artwork & icons:** I do **not** own any of the illustrations in `assets/gallery/`, `assets/icon.*` or the screenshots above. All images were collected from **Pinterest** and **X (Twitter)** for personal, non-commercial use only. All rights belong to their original artists and copyright holders (including visible credits such as `Wwtemx`, `@4869ntmmmm`, and Takehiko Inoue / *Vagabond*).
- **Music & characters:** Hatsune Miku and all embedded *STUDY WITH MIKU*, *haruka nakamura*, *thermosento*, *Soseono*, *Nujabes*, *Uyama Hiroto* and *Ichiko Aoba* streams belong to **Crypton Future Media, Inc.** and their respective artists and copyright holders. Music is streamed through YouTube's official embedded player.
- **Fonts:** Cormorant Garamond, Fraunces, Kiwi Maru, Shippori Mincho and Silkscreen are used under the SIL Open Font License.
- **Credit or removal:** If you are the artist or rights holder of any image in this repository and would like attribution added or your artwork removed, please open an issue and it will be updated or taken down promptly.
