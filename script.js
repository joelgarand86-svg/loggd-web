// Scroll-morphing floating navigation bar (no reload flash/bounce)
const nav = document.getElementById("nav");
if (nav) {
  const navKey = `navScrolled:${location.pathname}`;
  const saveNavState = (scrolled) => {
    try {
      if (scrolled) {
        sessionStorage.setItem(navKey, String(Date.now()));
      } else {
        sessionStorage.removeItem(navKey);
      }
    } catch {}
  };

  const onScroll = () => {
    const scrolled = window.scrollY > 32;
    if (nav.dataset.restored === "1" && !scrolled) return;
    if (scrolled) delete nav.dataset.restored;
    nav.classList.toggle("scrolled", scrolled);
    saveNavState(scrolled);
  };

  const enableNavTransition = () => {
    if (nav.classList.contains("nav-ready")) return;
    delete nav.dataset.restored;
    onScroll();
    void nav.offsetWidth;
    nav.classList.add("nav-ready");
  };

  const scrollKeys = new Set([
    "ArrowUp",
    "ArrowDown",
    "PageUp",
    "PageDown",
    "Home",
    "End",
    " ",
  ]);
  const onScrollKey = (e) => {
    if (!scrollKeys.has(e.key)) return;
    window.removeEventListener("keydown", onScrollKey);
    enableNavTransition();
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pagehide", () => saveNavState(window.scrollY > 32));
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      nav.classList.remove("nav-ready");
      delete nav.dataset.restored;
      onScroll();
      return;
    }
    if (nav.dataset.restored === "1") {
      setTimeout(() => {
        if (nav.dataset.restored === "1") {
          delete nav.dataset.restored;
          onScroll();
        }
      }, 350);
    }
  });

  window.addEventListener("wheel", enableNavTransition, { passive: true, once: true });
  window.addEventListener("touchmove", enableNavTransition, { passive: true, once: true });
  window.addEventListener("pointerdown", enableNavTransition, { passive: true, once: true });
  window.addEventListener("keydown", onScrollKey, { passive: true });
}

// Smooth in-page navigation WITHOUT changing the URL hash (#plus, #faq, etc.)
const prefersNoReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: no-preference)"
).matches;

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const id = link.getAttribute("href").slice(1);
    if (!id) return;
    if (id === "top") {
      e.preventDefault();
      if (nav) nav.classList.add("nav-ready");
      window.scrollTo({
        top: 0,
        behavior: prefersNoReducedMotion ? "smooth" : "auto",
      });
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (nav) nav.classList.add("nav-ready");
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

// Subtle haptic feedback where browser supports navigator.vibrate (Android)
const triggerHaptic = () => {
  if (typeof navigator.vibrate === "function") {
    navigator.vibrate(6);
  }
};

// Physical Sticky Card Stack — cards scale & dim behind incoming card + haptic on each transition
const stackCards = Array.from(document.querySelectorAll(".stack-card"));
if (stackCards.length > 0 && prefersNoReducedMotion) {
  let activeFront = 0;
  let stackTicking = false;

  const updateStack = () => {
    stackTicking = false;
    const rects = stackCards.map((c) => c.getBoundingClientRect());
    let frontIdx = 0;

    for (let i = 0; i < stackCards.length; i++) {
      // Determine how much the next card(s) have covered this card
      let overlapSum = 0;
      for (let j = i + 1; j < stackCards.length; j++) {
        const dist = rects[j].top - rects[i].top;
        const span = Math.max(220, rects[i].height * 0.72);
        const progress = Math.max(0, Math.min(1, 1 - dist / span));
        overlapSum += progress;
      }

      const scale = Math.max(0.86, 1 - overlapSum * 0.048);
      stackCards[i].style.setProperty("--stack-scale", scale.toFixed(4));

      // Card is considered frontmost once it arrives near its sticky top
      if (rects[i].top <= 160 + i * 16) {
        frontIdx = i;
      }
    }

    if (frontIdx !== activeFront) {
      activeFront = frontIdx;
      triggerHaptic();
    }
  };

  const requestStackUpdate = () => {
    if (!stackTicking) {
      stackTicking = true;
      requestAnimationFrame(updateStack);
    }
  };

  window.addEventListener("scroll", requestStackUpdate, { passive: true });
  window.addEventListener("touchmove", requestStackUpdate, { passive: true });
  updateStack();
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
  const waitlistCard = document.querySelector(".waitlist-card");
  if (heroCopy) {
    heroCopy.classList.add("anim-copy");
    heroCopy.style.setProperty("--d", "40ms");
    requestAnimationFrame(() => heroCopy.classList.add("is-in"));
  }
  if (waitlistCard) {
    waitlistCard.classList.add("anim-stage");
    waitlistCard.style.setProperty("--d", "140ms");
    requestAnimationFrame(() => waitlistCard.classList.add("is-in"));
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

// Trailing cursor / finger spotlight on ALL large cards (.motion-card)
// On iPhone: brief hold (120ms) or horizontal drag locks page scroll so you can glide freely in 360°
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

    // iPhone / Touch: brief hold or horizontal move locks vertical scroll for 360° spotlight motion
    let touchLocked = false;
    let holdTimer = 0;
    let startX = 0;
    let startY = 0;

    card.addEventListener(
      "touchstart",
      (e) => {
        if (e.target.closest("a, button, summary, input, label, form")) return;
        const t = e.touches[0];
        if (!t) return;
        startX = t.clientX;
        startY = t.clientY;
        touchLocked = false;
        startAt(t.clientX, t.clientY);
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          touchLocked = true;
          triggerHaptic();
        }, 120);
      },
      { passive: true }
    );

    card.addEventListener(
      "touchmove",
      (e) => {
        const t = e.touches[0];
        if (!t) return;
        const dx = Math.abs(t.clientX - startX);
        const dy = Math.abs(t.clientY - startY);

        if (!touchLocked) {
          if (dx > 8 && dx > dy) {
            // Horizontal drag enters locked motion mode immediately
            clearTimeout(holdTimer);
            touchLocked = true;
            triggerHaptic();
          } else if (dy > 10) {
            // Quick vertical swipe = normal page scroll
            clearTimeout(holdTimer);
          }
        }

        if (touchLocked) {
          e.preventDefault();
        }
        moveTo(t.clientX, t.clientY);
      },
      { passive: false }
    );

    const endTouch = () => {
      clearTimeout(holdTimer);
      touchLocked = false;
      endSoon(450);
    };

    card.addEventListener("touchend", endTouch, { passive: true });
    card.addEventListener("touchcancel", endTouch, { passive: true });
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

// Launch Waitlist Form (via Web3Forms)
const waitlistForm = document.getElementById("waitlist-form");
const waitlistEmail = document.getElementById("waitlist-email");
const waitlistStatus = document.getElementById("waitlist-status");

if (waitlistForm && waitlistEmail && waitlistStatus) {
  const submitBtn = waitlistForm.querySelector('button[type="submit"]');

  waitlistForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = waitlistEmail.value.trim();

    if (!email || !waitlistEmail.checkValidity()) {
      waitlistStatus.textContent = "Bitte gib eine gültige E-Mail-Adresse ein.";
      waitlistStatus.classList.add("is-error");
      waitlistEmail.focus();
      return;
    }

    waitlistStatus.classList.remove("is-error");
    waitlistStatus.textContent = "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Wird eingetragen …";
    }
    triggerHaptic();

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: "46b15771-ef5c-4485-8480-699507a6f138",
          subject: "loggd.de — Neue Start-Benachrichtigung",
          from_name: "loggd.de",
          email,
          message: `Neue Wartelisten-Anmeldung auf loggd.de: ${email}`,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "request failed");
      }

      waitlistForm.reset();
      waitlistStatus.textContent =
        "Eingetragen! Du bekommst eine Mail, sobald loggd im App Store ist.";
      triggerHaptic();
    } catch {
      waitlistStatus.textContent =
        "Hat gerade nicht geklappt. Schreib sonst kurz an support@loggd.de.";
      waitlistStatus.classList.add("is-error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Benachrichtigen";
      }
    }
  });
}
