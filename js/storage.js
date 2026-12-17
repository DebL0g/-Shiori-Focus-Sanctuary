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
    SOUND: "shiori.sound.v1",
    SCENE_MIXES: "shiori.sceneMixes.v1",
    PREFS: "shiori.prefs.v1",
  };

  const track = (id, title, artist, tag, source = "yt") => ({ id, title, artist, tag, source });

  const DEFAULT_TRACKS = [
    track("yOWc7fYTDzo", "한여름에 꾸는 꿈 (Midsummer Dream)", "소서노 (Soseono)", "Summer"),
    track("iGo4RD3bwUg", "summertime record", "thermosento", "Summer"),
    track("SiKCxTNLihw", "at the edge of the world", "thermosento", "Summer"),
    track("AimcL-1Cm3g", "The Summer We Waited Together", "Nostalgic Japanese Piano", "Summer"),
    track("sq1oBqpn8qM", "Lit (A Silent Voice OST Piano)", "Kensuke Ushio · PianoDeuss", "Summer"),
    track("6Fe3gUAzONU", "Light Song (Look Back OST Piano)", "haruka nakamura · Pianobin", "Haruka"),
    track("cHQ-oVSYkeU", "Lamp feat. Nujabes", "haruka nakamura", "Haruka"),
    track("CsSLIxf1Ys0", "Still Life on a Rainy Day (Mute Piano)", "haruka nakamura", "Haruka"),
    track("g1efJSoB_ZQ", "Blue Forest II · Aoimori II (53m Piano)", "haruka nakamura", "Haruka"),
    track("ZhGGeXX3SpQ", "Curtain Call", "haruka nakamura", "Haruka"),
    track("gdssxLx7ofs", "STUDY WITH MIKU — Part 1", "Hatsune Miku Official", "Miku"),
    track("J8P_1fVRYQI", "STUDY WITH MIKU — Part 2", "Hatsune Miku Official", "Miku"),
    track("Y54h0wQmQw4", "STUDY WITH MIKU — Part 3", "Hatsune Miku Official", "Miku"),
    track("Xc0Foh110fg", "STUDY WITH MIKU — Part 4", "Hatsune Miku Official", "Miku"),
    track("2wK27xW4OFI", "reflection eternal", "Nujabes", "Serene"),
    track("ACao0LBuXTI", "Waltz for Life Will Born", "Uyama Hiroto", "Serene"),
    track("9aED02XuLwo", "Asleep Among Endives", "Ichiko Aoba", "Serene"),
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
  const getJSON = (key, fallback) => safeParse(localStorage.getItem(key), fallback);
  const setJSON = (key, value) => localStorage.setItem(key, JSON.stringify(value));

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
  function getTracks() {
    const saved = getJSON(KEYS.TRACKS, null);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved.map((t) => ({ source: "yt", ...t }));
    }
    setJSON(KEYS.TRACKS, DEFAULT_TRACKS);
    return JSON.parse(JSON.stringify(DEFAULT_TRACKS));
  }
  const saveTracks = (tracks) => setJSON(KEYS.TRACKS, tracks.filter((t) => t.source !== "local"));
  const isDefaultTrack = (id) => DEFAULT_TRACKS.some((t) => t.id === id);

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
      throw new Error("This file is not a Shiori backup.");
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
    getTracks, saveTracks, isDefaultTrack,
    exportAll, importAll,
  };
})();
