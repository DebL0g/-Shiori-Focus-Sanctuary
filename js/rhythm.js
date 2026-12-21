// Rhythm: daily goal, stats, charts, the session journal and backups.
window.ShioriRhythm = (() => {
  const { bus, state, $, escapeHtml, toast, confirm, formatMinutes, native } = window.Shiori;
  const storage = window.ShioriStorage;

  let dailyGoal = storage.getDailyGoal();
  const MOODS = { flowing: "🌊 Flowing", steady: "🍵 Steady", scattered: "🍂 Scattered", tired: "🌙 Tired" };

  const el = {
    todayMinutes: $("today-minutes"),
    goalTarget: $("goal-target-label"),
    todaySessions: $("today-sessions"),
    streak: $("streak-days"),
    goalFill: $("goal-fill"),
    goalSelector: $("goal-selector"),
    ring: $("rhythm-goal-ring"),
    ringPct: $("rhythm-goal-pct"),
    todayBig: $("rhythm-today-big"),
    cheer: $("rhythm-cheer"),
    kTotal: $("kpi-total-time"),
    kSessions: $("kpi-total-sessions"),
    kStreak: $("kpi-streak"),
    kCraft: $("kpi-top-craft"),
    weekBars: $("week-bars"),
    weekTotal: $("week-total-label"),
    craftBars: $("craft-bars"),
    heatmap: $("heatmap-grid"),
    journal: $("journal-list"),
    journalCount: $("journal-count"),
    clearBtn: $("clear-history-btn"),
    exportBtn: $("export-data-btn"),
    importBtn: $("import-data-btn"),
    zToday: $("zen-stat-today"),
    zTotal: $("zen-stat-total"),
    zStreak: $("zen-stat-streak"),
    zCraft: $("zen-stat-craft"),
    zRing: $("zen-goal-ring"),
  };

  function refreshStrip() {
    const s = storage.getStats();
    el.todayMinutes.textContent = formatMinutes(s.todayMinutes);
    el.goalTarget.textContent = formatMinutes(dailyGoal);
    el.todaySessions.textContent = String(s.todaySessions);
    el.streak.textContent = `${s.streak}d`;
    el.goalFill.style.width = `${Math.min(100, Math.round((s.todayMinutes / dailyGoal) * 100))}%`;

    el.zToday.textContent = `${formatMinutes(s.todayMinutes)} / ${formatMinutes(dailyGoal)}`;
    el.zTotal.textContent = formatMinutes(s.totalMinutes);
    el.zStreak.textContent = `${s.streak} ${s.streak === 1 ? "day" : "days"}`;
    el.zCraft.textContent = s.topCraft;
    const zc = 2 * Math.PI * 46;
    el.zRing.style.strokeDasharray = `${zc}`;
    el.zRing.style.strokeDashoffset = `${zc * (1 - Math.min(1, s.todayMinutes / dailyGoal))}`;
  }

  function renderInsights() {
    const s = storage.getStats();
    el.kTotal.textContent = formatMinutes(s.totalMinutes);
    el.kSessions.textContent = String(s.totalSessions);
    el.kStreak.textContent = `${s.streak} ${s.streak === 1 ? "day" : "days"}`;
    el.kCraft.textContent = s.topCraft;

    const ringC = 2 * Math.PI * 46;
    const pct = Math.min(100, Math.round((s.todayMinutes / dailyGoal) * 100));
    el.ring.style.strokeDasharray = `${ringC}`;
    el.ring.style.strokeDashoffset = `${ringC * (1 - pct / 100)}`;
    el.ringPct.textContent = `${pct}%`;
    el.todayBig.textContent = `${formatMinutes(s.todayMinutes)} of ${formatMinutes(dailyGoal)}`;
    el.cheer.textContent =
      pct >= 100 ? "Daily goal fulfilled — well done!" :
      pct >= 50 ? "Past halfway — your rhythm is glowing nicely." :
      s.todayMinutes > 0 ? "A calm start sets the tone for the whole day." :
      "Every quiet minute counts toward your rhythm.";

    const maxDay = Math.max(25, ...s.last7.map((d) => d.minutes));
    el.weekTotal.textContent = `${formatMinutes(s.last7.reduce((a, d) => a + d.minutes, 0))} total`;
    el.weekBars.innerHTML = s.last7.map((d) => `
      <div class="bar-col" title="${d.key}: ${d.minutes} min">
        <span class="bar-val">${d.minutes > 0 ? d.minutes : ""}</span>
        <div class="bar-track"><div class="bar-fill" style="height:${Math.round((d.minutes / maxDay) * 100)}%"></div></div>
        <span class="bar-day">${d.label}</span>
      </div>`).join("");

    const crafts = Object.entries(s.byCraft).sort((a, b) => b[1] - a[1]);
    el.craftBars.innerHTML = crafts.length === 0
      ? `<div class="empty-state">Complete a focus block to see your craft balance.</div>`
      : crafts.map(([craft, mins]) => {
        const p = Math.max(4, Math.round((mins / s.totalMinutes) * 100));
        return `<div class="craft-row">
            <div class="craft-row-top"><span>${escapeHtml(craft)}</span><span>${formatMinutes(mins)} · ${p}%</span></div>
            <div class="craft-row-track"><div class="craft-row-fill" style="width:${p}%"></div></div>
          </div>`;
      }).join("");

    el.heatmap.innerHTML = s.last28.map((d) => {
      const lvl = d.minutes >= 90 ? "l4" : d.minutes >= 50 ? "l3" : d.minutes >= 25 ? "l2" : d.minutes > 0 ? "l1" : "";
      return `<div class="heat-cell ${lvl}" title="${d.key}: ${d.minutes} min"></div>`;
    }).join("");

    renderJournal();
  }

  function renderJournal() {
    const sessions = storage.getSessions().slice(0, 40);
    const total = storage.getSessions().length;
    el.journalCount.textContent = `${total} ${total === 1 ? "entry" : "entries"}`;
    if (sessions.length === 0) {
      el.journal.innerHTML = `<div class="empty-state">Finish a focus block and leave a short note — it'll appear here.</div>`;
      return;
    }
    el.journal.innerHTML = sessions.map((s) => {
      const d = new Date(s.timestamp);
      const date = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      return `<article class="journal-entry">
        <div class="journal-meta">
          <span class="journal-date">${date} · ${time}</span>
          <span class="journal-mins">${s.minutes}m ${escapeHtml(s.craft)}</span>
          ${s.mood ? `<span class="journal-mood">${MOODS[s.mood] || ""}</span>` : ""}
          <button class="icon-mini danger" data-del-session="${escapeHtml(s.id)}" title="Delete entry" aria-label="Delete entry">×</button>
        </div>
        <p class="journal-intent">${escapeHtml(s.intention)}</p>
        ${s.note ? `<p class="journal-note">${escapeHtml(s.note)}</p>` : ""}
      </article>`;
    }).join("");
  }

  el.journal.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-del-session]");
    if (!b) return;
    const ok = await confirm({ title: "Delete this journal entry?", message: "Its minutes will also be removed from your stats.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    storage.deleteSession(b.dataset.delSession);
    refreshAll();
  });

  function syncGoal() {
    el.goalSelector.querySelectorAll(".dur-chip").forEach((b) => b.classList.toggle("active", Number(b.dataset.goal) === dailyGoal));
  }
  el.goalSelector.addEventListener("click", (e) => {
    const b = e.target.closest(".dur-chip");
    if (!b) return;
    dailyGoal = Number(b.dataset.goal);
    storage.setDailyGoal(dailyGoal);
    syncGoal();
    refreshAll();
    toast(`Daily goal set to ${formatMinutes(dailyGoal)}`);
  });

  el.clearBtn.addEventListener("click", async () => {
    const count = storage.getSessions().length;
    if (count === 0) { toast("Nothing to reset yet"); return; }
    const ok = await confirm({
      title: "Reset all focus history?",
      message: `This deletes ${count} sessions, their journal notes and your streak. Tip: use Export first to keep a backup.`,
      confirmLabel: "Delete history",
      danger: true,
    });
    if (!ok) return;
    storage.clearSessions();
    refreshAll();
    toast("Focus history reset");
  });

  el.exportBtn.addEventListener("click", async () => {
    const json = storage.exportAll();
    if (native?.exportData) {
      const file = await native.exportData(json);
      if (file) toast("Full backup saved (sessions, decks, music & settings)");
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    a.download = `shiori-backup-${storage.dateKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  el.importBtn.addEventListener("click", async () => {
    if (!native?.importData) { toast("Import needs the desktop app"); return; }
    const json = await native.importData();
    if (!json) return;
    const ok = await confirm({
      title: "Restore full Shiori backup?",
      message: "This replaces ALL local data: focus sessions, journal, flashcard decks, music library and settings.\n\nTo add flashcard decks without replacing anything, use Recall → Import Deck.",
      confirmLabel: "Restore backup",
      danger: true,
    });
    if (!ok) return;
    try {
      storage.importAll(json);
      toast("Full backup restored — reloading…");
      setTimeout(() => location.reload(), 700);
    } catch (err) {
      toast(err.message || "That file couldn't be imported");
    }
  });

  function refreshAll() {
    refreshStrip();
    if (state.activeView === "rhythm") renderInsights();
  }

  bus.on("session:saved", refreshAll);
  bus.on("view:change", (v) => { if (v === "rhythm") renderInsights(); });
  bus.on("zen:open", (w) => { if (w === "stats") refreshStrip(); });

  // Roll over at midnight so "today" stays correct
  let dayKey = storage.dateKey();
  setInterval(() => {
    const k = storage.dateKey();
    if (k !== dayKey) { dayKey = k; refreshAll(); }
  }, 60000);

  bus.on("goal:change", (mins) => {
    dailyGoal = Number(mins) || 120;
    syncGoal();
    refreshAll();
  });

  syncGoal();
  refreshStrip();

  return { refreshAll };
})();
