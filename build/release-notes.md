Shiori is a free, non-commercial desktop focus sanctuary with a timer, curated and offline study music, an 8-channel ambience studio, spaced-repetition flashcards, a living bonsai garden, and Zen tiling.

### What's new in 2.6.0
- **Living Bonsai Garden (`四 Garden`) and 16-Worlds Picker:** Replaced the static Gallery tab with an animated pixel-art and colored ASCII bonsai courtyard. Four species (*Sakura*, *Kuromatsu Pine*, *Momiji Maple*, and *Fuji Wisteria*) grow across 5 stages from your real focus hours (zero withering), complete with a koi pond, flickering stone lantern, hanging *fūrin*, non-destructive Preview Growth slider, and interactive Water & Tend. All 16 worlds remain one click away via the `01/16` badge modal on Sanctuary.
- **Rebuilt 4-Tab Sound Parlor:** Organized into **Music Packs** (47 live-verified tracks across 9 curated packs plus Favorites), **Search** (in-app YouTube search with no API key), **Offline Packs** (7 one-click Creative Commons / Public Domain downloadable study packs saved in `My Shiori/Music`), and a dedicated **Ambience** tab.
- **8-Channel Stereo Ambience Studio + Real Field Recordings:** Rebuilt the offline Web Audio engine with shared cedar-room reverb, raindrop plinks and distant thunder, crackling fireplace embers, stereo bamboo breeze, ocean surf crests, modal glass *fūrin* chimes, summer evening crickets, quiet tea-room acoustics, and warm vinyl crackle. Added 4 one-click downloadable CC0 real field recordings stored in `My Shiori/Ambience`.
- **Portable `My Shiori` Library:** Stores `Music/`, `Ambience/`, `Flashcards/`, auto-synced `Data/shiori-profile.json`, and `Backups/` inside your Shiori folder (falling back to `Documents/My Shiori` in read-only locations).
- **Major RAM and CPU Optimization:** Cut idle RAM by ~68% (~632 MB down to ~203 MB), dropped 16-Worlds modal CPU usage by 99% (108.8% down to 0.8%), cut Garden CPU usage by 82%, and removed software CSS blurs so laptop fans stay quiet.
- **Developer Tooling:** Added an Oxlint baseline (`@cloudflare/oxlint-config`) passing with 0 warnings and 0 errors, plus Impeccable project design hooks.

> **Upgrade note:** Because `v2.6.0` updates the Electron main process (`app.disableHardwareAcceleration()`, YouTube search, offline study packs, and field-recording ambience routes), this release installs via the full `v2.6.0` installer (future `v2.6.x` updates will use fast in-app Quick Patches).

### Download
- **Windows:** `Shiori-Setup-2.6.0.exe`. Because the app is not code-signed, SmartScreen may warn you: click **More info**, then **Run anyway**.
- **Linux:** `Shiori-2.6.0-x86_64.AppImage` (`chmod +x Shiori-*.AppImage`) or the portable `.tar.gz`.

See [README.md](https://github.com/DebL0g/-Shiori-Focus-Sanctuary#readme) for full feature documentation and artwork credits.
