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
    .querySelectorAll(
      ".tile, .dark-tile, .qa summary, .btn, .loggd-plus-pill, .showcase-dot"
    )
    .forEach((el) => {
      el.addEventListener("click", triggerHaptic, { passive: true });
    });
}

// Sticky Stacked iPhone Showcase — scrolls forward & seamlessly back up
const showcase = document.getElementById("showcase");
if (showcase) {
  const copies = Array.from(showcase.querySelectorAll(".showcase-copy"));
  const screens = Array.from(showcase.querySelectorAll(".phone-screen"));
  const dots = Array.from(showcase.querySelectorAll(".showcase-dot"));
  const numEl = document.getElementById("showcase-num");
  const total = copies.length;
  let activeStep = 0;

  const setStep = (idx) => {
    const clamped = Math.max(0, Math.min(total - 1, idx));
    if (clamped === activeStep) return;
    activeStep = clamped;
    if (numEl) numEl.textContent = `0${clamped + 1} / 0${total}`;

    const applyState = (list) => {
      list.forEach((el, i) => {
        el.classList.toggle("is-active", i === clamped);
        el.classList.toggle("is-prev", i < clamped);
        el.classList.toggle("is-next", i > clamped);
      });
    };

    applyState(copies);
    applyState(screens);
    dots.forEach((d, i) => d.classList.toggle("is-active", i === clamped));
  };

  // Allow clicking step dots to jump straight to that step
  dots.forEach((dot, i) => {
    dot.addEventListener("click", () => {
      const top = showcase.offsetTop;
      const scrollable = Math.max(1, showcase.offsetHeight - window.innerHeight);
      const targetY = top + (i / (total - 1)) * scrollable;
      window.scrollTo({
        top: targetY,
        behavior: prefersNoReducedMotion ? "smooth" : "auto",
      });
    });
  });

  let scrollTicking = false;
  const updateShowcase = () => {
    scrollTicking = false;
    const rect = showcase.getBoundingClientRect();
    const scrollable = Math.max(1, showcase.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
    const step = Math.min(total - 1, Math.floor(progress * total));
    setStep(step);
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateShowcase);
      }
    },
    { passive: true }
  );
  updateShowcase();
}

// Choreographed Staggered Scroll Animations (Hero, Bentos, Privacy, FAQ)
if (prefersNoReducedMotion) {
  document.documentElement.classList.add("anim-ready");

  const observeGroup = (elements, rootMargin = "0px 0px -8% 0px") => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          el.classList.add("is-in");
          if (el.classList.contains("anim-tile")) {
            const delayMs = parseInt(el.style.getPropertyValue("--d") || "0", 10);
            setTimeout(() => el.classList.add("is-settled"), delayMs + 760);
          }
          io.unobserve(el);
        }
      },
      { threshold: 0.08, rootMargin }
    );
    elements.forEach((el) => io.observe(el));
  };

  // Hero entrance
  const heroCopy = document.querySelector(".hero-grid > div:first-child");
  const heroCard = document.querySelector(".hero-card");
  if (heroCopy) {
    heroCopy.classList.add("anim-copy");
    heroCopy.style.setProperty("--d", "40ms");
    requestAnimationFrame(() => heroCopy.classList.add("is-in"));
  }
  if (heroCard) {
    heroCard.classList.add("anim-stage");
    heroCard.style.setProperty("--d", "160ms");
    requestAnimationFrame(() => heroCard.classList.add("is-in"));
  }

  // Privacy, Closing & Bento headers
  const blockEls = [];
  document
    .querySelectorAll(".privacy-grid > div, .closing > .wrap, .bento-head, .plus-head")
    .forEach((el, idx) => {
      el.classList.add(el.classList.contains("stat-card") ? "anim-stage" : "anim-copy");
      el.style.setProperty("--d", `${(idx % 2) * 120}ms`);
      blockEls.push(el);
    });
  observeGroup(blockEls);

  // Small feature tiles cascade in one by one
  document.querySelectorAll(".tile-grid, .dark-tiles").forEach((grid) => {
    const tiles = Array.from(grid.querySelectorAll(".tile, .dark-tile"));
    tiles.forEach((tile, i) => {
      tile.classList.add("anim-tile");
      tile.style.setProperty("--d", `${i * 75}ms`);
    });
    observeGroup(tiles, "0px 0px -5% 0px");
  });

  // FAQ rows stagger in
  const faqRows = Array.from(document.querySelectorAll(".faq-list .qa"));
  faqRows.forEach((row, i) => {
    row.classList.add("anim-row");
    row.style.setProperty("--d", `${i * 65}ms`);
  });
  observeGroup(faqRows, "0px 0px -5% 0px");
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
    let hideTimer = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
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
      clearTimeout(hideTimer);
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
      clearTimeout(hideTimer);
      const rect = card.getBoundingClientRect();
      targetX = clientX - rect.left;
      targetY = clientY - rect.top;
      if (!active) {
        active = true;
        card.classList.add("is-hovered");
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const endSoon = (delay = 0) => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        active = false;
        card.classList.remove("is-hovered");
      }, delay);
    };

    // Mouse / trackpad
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") startAt(e.clientX, e.clientY);
    });
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") moveTo(e.clientX, e.clientY);
    });
    card.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") endSoon(0);
    });

    // iPhone / Touch: visible chrome glow follows finger + fades smoothly after lift
    card.addEventListener(
      "touchstart",
      (e) => {
        const t = e.touches[0];
        if (!t) return;
        startAt(t.clientX, t.clientY);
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
      },
      { passive: true }
    );

    card.addEventListener("touchend", () => endSoon(550), { passive: true });
    card.addEventListener("touchcancel", () => endSoon(550), { passive: true });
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
