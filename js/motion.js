// Shiori Tactile Motion Engine
// Implements: Toggle-to-Squash, Magnetic Buttons, Skeleton Handoff,
// Tab Pill Glide, Origin-Aware Menu, and Velocity Tilt.
window.ShioriMotion = (() => {
  // Respect the OS "reduce motion" setting: no tilt / magnetic pull
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  // ========================================================================
  // 1. TAB PILL GLIDE
  // ========================================================================
  const glideGroups = new Set();

  function positionGlidePill(group) {
    const pill = group.querySelector(":scope > .glide-pill");
    const active = group.querySelector(".active");
    if (!pill || !active) return;
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.height = `${active.offsetHeight}px`;
    pill.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
    pill.style.opacity = "1";
  }

  function initGlideGroup(group) {
    if (!group || glideGroups.has(group)) return;
    group.classList.add("glide-group");
    let pill = group.querySelector(":scope > .glide-pill");
    if (!pill) {
      pill = document.createElement("span");
      pill.className = "glide-pill";
      pill.setAttribute("aria-hidden", "true");
      group.prepend(pill);
    }
    glideGroups.add(group);
    requestAnimationFrame(() => positionGlidePill(group));
  }

  function refreshGlides() {
    glideGroups.forEach((g) => positionGlidePill(g));
  }

  window.addEventListener("resize", refreshGlides);

  // ========================================================================
  // 2. MAGNETIC BUTTONS
  // ========================================================================
  function bindMagnetic(el, strength = 0.24) {
    if (!el || el.dataset.magneticBound || reduce.matches) return;
    el.dataset.magneticBound = "1";

    el.addEventListener("pointerenter", () => {
      if (el.disabled) return;
      el.classList.add("is-magnet-active");
    });

    el.addEventListener("pointermove", (e) => {
      if (el.disabled) {
        if (el.style.transform) el.style.transform = "";
        return;
      }
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      const tx = Math.max(-9, Math.min(9, relX * strength));
      const ty = Math.max(-7, Math.min(7, relY * strength));
      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    });

    const reset = () => {
      el.classList.remove("is-magnet-active");
      el.style.transform = "";
    };
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointercancel", reset);
  }

  function initMagneticAll() {
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const str = Number(el.dataset.magnetic) || 0.24;
      bindMagnetic(el, str);
    });
  }

  // ========================================================================
  // 3. VELOCITY TILT (pointer speed -> 3D tilt with damped spring return)
  // ========================================================================
  function bindVelocityTilt(el, maxDeg = 8) {
    if (!el || el.dataset.tiltBound || reduce.matches) return;
    el.dataset.tiltBound = "1";

    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let targetRX = 0;
    let targetRY = 0;
    let curRX = 0;
    let curRY = 0;
    let rafId = null;

    function animate() {
      // Smooth spring lerp + natural decay of target back to 0 when cursor pauses
      targetRX *= 0.86;
      targetRY *= 0.86;
      curRX += (targetRX - curRX) * 0.22;
      curRY += (targetRY - curRY) * 0.22;

      if (Math.abs(curRX) < 0.03 && Math.abs(curRY) < 0.03 && Math.abs(targetRX) < 0.03 && Math.abs(targetRY) < 0.03) {
        el.style.transform = "";
        rafId = null;
        return;
      }

      el.style.transform = `perspective(950px) rotateX(${curRX.toFixed(2)}deg) rotateY(${curRY.toFixed(2)}deg)`;
      rafId = requestAnimationFrame(animate);
    }

    el.addEventListener("pointerenter", (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
    });

    el.addEventListener("pointermove", (e) => {
      const now = performance.now();
      const dt = Math.max(8, now - lastT);
      const vx = (e.clientX - lastX) / dt; // px/ms
      const vy = (e.clientY - lastY) / dt;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;

      targetRY = Math.max(-maxDeg, Math.min(maxDeg, vx * 5.2));
      targetRX = Math.max(-maxDeg, Math.min(maxDeg, -vy * 5.2));

      if (!rafId) rafId = requestAnimationFrame(animate);
    });

    el.addEventListener("pointerleave", () => {
      targetRX = 0;
      targetRY = 0;
      if (!rafId) rafId = requestAnimationFrame(animate);
    });
  }

  function initVelocityTiltAll() {
    document.querySelectorAll("[data-velocity-tilt]").forEach((el) => {
      const maxDeg = Number(el.dataset.velocityTilt) || 8;
      bindVelocityTilt(el, maxDeg);
    });
  }

  // ========================================================================
  // 4. TOGGLE TO SQUASH
  // ========================================================================
  function triggerSquash(el) {
    if (!el) return;
    el.classList.remove("squashing");
    // Force reflow so rapid re-toggles replay the squash spring
    void el.offsetWidth;
    el.classList.add("squashing");
    setTimeout(() => el.classList.remove("squashing"), 340);
  }

  // ========================================================================
  // 5. SKELETON HANDOFF
  // ========================================================================
  function handoffImage(shellEl, imgEl, nextSrc, altText) {
    if (!shellEl || !imgEl) return;
    shellEl.classList.add("is-loading");
    const pre = new Image();
    pre.src = nextSrc;
    const finish = () => {
      imgEl.src = nextSrc;
      if (altText) imgEl.alt = altText;
      requestAnimationFrame(() => {
        shellEl.classList.remove("is-loading");
      });
    };
    if (pre.decode) {
      pre.decode().then(finish).catch(finish);
    } else {
      pre.onload = finish;
      pre.onerror = finish;
    }
  }

  // ========================================================================
  // 6. ORIGIN-AWARE MENU
  // ========================================================================
  function createOriginMenu(menuEl) {
    let isOpen = false;

    function openAt(x, y) {
      menuEl.classList.remove("hidden");
      // Measure menu dimensions before placing
      const mw = menuEl.offsetWidth || 220;
      const mh = menuEl.offsetHeight || 240;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 12;

      const flipX = x + mw + pad > vw;
      const flipY = y + mh + pad > vh;

      const left = flipX ? Math.max(pad, x - mw) : Math.min(vw - mw - pad, Math.max(pad, x));
      const top = flipY ? Math.max(pad, y - mh) : Math.min(vh - mh - pad, Math.max(pad, y));

      const originX = flipX ? "right" : "left";
      const originY = flipY ? "bottom" : "top";

      menuEl.style.left = `${left}px`;
      menuEl.style.top = `${top}px`;
      menuEl.style.transformOrigin = `${originX} ${originY}`;

      requestAnimationFrame(() => {
        menuEl.classList.add("open");
      });
      isOpen = true;
    }

    function openFromAnchor(anchorEl) {
      const r = anchorEl.getBoundingClientRect();
      openAt(r.right, r.bottom + 8);
    }

    function close() {
      if (!isOpen) return;
      menuEl.classList.remove("open");
      isOpen = false;
      setTimeout(() => {
        if (!isOpen) menuEl.classList.add("hidden");
      }, 220);
    }

    document.addEventListener("pointerdown", (e) => {
      if (isOpen && !menuEl.contains(e.target)) {
        close();
      }
    });

    return { openAt, openFromAnchor, close, isOpen: () => isOpen };
  }

  function initAll() {
    initMagneticAll();
    initVelocityTiltAll();
    document.querySelectorAll("[data-glide]").forEach(initGlideGroup);
  }

  return {
    initAll,
    initGlideGroup,
    refreshGlides,
    bindMagnetic,
    bindVelocityTilt,
    triggerSquash,
    handoffImage,
    createOriginMenu,
  };
})();
