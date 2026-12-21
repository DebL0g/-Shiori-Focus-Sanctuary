// Recall decks with spaced repetition. Each card is scheduled with an
// SM-2 style interval: Again = see it again today, Good = 1d → 3d → grows,
// Easy = jumps further ahead. "Mastered" means an interval of 3+ weeks.
window.ShioriRecall = (() => {
  const { bus, state, $, escapeHtml, toast, confirm, prompt, native } = window.Shiori;
  const storage = window.ShioriStorage;

  let decks = storage.getDecks();
  let activeDeckId = decks[0]?.id || null;
  let queue = []; // card ids still to review in this sitting
  let currentId = null;
  let flipped = false;
  let cram = false; // "practice anyway" mode when nothing is due

  const el = {
    deckList: $("deck-list"),
    deckCount: $("deck-count-label"),
    deckName: $("active-deck-name"),
    deckActions: $("deck-actions"),
    dueLabel: $("deck-due-label"),
    masteryLabel: $("deck-mastery-label"),
    masteryFill: $("deck-mastery-fill"),
    scene: $("flashcard-scene"),
    card: $("flashcard"),
    badge: $("card-index-badge"),
    front: $("card-front-text"),
    back: $("card-back-text"),
    rateRow: $("recall-controls"),
    rateBtns: document.querySelectorAll(".rate-btn"),
    caughtUp: $("recall-caught-up"),
    caughtUpText: $("recall-caught-up-text"),
    cramBtn: $("recall-cram-btn"),
    addForm: $("add-card-form"),
    addFront: $("card-front-input"),
    addBack: $("card-back-input"),
    shuffleBtn: $("shuffle-deck-btn"),
    newDeckBtn: $("new-deck-btn"),
    importDecksBtn: $("import-decks-btn"),
    exportDecksBtn: $("export-decks-btn"),
    syncDecksBtn: $("sync-decks-btn"),
    deleteCardBtn: $("delete-card-btn"),
  };

  const activeDeck = () => decks.find((d) => d.id === activeDeckId) || decks[0] || null;
  const save = () => storage.saveDecks(decks);

  function buildQueue() {
    const deck = activeDeck();
    if (!deck) { queue = []; currentId = null; return; }
    const due = deck.cards.filter((c) => cram || storage.isDue(c));
    // Review cards first (oldest due first), then new cards
    due.sort((a, b) => {
      if (storage.isNew(a) !== storage.isNew(b)) return storage.isNew(a) ? 1 : -1;
      return (a.due || "").localeCompare(b.due || "");
    });
    queue = due.map((c) => c.id);
    currentId = queue[0] || null;
    flipped = false;
  }

  function nextDueText(deck) {
    const future = deck.cards.filter((c) => c.due && !storage.isDue(c)).map((c) => c.due).sort();
    if (!future.length) return "Add a few cards to begin.";
    const days = storage.daysBetween(storage.dateKey(), future[0]);
    return `Next card is due ${days <= 1 ? "tomorrow" : `in ${days} days`}.`;
  }

  function render() {
    el.deckCount.textContent = `${decks.length} ${decks.length === 1 ? "deck" : "decks"}`;
    el.deckList.innerHTML = "";
    decks.forEach((d) => {
      const dueCount = d.cards.filter((c) => storage.isDue(c)).length;
      const row = document.createElement("div");
      row.className = "deck-item" + (d.id === activeDeckId ? " active" : "");
      row.innerHTML = `
        <button type="button" class="deck-pick" data-deck="${escapeHtml(d.id)}">
          <strong>${escapeHtml(d.name)}</strong>
          <small>${d.cards.length} cards${dueCount ? ` · <em>${dueCount} due</em>` : ""}</small>
        </button>
        <span class="deck-item-actions">
          <button type="button" class="icon-mini" data-rename="${escapeHtml(d.id)}" title="Rename deck" aria-label="Rename ${escapeHtml(d.name)}">✎</button>
          <button type="button" class="icon-mini danger" data-delete="${escapeHtml(d.id)}" title="Delete deck" aria-label="Delete ${escapeHtml(d.name)}">×</button>
        </span>`;
      el.deckList.appendChild(row);
    });

    const deck = activeDeck();
    if (!deck) {
      el.deckName.textContent = "No decks yet";
      el.dueLabel.textContent = "Create a deck to start";
      el.masteryLabel.textContent = "";
      el.masteryFill.style.width = "0%";
      showCaughtUp("Create your first deck with “+ New Deck”.", false);
      return;
    }

    const mastered = deck.cards.filter(storage.isMastered).length;
    const total = deck.cards.length;
    const newCount = deck.cards.filter(storage.isNew).length;
    const reviewDue = deck.cards.filter((c) => !storage.isNew(c) && storage.isDue(c)).length;
    el.deckName.textContent = deck.name;
    el.dueLabel.textContent = cram ? "Practice round · not scheduled" : `${reviewDue} to review · ${newCount} new`;
    el.masteryLabel.textContent = `${mastered} / ${total} mastered`;
    el.masteryFill.style.width = total ? `${Math.round((mastered / total) * 100)}%` : "0%";

    const card = deck.cards.find((c) => c.id === currentId);
    if (!card) {
      showCaughtUp(total === 0 ? "This deck is empty — add a card on the left." : `All caught up ✿ ${nextDueText(deck)}`, total > 0);
      return;
    }
    el.caughtUp.classList.add("hidden");
    el.scene.classList.remove("hidden");
    el.rateRow.classList.remove("hidden");
    el.card.classList.toggle("flipped", flipped);
    const status = storage.isNew(card) ? "NEW" : storage.isMastered(card) ? "MASTERED" : `EVERY ${card.interval}D`;
    el.badge.textContent = `${queue.length} LEFT · ${status}`;
    el.front.textContent = card.front;
    el.back.textContent = card.back;
    el.rateBtns.forEach((b) => { b.disabled = !flipped; });
    el.rateRow.classList.toggle("locked", !flipped);
  }

  function showCaughtUp(text, canCram) {
    el.scene.classList.add("hidden");
    el.rateRow.classList.add("hidden");
    el.caughtUp.classList.remove("hidden");
    el.caughtUpText.textContent = text;
    el.cramBtn.classList.toggle("hidden", !canCram);
  }

  function flip() {
    if (!currentId) return;
    flipped = !flipped;
    el.card.classList.toggle("flipped", flipped);
    el.rateBtns.forEach((b) => { b.disabled = !flipped; });
    el.rateRow.classList.toggle("locked", !flipped);
  }

  function rate(rating) {
    if (!flipped || !currentId) return;
    const deck = activeDeck();
    const card = deck?.cards.find((c) => c.id === currentId);
    if (!card) return;
    if (!cram) {
      storage.scheduleCard(card, rating);
      save();
    }
    queue.shift();
    if (rating === "again") queue.push(card.id); // see it again before the sitting ends
    currentId = queue[0] || null;
    flipped = false;
    if (!currentId && cram) cram = false;
    render();
  }

  function selectDeck(id) {
    activeDeckId = id;
    cram = false;
    buildQueue();
    render();
  }

  // ---------------------------------------------------------------- events
  el.deckList.addEventListener("click", async (e) => {
    const pick = e.target.closest("[data-deck]");
    const ren = e.target.closest("[data-rename]");
    const del = e.target.closest("[data-delete]");
    if (pick) { selectDeck(pick.dataset.deck); return; }
    if (ren) {
      const deck = decks.find((d) => d.id === ren.dataset.rename);
      const name = await prompt({ title: "Rename deck", value: deck.name, confirmLabel: "Rename", maxLength: 48 });
      if (name) { deck.name = name; save(); render(); }
      return;
    }
    if (del) {
      const deck = decks.find((d) => d.id === del.dataset.delete);
      const ok = await confirm({
        title: `Delete “${deck.name}”?`,
        message: `Its ${deck.cards.length} cards and their review history will be removed. This can't be undone.`,
        confirmLabel: "Delete deck",
        danger: true,
      });
      if (!ok) return;
      decks = decks.filter((d) => d.id !== deck.id);
      save();
      if (activeDeckId === deck.id) activeDeckId = decks[0]?.id || null;
      buildQueue();
      render();
      toast("Deck deleted");
    }
  });

  el.scene.addEventListener("click", flip);
  el.scene.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); flip(); }
  });
  el.rateBtns.forEach((b) => b.addEventListener("click", () => rate(b.dataset.rate)));
  el.cramBtn.addEventListener("click", () => { cram = true; buildQueue(); render(); });

  el.shuffleBtn.addEventListener("click", () => {
    if (queue.length < 2) return;
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    currentId = queue[0];
    flipped = false;
    render();
    toast("Review order shuffled");
  });

  el.newDeckBtn.addEventListener("click", async () => {
    const name = await prompt({ title: "Create new deck", placeholder: "e.g. Japanese Poetry, Algorithms…", confirmLabel: "Create deck", maxLength: 48 });
    if (!name) return;
    const deck = { id: "deck_" + Date.now().toString(36), name, cards: [] };
    decks.push(deck);
    save();
    selectDeck(deck.id);
    toast(`Created deck “${name}”`);
  });

  function pickDeckFileFallback() {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,.csv,.tsv,.txt";
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f) { resolve(null); return; }
        const reader = new FileReader();
        reader.onload = () => resolve({ name: f.name, content: String(reader.result || "") });
        reader.onerror = () => resolve(null);
        reader.readAsText(f);
      };
      input.click();
    });
  }

  el.exportDecksBtn.addEventListener("click", async () => {
    if (!decks.length) { toast("No decks to export yet"); return; }
    const json = storage.exportDecks(decks);
    if (native?.exportDecks) {
      const file = await native.exportDecks(json);
      if (file) toast(`Exported ${decks.length} ${decks.length === 1 ? "deck" : "decks"} (flashcards only)`);
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    a.download = `shiori-decks-${storage.dateKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Exported ${decks.length} ${decks.length === 1 ? "deck" : "decks"}`);
  });

  el.importDecksBtn.addEventListener("click", async () => {
    const picked = native?.importDecks ? await native.importDecks() : await pickDeckFileFallback();
    if (!picked?.content) return;
    let incoming;
    try {
      incoming = storage.parseDeckImport(picked.content, picked.name);
    } catch (err) {
      toast(err.message || "Could not read flashcards from that file");
      return;
    }
    const totalCards = incoming.reduce((sum, d) => sum + d.cards.length, 0);
    const previewNames = incoming.slice(0, 4).map((d) => `• ${d.name} (${d.cards.length})`).join("\n")
      + (incoming.length > 4 ? `\n• …and ${incoming.length - 4} more` : "");
    const ok = await confirm({
      title: `Import ${totalCards} ${totalCards === 1 ? "card" : "cards"}?`,
      message: `${previewNames}\n\nDecks only — your existing decks, focus sessions, music and settings stay untouched. Matching deck names add new cards without duplicates.`,
      confirmLabel: "Import decks",
    });
    if (!ok) return;

    const res = storage.mergeImportedDecks(decks, incoming);
    decks = res.decks;
    save();
    if (res.firstImportedId) selectDeck(res.firstImportedId);
    else { buildQueue(); render(); }

    if (res.cardsAdded === 0) {
      toast("All cards from that file are already in your decks");
    } else {
      const parts = [];
      if (res.decksAdded) parts.push(`${res.decksAdded} new ${res.decksAdded === 1 ? "deck" : "decks"}`);
      if (res.decksUpdated) parts.push(`${res.decksUpdated} updated`);
      toast(`Imported ${res.cardsAdded} cards (${parts.join(", ")})`);
    }
  });

  async function syncLibraryFolder() {
    if (!native?.readLibraryDecks) {
      toast("Folder sync requires the desktop app");
      return { synced: false };
    }
    const res = await native.readLibraryDecks();
    if (!res?.files?.length) {
      toast("Your Flashcards folder is empty — drop .txt, .csv, .tsv or .json files inside it first");
      return { synced: false, empty: true };
    }
    let incoming = [];
    let skippedFiles = 0;
    for (const f of res.files) {
      try {
        incoming = incoming.concat(storage.parseDeckImport(f.content, f.name));
      } catch {
        skippedFiles += 1;
      }
    }
    if (!incoming.length) {
      toast("No readable flashcards found in your Flashcards folder");
      return { synced: false };
    }
    const merged = storage.mergeImportedDecks(decks, incoming);
    decks = merged.decks;
    save();
    if (merged.firstImportedId) selectDeck(merged.firstImportedId);
    else { buildQueue(); render(); }

    if (merged.cardsAdded === 0) {
      toast(`Flashcards folder is already up to date (${res.files.length} ${res.files.length === 1 ? "file" : "files"} checked)`);
    } else {
      const parts = [];
      if (merged.decksAdded) parts.push(`${merged.decksAdded} new ${merged.decksAdded === 1 ? "deck" : "decks"}`);
      if (merged.decksUpdated) parts.push(`${merged.decksUpdated} updated`);
      toast(`Synced ${merged.cardsAdded} cards from Flashcards folder (${parts.join(", ")})`);
    }
    return { synced: true, ...merged, skippedFiles };
  }

  if (el.syncDecksBtn && native?.readLibraryDecks) {
    el.syncDecksBtn.classList.remove("hidden");
    el.syncDecksBtn.addEventListener("click", syncLibraryFolder);
  }

  el.addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const deck = activeDeck();
    if (!deck) { toast("Create a deck first"); return; }
    const front = el.addFront.value.trim();
    const back = el.addBack.value.trim();
    if (!front || !back) return;
    const card = { id: "card_" + Date.now().toString(36), front, back, ...storage.newCardSchedule() };
    deck.cards.push(card);
    save();
    el.addFront.value = "";
    el.addBack.value = "";
    if (!queue.includes(card.id)) queue.push(card.id);
    if (!currentId) currentId = card.id;
    render();
    toast("Card added");
  });

  el.deleteCardBtn.addEventListener("click", async () => {
    const deck = activeDeck();
    const card = deck?.cards.find((c) => c.id === currentId);
    if (!card) return;
    const ok = await confirm({ title: "Delete this card?", message: `“${card.front}”`, confirmLabel: "Delete", danger: true });
    if (!ok) return;
    deck.cards = deck.cards.filter((c) => c.id !== card.id);
    save();
    queue = queue.filter((id) => id !== card.id);
    currentId = queue[0] || null;
    flipped = false;
    render();
  });

  bus.on("view:change", (v) => { if (v === "recall") { decks = storage.getDecks(); if (!queue.length) buildQueue(); render(); } });
  bus.on("data:imported", () => { decks = storage.getDecks(); activeDeckId = decks[0]?.id || null; buildQueue(); render(); });

  buildQueue();
  render();

  return {
    handleKey(e) {
      if (state.activeView !== "recall") return false;
      const k = e.key.toLowerCase();
      if (k === "f") { flip(); return true; }
      if (!flipped) return false;
      if (k === "1") { rate("again"); return true; }
      if (k === "2") { rate("good"); return true; }
      if (k === "3") { rate("easy"); return true; }
      return false;
    },
    syncLibraryFolder,
  };
})();
