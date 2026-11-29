// Scroll-morphing floating navigation bar
const nav = document.getElementById("nav");
if (nav) {
  const onScroll = () => {
    nav.classList.toggle("scrolled", window.scrollY > 32);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

// Smooth in-page navigation WITHOUT changing the URL hash (#plus, #faq, etc.)
const prefersNoReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: no-preference)"
).matches;

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const id = link.getAttribute("href").slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({
      behavior: prefersNoReducedMotion ? "smooth" : "auto",
      block: "start",
    });
  });
});

// Live zero-data timer (Privacy section)
const timerEl = document.getElementById("privacy-timer");
if (timerEl) {
  const startedAt = Date.now();
  const updateTimer = () => {
    const secs = Math.floor((Date.now() - startedAt) / 1000);
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    timerEl.textContent = `${mm}:${ss}`;
  };
  updateTimer();
  setInterval(updateTimer, 1000);
}

// Fallback scroll reveal for browsers without CSS scroll-driven animations
const supportsViewTimeline = CSS.supports(
  "(animation-timeline: view()) and (animation-range: entry)"
);

if (!supportsViewTimeline && prefersNoReducedMotion) {
  const revealEls = document.querySelectorAll(".reveal");
  revealEls.forEach((el) => el.classList.add("is-pending"));

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove("is-pending");
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );

  revealEls.forEach((el) => observer.observe(el));
}

// Mobile Haptic Feedback (iOS Safari native <input switch> Taptic Engine + Android vibrate)
const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
let triggerHaptic = () => {};

if (isTouchDevice) {
  const hapticLabel = document.createElement("label");
  hapticLabel.setAttribute("aria-hidden", "true");
  hapticLabel.style.cssText =
    "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;";
  const hapticInput = document.createElement("input");
  hapticInput.type = "checkbox";
  hapticInput.setAttribute("switch", "");
  hapticInput.tabIndex = -1;
  hapticLabel.appendChild(hapticInput);
  document.body.appendChild(hapticLabel);

  let lastHaptic = 0;
  triggerHaptic = () => {
    const now = performance.now();
    if (now - lastHaptic < 75) return;
    lastHaptic = now;
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(6);
    } else {
      hapticLabel.click();
    }
  };

  document
    .querySelectorAll(".tile, .dark-tile, .qa summary, .btn, .loggd-plus-pill")
    .forEach((el) => {
      el.addEventListener("click", triggerHaptic, { passive: true });
    });
}

// Trailing cursor / finger spotlight on ALL large cards (.motion-card) — Desktop + iPhone
if (prefersNoReducedMotion) {
  document.querySelectorAll(".motion-card").forEach((card) => {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;
    let active = false;

    const tick = () => {
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;
      card.style.setProperty("--mx", `${currentX.toFixed(1)}px`);
      card.style.setProperty("--my", `${currentY.toFixed(1)}px`);

      const settled =
        Math.abs(targetX - currentX) < 0.3 &&
        Math.abs(targetY - currentY) < 0.3;
      if (active || !settled) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startAt = (clientX, clientY) => {
      const rect = card.getBoundingClientRect();
      targetX = currentX = clientX - rect.left;
      targetY = currentY = clientY - rect.top;
      card.style.setProperty("--mx", `${currentX.toFixed(1)}px`);
      card.style.setProperty("--my", `${currentY.toFixed(1)}px`);
      active = true;
      card.classList.add("is-hovered");
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const moveTo = (clientX, clientY) => {
      const rect = card.getBoundingClientRect();
      targetX = clientX - rect.left;
      targetY = clientY - rect.top;
      if (!active) {
        active = true;
        card.classList.add("is-hovered");
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const end = () => {
      active = false;
      card.classList.remove("is-hovered");
    };

    // Mouse / trackpad
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") startAt(e.clientX, e.clientY);
    });
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") moveTo(e.clientX, e.clientY);
    });
    card.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") end();
    });

    // iPhone / Touch: follow finger across free card areas + trigger haptic
    let lastTouchStepX = 0;
    let lastTouchStepY = 0;

    card.addEventListener(
      "touchstart",
      (e) => {
        const t = e.touches[0];
        if (!t) return;
        startAt(t.clientX, t.clientY);
        lastTouchStepX = t.clientX;
        lastTouchStepY = t.clientY;
        triggerHaptic();
      },
      { passive: true }
    );

    card.addEventListener(
      "touchmove",
      (e) => {
        const t = e.touches[0];
        if (!t) return;
        moveTo(t.clientX, t.clientY);
        const dist = Math.hypot(
          t.clientX - lastTouchStepX,
          t.clientY - lastTouchStepY
        );
        if (dist > 44) {
          lastTouchStepX = t.clientX;
          lastTouchStepY = t.clientY;
          triggerHaptic();
        }
      },
      { passive: true }
    );

    card.addEventListener("touchend", end, { passive: true });
    card.addEventListener("touchcancel", end, { passive: true });
  });
}

// 3D micro-tilt + local sheen on ALL small cards (.tile & .dark-tile) — Desktop mouse
if (
  window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
  prefersNoReducedMotion
) {
  document.querySelectorAll(".tile, .dark-tile").forEach((tile) => {
    tile.addEventListener("pointermove", (e) => {
      const rect = tile.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const px = x / rect.width - 0.5;
      const py = y / rect.height - 0.5;
      const rx = (-py * 7).toFixed(2);
      const ry = (px * 7).toFixed(2);

      tile.style.setProperty("--tx", `${x.toFixed(1)}px`);
      tile.style.setProperty("--ty", `${y.toFixed(1)}px`);
      tile.style.setProperty("--rx", `${rx}deg`);
      tile.style.setProperty("--ry", `${ry}deg`);
    });

    tile.addEventListener("pointerleave", () => {
      tile.style.setProperty("--rx", "0deg");
      tile.style.setProperty("--ry", "0deg");
    });
  });
}
