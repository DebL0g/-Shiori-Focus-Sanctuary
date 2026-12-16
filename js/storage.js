// Local persistence, Recall Decks, Miku Radio tracks, and Rhythm analytics
window.ShioriStorage = (() => {
  const KEYS = {
    SCENE: "shiori.sceneId.v2",
    SESSIONS: "shiori.sessions.v2",
    INTENTION: "shiori.intention.v2",
    CRAFT: "shiori.craft.v2",
    DAILY_GOAL: "shiori.dailyGoal.v2",
    AUTO_CYCLE: "shiori.autoCycle.v2",
    DECKS: "shiori.recallDecks.v1",
    MIKU_TRACKS: "shiori.mikuTracks.v3",
  };

  const DEFAULT_MIKU_TRACKS = [
    {
      id: "yOWc7fYTDzo",
      title: "한여름에 꾸는 꿈 (Midsummer Dream)",
      artist: "소서노 (Soseono)",
      tag: "Summer",
    },
    {
      id: "iGo4RD3bwUg",
      title: "summertime record",
      artist: "thermosento",
      tag: "Summer",
    },
    {
      id: "SiKCxTNLihw",
      title: "at the edge of the world",
      artist: "thermosento",
      tag: "Summer",
    },
    {
      id: "AimcL-1Cm3g",
      title: "The Summer We Waited Together",
      artist: "Nostalgic Japanese Piano",
      tag: "Summer",
    },
    {
      id: "sq1oBqpn8qM",
      title: "Lit (A Silent Voice OST Piano)",
      artist: "Kensuke Ushio · PianoDeuss",
      tag: "Summer",
    },
    {
      id: "6Fe3gUAzONU",
      title: "Light Song (Look Back OST Piano)",
      artist: "haruka nakamura · Pianobin",
      tag: "Haruka",
    },
    {
      id: "cHQ-oVSYkeU",
      title: "Lamp feat. Nujabes",
      artist: "haruka nakamura",
      tag: "Haruka",
    },
    {
      id: "CsSLIxf1Ys0",
      title: "Still Life on a Rainy Day (Mute Piano)",
      artist: "haruka nakamura",
      tag: "Haruka",
    },
    {
      id: "g1efJSoB_ZQ",
      title: "Blue Forest II · Aoimori II (53m Piano)",
      artist: "haruka nakamura",
      tag: "Haruka",
    },
    {
      id: "ZhGGeXX3SpQ",
      title: "Curtain Call",
      artist: "haruka nakamura",
      tag: "Haruka",
    },
    {
      id: "gdssxLx7ofs",
      title: "STUDY WITH MIKU — Part 1",
      artist: "Hatsune Miku Official",
      tag: "Miku",
    },
    {
      id: "J8P_1fVRYQI",
      title: "STUDY WITH MIKU — Part 2",
      artist: "Hatsune Miku Official",
      tag: "Miku",
    },
    {
      id: "Y54h0wQmQw4",
      title: "STUDY WITH MIKU — Part 3",
      artist: "Hatsune Miku Official",
      tag: "Miku",
    },
    {
      id: "Xc0Foh110fg",
      title: "STUDY WITH MIKU — Part 4",
      artist: "Hatsune Miku Official",
      tag: "Miku",
    },
    {
      id: "2wK27xW4OFI",
      title: "reflection eternal",
      artist: "Nujabes",
      tag: "Serene",
    },
    {
      id: "ACao0LBuXTI",
      title: "Waltz for Life Will Born",
      artist: "Uyama Hiroto",
      tag: "Serene",
    },
    {
      id: "9aED02XuLwo",
      title: "Asleep Among Endives",
      artist: "Ichiko Aoba",
      tag: "Serene",
    },
  ];

  const DEFAULT_DECKS = [
    {
      id: "jp-study",
      name: "Japanese Aesthetics",
      cards: [
        { id: "c1", front: "栞 (Shiori)", back: "Bookmark; a quiet guidepost that marks where you paused.", level: 0 },
        { id: "c2", front: "集中 (Shūchū)", back: "Deep concentration; gathering one's full attention onto a single point.", level: 0 },
        { id: "c3", front: "木漏れ日 (Komorebi)", back: "Sunlight filtering gently through leaves.", level: 0 },
        { id: "c4", front: "無心 (Mushin)", back: "A clear, unburdened mind free from distraction and haste.", level: 0 },
        { id: "c5", front: "静寂 (Seijaku)", back: "Tranquil stillness even in the middle of motion.", level: 0 },
      ],
    },
    {
      id: "focus-craft",
      name: "Study & Deep Work",
      cards: [
        { id: "f1", front: "Active Recall", back: "Retrieving information from memory without looking — far stronger than passive rereading.", level: 0 },
        { id: "f2", front: "Spaced Repetition", back: "Reviewing concepts at expanding intervals right before you would forget them.", level: 0 },
        { id: "f3", front: "Feynman Technique", back: "Explain a concept in plain language as if teaching someone else to expose gaps in understanding.", level: 0 },
        { id: "f4", front: "Attention Residue", back: "The cognitive drag left behind when switching tasks rapidly — solved by single-tasking in blocks.", level: 0 },
      ],
    },
  ];

  function safeParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function dateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getSceneId() {
    return localStorage.getItem(KEYS.SCENE) || "miku-melody";
  }

  function setSceneId(id) {
    localStorage.setItem(KEYS.SCENE, id);
  }

  function getLastIntention() {
    return localStorage.getItem(KEYS.INTENTION) || "";
  }

  function setLastIntention(text) {
    localStorage.setItem(KEYS.INTENTION, text);
  }

  function getLastCraft() {
    return localStorage.getItem(KEYS.CRAFT) || "Study";
  }

  function setLastCraft(craft) {
    localStorage.setItem(KEYS.CRAFT, craft);
  }

  function getDailyGoal() {
    return Number(localStorage.getItem(KEYS.DAILY_GOAL)) || 120;
  }

  function setDailyGoal(mins) {
    localStorage.setItem(KEYS.DAILY_GOAL, String(mins));
  }

  function getAutoCycle() {
    return localStorage.getItem(KEYS.AUTO_CYCLE) === "true";
  }

  function setAutoCycle(enabled) {
    localStorage.setItem(KEYS.AUTO_CYCLE, String(Boolean(enabled)));
  }

  // Sessions & Analytics
  function getSessions() {
    return safeParse(localStorage.getItem(KEYS.SESSIONS), []);
  }

  function addSession(session) {
    const list = getSessions();
    list.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      timestamp: new Date().toISOString(),
      dayKey: dateKey(),
      minutes: Math.max(1, Math.round(session.minutes)),
      craft: session.craft || "Study",
      intention: (session.intention || "").trim() || "Deep focus block",
      mode: session.mode || "focus",
    });
    localStorage.setItem(KEYS.SESSIONS, JSON.stringify(list));
    return list;
  }

  function clearSessions() {
    localStorage.removeItem(KEYS.SESSIONS);
  }

  function getStats() {
    const sessions = getSessions();
    const today = dateKey();

    let todayMinutes = 0;
    let todaySessions = 0;
    let totalMinutes = 0;
    const byDay = {};
    const byCraft = {};

    for (const s of sessions) {
      const k = s.dayKey || dateKey(new Date(s.timestamp));
      byDay[k] = (byDay[k] || 0) + s.minutes;
      byCraft[s.craft] = (byCraft[s.craft] || 0) + s.minutes;
      totalMinutes += s.minutes;
      if (k === today) {
        todayMinutes += s.minutes;
        todaySessions += 1;
      }
    }

    let streak = 0;
    const cursor = new Date();
    if (!byDay[dateKey(cursor)]) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (byDay[dateKey(cursor)] > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    let topCraft = "—";
    let topMins = 0;
    for (const [craft, mins] of Object.entries(byCraft)) {
      if (mins > topMins) {
        topMins = mins;
        topCraft = craft;
      }
    }

    const last7 = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = dateKey(d);
      last7.push({ key: k, label: dayNames[d.getDay()], minutes: byDay[k] || 0 });
    }

    const last28 = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = dateKey(d);
      last28.push({ key: k, minutes: byDay[k] || 0 });
    }

    return {
      todayMinutes,
      todaySessions,
      totalMinutes,
      totalSessions: sessions.length,
      streak,
      topCraft,
      byCraft,
      last7,
      last28,
    };
  }

  // Recall Flashcard Decks
  function getDecks() {
    const saved = safeParse(localStorage.getItem(KEYS.DECKS), null);
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
    localStorage.setItem(KEYS.DECKS, JSON.stringify(DEFAULT_DECKS));
    return JSON.parse(JSON.stringify(DEFAULT_DECKS));
  }

  function saveDecks(decks) {
    localStorage.setItem(KEYS.DECKS, JSON.stringify(decks));
  }

  // Miku Radio Tracks
  function getMikuTracks() {
    const saved = safeParse(localStorage.getItem(KEYS.MIKU_TRACKS), null);
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
    localStorage.setItem(KEYS.MIKU_TRACKS, JSON.stringify(DEFAULT_MIKU_TRACKS));
    return JSON.parse(JSON.stringify(DEFAULT_MIKU_TRACKS));
  }

  function saveMikuTracks(tracks) {
    localStorage.setItem(KEYS.MIKU_TRACKS, JSON.stringify(tracks));
  }

  return {
    getSceneId,
    setSceneId,
    getLastIntention,
    setLastIntention,
    getLastCraft,
    setLastCraft,
    getDailyGoal,
    setDailyGoal,
    getAutoCycle,
    setAutoCycle,
    getSessions,
    addSession,
    clearSessions,
    getStats,
    getDecks,
    saveDecks,
    getMikuTracks,
    saveMikuTracks,
  };
})();
