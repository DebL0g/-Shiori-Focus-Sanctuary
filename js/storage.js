// Local persistence: settings, sessions + journal, recall decks (spaced
// repetition), music library and backup export/import.
window.ShioriStorage = (() => {
  const KEYS = {
    SCENE: "shiori.sceneId.v2",
    SESSIONS: "shiori.sessions.v2",
    INTENTION: "shiori.intention.v2",
    CRAFT: "shiori.craft.v2",
    DAILY_GOAL: "shiori.dailyGoal.v2",
    AUTO_CYCLE: "shiori.autoCycle.v2",
    DECKS: "shiori.recallDecks.v1",
    TRACKS: "shiori.mikuTracks.v3",
    FAVORITES: "shiori.favTracks.v1",
    SOUND: "shiori.sound.v1",
    SCENE_MIXES: "shiori.sceneMixes.v1",
    PREFS: "shiori.prefs.v1",
  };

  const track = (id, title, artist, tag, source = "yt") => ({ id, title, artist, tag, source });

  const MUSIC_PACKS = [
    { tag: "Look Back", jp: "ルックバック", desc: "haruka nakamura & Look Back OST" },
    { tag: "Your Name", jp: "君の名は", desc: "RADWIMPS & Makoto Shinkai piano" },
    { tag: "Silent Voice", jp: "聲の形", desc: "Kensuke Ushio · A Silent Voice OST" },
    { tag: "Minecraft", jp: "静かな世界", desc: "C418, Lena Raine & Kumi Tanioka" },
    { tag: "Anime OST", jp: "マケイン · アニメ", desc: "Makeine, Samurai Champloo & chill OSTs" },
    { tag: "Summer", jp: "夏休み", desc: "Nostalgic Korean & Japanese summer indie" },
    { tag: "Late Night", jp: "夜のドライブ", desc: "Michita, night chill rock, Nujabes & Ichiko Aoba" },
    { tag: "Lo-Fi & Piano", jp: "勉強用BGM", desc: "Lofi Girl & calm solo piano sessions" },
    { tag: "Miku", jp: "初音ミク", desc: "STUDY WITH MIKU official sessions" },
  ];

  const DEFAULT_TRACKS = [
    // Look Back & haruka nakamura (all live-verified playable in Electron)
    track("XrFHW9Lvb24", "Light song (Look Back OST Piano)", "haruka nakamura · Justin Wai", "Look Back"),
    track("_QPXG6uqIvU", "Light song (Look Back Main Theme)", "haruka nakamura · Chleh", "Look Back"),
    track("Z9-YS-w1f2A", "Aomori Museum of Art Piano Live", "haruka nakamura", "Look Back"),
    track("tCBTmxrf0a4", "Old Piano in a Northern Music Room (北国の音楽室)", "haruka nakamura", "Look Back"),
    track("CsSLIxf1Ys0", "Still Life on a Rainy Day (Mute Piano)", "haruka nakamura", "Look Back"),
    track("g1efJSoB_ZQ", "Blue Forest II · Aoimori II (53m Piano)", "haruka nakamura", "Look Back"),
    track("ZhGGeXX3SpQ", "Curtain Call", "haruka nakamura", "Look Back"),

    // Your Name & RADWIMPS
    track("cKgnDmpb4BU", "Sparkle (Your Name OST Piano)", "RADWIMPS · Animenz", "Your Name"),
    track("MgNItWdfEIU", "Sparkle (Original Version)", "RADWIMPS · Your Name", "Your Name"),
    track("mhpRipG9Zss", "Katawaredoki (かたわれ時)", "RADWIMPS · Your Name", "Your Name"),
    track("n89SKAymNfA", "Nandemonaiya (Movie Ver.)", "RADWIMPS · Your Name", "Your Name"),
    track("FtMhJH_rui4", "Date (デート)", "RADWIMPS · Your Name", "Your Name"),
    track("etbtS0rTvZg", "Your Name · Weathering With You · Suzume Piano (1h)", "RADWIMPS · cxdricMusic", "Your Name"),

    // A Silent Voice (Kensuke Ushio)
    track("sq1oBqpn8qM", "Lit (A Silent Voice OST Piano)", "Kensuke Ushio · PianoDeuss", "Silent Voice"),
    track("HplbUtQWT8g", "Lit (Remastered Piano)", "Kensuke Ushio · Torby Brand", "Silent Voice"),
    track("juJo9RSMXaE", "Lit (Piano + Strings Extended)", "Kensuke Ushio · Fonzi M", "Silent Voice"),
    track("BF6PCYeZc7I", "slt — Shouko & Shouya's Bond", "Kensuke Ushio · Ray Krislianggi", "Silent Voice"),

    // Minecraft OST (C418 & Modern)
    track("RtHToOhT1Cw", "Mice on Venus (Played on an Old Piano)", "C418 · Yotta", "Minecraft"),
    track("aNjx5r1jEYI", "Mice on Venus (Piano)", "C418 · Torby Brand", "Minecraft"),
    track("y-f8pEX1Q1M", "Infinite Amethyst", "Lena Raine · Minecraft OST", "Minecraft"),
    track("FMJoOTOBcwE", "Aerie", "Lena Raine · Minecraft OST", "Minecraft"),
    track("k79dMVVmvA8", "Comforting Memories", "Kumi Tanioka · Minecraft OST", "Minecraft"),
    track("sm4oFBWCSp0", "Relaxing Minecraft Study Mix (5h · C418 & Lena Raine)", "C418 · Lena Raine", "Minecraft"),
    track("PCbRhwkPfrQ", "White Forest — C418 Study Mix (1h)", "C418", "Minecraft"),

    // Makeine & Anime OSTs
    track("xrdN75JwI0g", "Makeine Piano Arrange Collection Vol. 1", "Kana Utatane · Chleh", "Anime OST"),
    track("r6aiUyok1yM", "Natsu no Kaze (夏の風 · Makeine OST)", "Kana Utatane · Chleh", "Anime OST"),
    track("yOBpYIbat9E", "Hanairo no Seisyun (華色の青春 · Makeine OST)", "Kana Utatane · YPmusic", "Anime OST"),
    track("z9UfqkTDdm8", "CRAZY FOR YOU (Makeine ED2 Piano)", "Lemon Yakishio · HalcyonMusic", "Anime OST"),
    track("kq7cQNO0gYc", "Samurai Champloo Lofi Hip-Hop Mix (Nujabes inspired)", "Ambition", "Anime OST"),
    track("iGo4RD3bwUg", "summertime record", "thermosento", "Anime OST"),

    // Summer & Indie
    track("5rzRiwlS1zQ", "지나간 초록 : 숲을 스치는 기차", "윤소현 (Yun So Hyun)", "Summer"),
    track("yOWc7fYTDzo", "한여름에 꾸는 꿈 (Midsummer Dream)", "소서노 (Soseono)", "Summer"),
    track("SiKCxTNLihw", "at the edge of the world", "thermosento", "Summer"),
    track("AimcL-1Cm3g", "The Summer We Waited Together", "Nostalgic Japanese Piano", "Summer"),

    // Late-Night & Chill
    track("HVBnpC1b_5Y", "Cry For Me (feat. 愛海)", "Michita", "Late Night"),
    track("kOyI0FdKjPU", "夜のドライブ チルロック Playlist (Night Drive)", "GothicGirl · Chill Rock", "Late Night"),
    track("2wK27xW4OFI", "reflection eternal", "Nujabes", "Late Night"),
    track("ACao0LBuXTI", "Waltz for Life Will Born", "Uyama Hiroto", "Late Night"),
    track("9aED02XuLwo", "Asleep Among Endives", "Ichiko Aoba", "Late Night"),

    // Lo-Fi & Solo Piano
    track("rFZHOHl-L8A", "lofi hip hop radio — beats to relax/study to", "Lofi Girl", "Lo-Fi & Piano"),
    track("lTRiuFIWV54", "1 A.M. Study Session [lofi hip hop]", "Lofi Girl", "Lo-Fi & Piano"),
    track("inmtIsvuLQ0", "Cozy Winter Music [lofi beats]", "Lofi Girl", "Lo-Fi & Piano"),
    track("6X_OEUFV0v4", "Find Your Focus — Soft Piano Session (2h)", "Giuseppe Centonze", "Lo-Fi & Piano"),

    // Study with Miku
    track("gdssxLx7ofs", "STUDY WITH MIKU — Part 1", "Hatsune Miku Official", "Miku"),
    track("J8P_1fVRYQI", "STUDY WITH MIKU — Part 2", "Hatsune Miku Official", "Miku"),
    track("Y54h0wQmQw4", "STUDY WITH MIKU — Part 3", "Hatsune Miku Official", "Miku"),
    track("Xc0Foh110fg", "STUDY WITH MIKU — Part 4", "Hatsune Miku Official", "Miku"),
  ];

  const card = (id, front, back) => ({ id, front, back, ...newCardSchedule() });

  function newCardSchedule() {
    return { reps: 0, interval: 0, ease: 2.5, due: null, lapses: 0 };
  }

  const DEFAULT_DECKS = [
    {
      id: "jp-study",
      name: "Japanese Aesthetics",
      cards: [
        card("c1", "栞 (Shiori)", "Bookmark; a quiet guidepost that marks where you paused."),
        card("c2", "集中 (Shūchū)", "Deep concentration; gathering one's full attention onto a single point."),
        card("c3", "木漏れ日 (Komorebi)", "Sunlight filtering gently through leaves."),
        card("c4", "無心 (Mushin)", "A clear, unburdened mind free from distraction and haste."),
        card("c5", "静寂 (Seijaku)", "Tranquil stillness even in the middle of motion."),
      ],
    },
    {
      id: "focus-craft",
      name: "Study & Deep Work",
      cards: [
        card("f1", "Active Recall", "Retrieving information from memory without looking — far stronger than passive rereading."),
        card("f2", "Spaced Repetition", "Reviewing concepts at expanding intervals right before you would forget them."),
        card("f3", "Feynman Technique", "Explain a concept in plain language as if teaching someone else to expose gaps in understanding."),
        card("f4", "Attention Residue", "The cognitive drag left behind when switching tasks rapidly — solved by single-tasking in blocks."),
      ],
    },
  ];

  function safeParse(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  }
  let syncTimer = null;
  function queueProfileSync() {
    if (!window.shioriNative?.syncProfile) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      try { window.shioriNative.syncProfile(exportAll()); } catch {}
    }, 650);
  }

  const getJSON = (key, fallback) => safeParse(localStorage.getItem(key), fallback);
  const setJSON = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
    queueProfileSync();
  };

  function dateKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function addDays(key, days) {
    const [y, m, d] = key.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    return dateKey(dt);
  }
  function daysBetween(fromKey, toKey) {
    const [a, b] = [fromKey, toKey].map((k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); });
    return Math.round((b - a) / 86400000);
  }

  // ---------------------------------------------------------------- simple settings
  const getSceneId = () => localStorage.getItem(KEYS.SCENE) || "miku-melody";
  const setSceneId = (id) => localStorage.setItem(KEYS.SCENE, id);
  const getLastIntention = () => localStorage.getItem(KEYS.INTENTION) || "";
  const setLastIntention = (t) => localStorage.setItem(KEYS.INTENTION, t);
  const getLastCraft = () => localStorage.getItem(KEYS.CRAFT) || "Study";
  const setLastCraft = (c) => localStorage.setItem(KEYS.CRAFT, c);
  const getDailyGoal = () => Number(localStorage.getItem(KEYS.DAILY_GOAL)) || 120;
  const setDailyGoal = (m) => localStorage.setItem(KEYS.DAILY_GOAL, String(m));
  const getAutoCycle = () => localStorage.getItem(KEYS.AUTO_CYCLE) === "true";
  const setAutoCycle = (on) => localStorage.setItem(KEYS.AUTO_CYCLE, String(Boolean(on)));

  // Sound settings: master, music volume, loop, ambient channels, linked ambience
  const getSound = () => getJSON(KEYS.SOUND, null);
  const setSound = (s) => setJSON(KEYS.SOUND, s);
  const getSceneMixes = () => getJSON(KEYS.SCENE_MIXES, {});
  const setSceneMix = (sceneId, mix) => {
    const all = getSceneMixes();
    all[sceneId] = mix;
    setJSON(KEYS.SCENE_MIXES, all);
  };

  // Misc preferences (low power art, zen layout...)
  const getPrefs = () => getJSON(KEYS.PREFS, {});
  const setPref = (key, value) => setJSON(KEYS.PREFS, { ...getPrefs(), [key]: value });

  // ---------------------------------------------------------------- sessions
  const getSessions = () => getJSON(KEYS.SESSIONS, []);

  function addSession(session) {
    const list = getSessions();
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      timestamp: new Date().toISOString(),
      dayKey: dateKey(),
      minutes: Math.max(1, Math.round(session.minutes)),
      craft: session.craft || "Study",
      intention: (session.intention || "").trim() || "Deep focus block",
      mode: session.mode || "focus",
      note: "",
      mood: "",
    };
    list.unshift(entry);
    setJSON(KEYS.SESSIONS, list);
    return entry;
  }

  function updateSession(id, patch) {
    const list = getSessions();
    const s = list.find((x) => x.id === id);
    if (!s) return;
    Object.assign(s, patch);
    setJSON(KEYS.SESSIONS, list);
  }

  function deleteSession(id) {
    setJSON(KEYS.SESSIONS, getSessions().filter((s) => s.id !== id));
  }

  const clearSessions = () => localStorage.removeItem(KEYS.SESSIONS);

  function getStats() {
    const sessions = getSessions();
    const today = dateKey();
    let todayMinutes = 0, todaySessions = 0, totalMinutes = 0;
    const byDay = {}, byCraft = {};

    for (const s of sessions) {
      const k = s.dayKey || dateKey(new Date(s.timestamp));
      byDay[k] = (byDay[k] || 0) + s.minutes;
      byCraft[s.craft] = (byCraft[s.craft] || 0) + s.minutes;
      totalMinutes += s.minutes;
      if (k === today) { todayMinutes += s.minutes; todaySessions += 1; }
    }

    let streak = 0;
    const cursor = new Date();
    if (!byDay[dateKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
    while (byDay[dateKey(cursor)] > 0) { streak += 1; cursor.setDate(cursor.getDate() - 1); }

    let topCraft = "—", topMins = 0;
    for (const [craft, mins] of Object.entries(byCraft)) {
      if (mins > topMins) { topMins = mins; topCraft = craft; }
    }

    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const lastN = (n) => {
      const out = [];
      for (let i = n - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const k = dateKey(d);
        out.push({ key: k, label: dayNames[d.getDay()], minutes: byDay[k] || 0 });
      }
      return out;
    };

    return {
      todayMinutes, todaySessions, totalMinutes, totalSessions: sessions.length,
      streak, topCraft, byCraft, last7: lastN(7), last28: lastN(28),
    };
  }

  // ---------------------------------------------------------------- recall decks
  function migrateCard(c) {
    if (c.reps !== undefined && c.ease !== undefined) return c;
    // Old 0/1/2 "level" cards become a matching schedule
    const level = c.level || 0;
    const sched = newCardSchedule();
    if (level === 1) { sched.reps = 1; sched.interval = 1; sched.due = dateKey(); }
    if (level >= 2) { sched.reps = 3; sched.interval = 21; sched.due = addDays(dateKey(), 21); }
    const { level: _drop, ...rest } = c;
    return { ...rest, ...sched };
  }

  function getDecks() {
    const saved = getJSON(KEYS.DECKS, null);
    if (Array.isArray(saved)) {
      return saved.map((d) => ({ ...d, cards: (d.cards || []).map(migrateCard) }));
    }
    setJSON(KEYS.DECKS, DEFAULT_DECKS);
    return JSON.parse(JSON.stringify(DEFAULT_DECKS));
  }
  const saveDecks = (decks) => setJSON(KEYS.DECKS, decks);

  // SM-2 style scheduling. rating: "again" | "good" | "easy"
  function scheduleCard(c, rating) {
    const today = dateKey();
    if (rating === "again") {
      c.lapses = (c.lapses || 0) + (c.reps > 0 ? 1 : 0);
      c.reps = 0;
      c.interval = 0;
      c.ease = Math.max(1.3, (c.ease || 2.5) - 0.2);
      c.due = today;
    } else if (rating === "good") {
      c.interval = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.max(c.interval + 1, Math.round(c.interval * c.ease));
      c.reps += 1;
      c.due = addDays(today, c.interval);
    } else {
      c.interval = c.reps === 0 ? 4 : Math.max(c.interval + 2, Math.round(c.interval * c.ease * 1.3));
      c.ease = Math.min(3.2, (c.ease || 2.5) + 0.15);
      c.reps += 1;
      c.due = addDays(today, c.interval);
    }
    return c;
  }

  const isNew = (c) => !c.due;
  const isDue = (c) => !c.due || c.due <= dateKey();
  const isMastered = (c) => c.interval >= 21;

  // ---------------------------------------------------------------- music library
  // Non-destructively merges newly added curated packs with any custom user tracks
  function getTracks() {
    const saved = getJSON(KEYS.TRACKS, null);
    if (Array.isArray(saved) && saved.length > 0) {
      const defaultsById = new Map(DEFAULT_TRACKS.map((t) => [t.id, t]));
      const custom = saved
        .map((t) => ({ source: "yt", ...t }))
        .filter((t) => !defaultsById.has(t.id));
      const merged = [...DEFAULT_TRACKS.map((t) => ({ ...t })), ...custom];
      setJSON(KEYS.TRACKS, merged);
      return merged;
    }
    const fresh = DEFAULT_TRACKS.map((t) => ({ ...t }));
    setJSON(KEYS.TRACKS, fresh);
    return fresh;
  }
  const saveTracks = (tracks) => setJSON(KEYS.TRACKS, tracks.filter((t) => t.source !== "local"));
  const isDefaultTrack = (id) => DEFAULT_TRACKS.some((t) => t.id === id);
  const getFavorites = () => new Set(getJSON(KEYS.FAVORITES, []));
  const saveFavorites = (set) => setJSON(KEYS.FAVORITES, [...set]);

  // ---------------------------------------------------------------- deck import / export
  function cleanDeckName(fileName) {
    const base = String(fileName || "Imported Deck")
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return (base || "Imported Deck").slice(0, 48);
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function normalizeCard(c) {
    if (!c || typeof c !== "object") return null;
    const front = String(c.front ?? c.question ?? c.term ?? "").trim();
    const back = String(c.back ?? c.answer ?? c.definition ?? c.meaning ?? "").trim();
    if (!front || !back) return null;
    const base = migrateCard({ ...c, id: c.id || uid("card"), front, back });
    return {
      id: String(base.id || uid("card")),
      front,
      back,
      reps: Number(base.reps) || 0,
      interval: Number(base.interval) || 0,
      ease: Number(base.ease) || 2.5,
      due: base.due || null,
      lapses: Number(base.lapses) || 0,
    };
  }

  function parseCsvRow(line) {
    const out = [];
    let cur = "", inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
        else if (ch === '"') inQuotes = false;
        else cur += ch;
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  }

  function parseDeckImport(rawText, fileName = "Imported Deck") {
    const text = String(rawText || "").replace(/^\uFEFF/, "").trim();
    if (!text) throw new Error("That file is empty.");
    const fallbackName = cleanDeckName(fileName);

    // 1. JSON formats: shiori-decks, full shiori backup, single deck, or bare array
    if (text.startsWith("{") || text.startsWith("[")) {
      let parsed;
      try { parsed = JSON.parse(text); } catch {
        throw new Error("Could not read this JSON file — check for syntax errors.");
      }
      let rawDecks = [];
      if (Array.isArray(parsed)) {
        const looksLikeCards = parsed.length > 0 && parsed[0] && !Array.isArray(parsed[0].cards) && (parsed[0].front || parsed[0].question || parsed[0].term);
        rawDecks = looksLikeCards ? [{ name: fallbackName, cards: parsed }] : parsed;
      } else if (parsed && typeof parsed === "object") {
        if (parsed.app === "shiori" && parsed.data && typeof parsed.data[KEYS.DECKS] === "string") {
          const extracted = safeParse(parsed.data[KEYS.DECKS], []);
          rawDecks = Array.isArray(extracted) ? extracted : [];
        } else if (Array.isArray(parsed.decks)) {
          rawDecks = parsed.decks;
        } else if (Array.isArray(parsed.cards)) {
          rawDecks = [parsed];
        }
      }
      const decks = rawDecks
        .map((d) => ({
          id: String(d?.id || uid("deck")),
          name: String(d?.name || d?.title || fallbackName).trim().slice(0, 48) || fallbackName,
          cards: (Array.isArray(d?.cards) ? d.cards : []).map(normalizeCard).filter(Boolean),
        }))
        .filter((d) => d.cards.length > 0);
      if (!decks.length) throw new Error("No valid flashcards found in that JSON file.");
      return decks;
    }

    // 2. Plain text / TSV / CSV formats (fast deck authoring, Anki/Quizlet exports, spreadsheets)
    const isCsv = /\.csv$/i.test(fileName);
    const lines = text.split(/\r?\n/);
    const decks = [];
    let current = { id: uid("deck"), name: fallbackName, cards: [] };

    const pushCurrent = () => {
      if (current.cards.length > 0) decks.push(current);
    };

    const splitLine = (line) => {
      if (isCsv) {
        const cols = parseCsvRow(line);
        if (cols.length >= 2) return [cols[0], cols.slice(1).join(", ")];
      }
      if (line.includes("\t")) {
        const idx = line.indexOf("\t");
        return [line.slice(0, idx), line.slice(idx + 1)];
      }
      if (line.includes("::")) {
        const idx = line.indexOf("::");
        return [line.slice(0, idx), line.slice(idx + 2)];
      }
      if (line.includes("|")) {
        const idx = line.indexOf("|");
        return [line.slice(0, idx), line.slice(idx + 1)];
      }
      if (line.includes(",") && !line.includes(";")) {
        const cols = parseCsvRow(line);
        if (cols.length >= 2) return [cols[0], cols.slice(1).join(", ")];
      }
      if (line.includes(";")) {
        const idx = line.indexOf(";");
        return [line.slice(0, idx), line.slice(idx + 1)];
      }
      return null;
    };

    const HEADER_FRONTS = new Set(["front", "question", "term", "prompt", "word", "german", "japanese"]);
    const HEADER_BACKS = new Set(["back", "answer", "meaning", "definition", "translation", "english"]);

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("//")) continue;
      // # Deck Name starts a new deck section inside a .txt file;
      // Anki metadata lines (#separator:tab, #tags:...) are ignored.
      if (!isCsv && line.startsWith("#")) {
        if (/^#+\s+\S/.test(line)) {
          const heading = line.replace(/^#+\s+/, "").trim().slice(0, 48);
          if (heading) {
            pushCurrent();
            current = { id: uid("deck"), name: heading, cards: [] };
          }
        }
        continue;
      }
      const pair = splitLine(line);
      if (!pair) continue;
      const front = pair[0].trim();
      const back = pair[1].trim();
      if (!front || !back) continue;
      if (current.cards.length === 0 && HEADER_FRONTS.has(front.toLowerCase()) && HEADER_BACKS.has(back.toLowerCase())) {
        continue;
      }
      current.cards.push({ id: uid("card"), front, back, ...newCardSchedule() });
    }
    pushCurrent();

    if (!decks.length) {
      throw new Error("No flashcards found. Put one card per line as 'Front :: Back', 'Front,Back', or Tab-separated.");
    }
    return decks;
  }

  function mergeImportedDecks(existingDecks, incomingDecks) {
    const merged = existingDecks.map((d) => ({ ...d, cards: [...(d.cards || [])] }));
    const usedIds = new Set(merged.map((d) => d.id));
    let decksAdded = 0, decksUpdated = 0, cardsAdded = 0;
    let firstImportedId = null;

    for (const inc of incomingDecks) {
      const targetKey = inc.name.trim().toLowerCase();
      const match = merged.find((d) => d.name.trim().toLowerCase() === targetKey);
      if (match) {
        const seenFronts = new Set(match.cards.map((c) => c.front.trim().toLowerCase()));
        let addedHere = 0;
        for (const c of inc.cards) {
          const fk = c.front.trim().toLowerCase();
          if (seenFronts.has(fk)) continue;
          seenFronts.add(fk);
          match.cards.push({ ...c, id: uid("card") });
          addedHere += 1;
          cardsAdded += 1;
        }
        if (addedHere > 0) decksUpdated += 1;
        if (!firstImportedId) firstImportedId = match.id;
      } else {
        let id = inc.id;
        if (!id || usedIds.has(id)) id = uid("deck");
        usedIds.add(id);
        const seenFronts = new Set();
        const cards = [];
        for (const c of inc.cards) {
          const fk = c.front.trim().toLowerCase();
          if (seenFronts.has(fk)) continue;
          seenFronts.add(fk);
          cards.push({ ...c, id: uid("card") });
        }
        if (cards.length === 0) continue;
        merged.push({ id, name: inc.name, cards });
        decksAdded += 1;
        cardsAdded += cards.length;
        if (!firstImportedId) firstImportedId = id;
      }
    }
    return { decks: merged, decksAdded, decksUpdated, cardsAdded, firstImportedId };
  }

  function exportDecks(decks) {
    return JSON.stringify({
      app: "shiori-decks",
      version: 1,
      exportedAt: new Date().toISOString(),
      decks,
    }, null, 2);
  }

  // ---------------------------------------------------------------- backup
  function exportAll() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith("shiori.")) data[k] = localStorage.getItem(k);
    }
    return JSON.stringify({ app: "shiori", version: 2, exportedAt: new Date().toISOString(), data }, null, 2);
  }

  function importAll(json) {
    const parsed = JSON.parse(json);
    if (!parsed || parsed.app !== "shiori" || typeof parsed.data !== "object") {
      throw new Error("This file is not a full Shiori backup. To import flashcard decks only, use Recall → Import Deck.");
    }
    Object.keys(localStorage).filter((k) => k.startsWith("shiori.")).forEach((k) => localStorage.removeItem(k));
    for (const [k, v] of Object.entries(parsed.data)) {
      if (k.startsWith("shiori.") && typeof v === "string") localStorage.setItem(k, v);
    }
  }

  return {
    dateKey, addDays, daysBetween,
    getSceneId, setSceneId, getLastIntention, setLastIntention, getLastCraft, setLastCraft,
    getDailyGoal, setDailyGoal, getAutoCycle, setAutoCycle,
    getSound, setSound, getSceneMixes, setSceneMix, getPrefs, setPref,
    getSessions, addSession, updateSession, deleteSession, clearSessions, getStats,
    getDecks, saveDecks, scheduleCard, isNew, isDue, isMastered, newCardSchedule,
    parseDeckImport, mergeImportedDecks, exportDecks,
    getTracks, saveTracks, isDefaultTrack, MUSIC_PACKS,
    getFavorites, saveFavorites,
    exportAll, importAll,
  };
})();
