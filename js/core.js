// Shared helpers used by every Shiori module: event bus, shared state,
// toast, HTML escaping and in-app confirm / prompt dialogs.
window.Shiori = (() => {
  const handlers = {};
  const bus = {
    on(evt, fn) { (handlers[evt] ||= []).push(fn); },
    emit(evt, payload) { (handlers[evt] || []).forEach((fn) => { try { fn(payload); } catch (e) { console.error(e); } }); },
  };

  // State several modules read
  const state = {
    activeView: "sanctuary",
    sceneIdx: 0,
    zen: false,
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[m]));
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  function formatTime(secs) {
    secs = Math.max(0, Math.floor(secs || 0));
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function formatMinutes(mins) {
    return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  }

  // ---- Dialog (confirm / prompt) -----------------------------------------
  let dialogResolve = null;
  function openDialog({ title, message = "", confirmLabel = "OK", cancelLabel = "Cancel", danger = false, input = null }) {
    const overlay = $("dialog-modal");
    $("dialog-title").textContent = title;
    $("dialog-message").textContent = message;
    $("dialog-message").classList.toggle("hidden", !message);
    const field = $("dialog-input");
    field.classList.toggle("hidden", !input);
    if (input) {
      field.value = input.value || "";
      field.placeholder = input.placeholder || "";
      field.maxLength = input.maxLength || 60;
    }
    const ok = $("dialog-ok");
    ok.textContent = confirmLabel;
    ok.classList.toggle("danger", danger);
    $("dialog-cancel").textContent = cancelLabel;
    overlay.classList.remove("hidden");
    bus.emit("modal:change");
    setTimeout(() => (input ? field : ok).focus(), 30);
    return new Promise((resolve) => { dialogResolve = resolve; });
  }

  function closeDialog(result) {
    $("dialog-modal").classList.add("hidden");
    bus.emit("modal:change");
    const r = dialogResolve;
    dialogResolve = null;
    r?.(result);
  }

  function isDialogOpen() { return !$("dialog-modal").classList.contains("hidden"); }

  document.addEventListener("DOMContentLoaded", () => {
    $("dialog-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const field = $("dialog-input");
      closeDialog(field.classList.contains("hidden") ? true : field.value.trim());
    });
    $("dialog-cancel").addEventListener("click", () => closeDialog(null));
    $("dialog-modal").addEventListener("click", (e) => { if (e.target.id === "dialog-modal") closeDialog(null); });
  });

  const confirm = (opts) => openDialog(opts).then((r) => r === true);
  const prompt = (opts) => openDialog({ ...opts, input: { value: opts.value, placeholder: opts.placeholder, maxLength: opts.maxLength } })
    .then((r) => (typeof r === "string" && r.length > 0 ? r : null));

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  return {
    bus, state, $, escapeHtml, toast, formatTime, formatMinutes,
    confirm, prompt, closeDialog, isDialogOpen,
    native: window.shioriNative || null,
    reducedMotion,
  };
})();
