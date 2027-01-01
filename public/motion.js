/* ==========================================================================
   SIREE - Custom SVG Assets, Hero Side-Slider & Purposeful Motion Engine (v4)
   1. Horizontal Hero Side-Slider (Auto-timer + Manual Prev/Next/Dots/Swipe/Pause)
   2. Self-Drawing 4-Layer Siree Wave Logo & Cold-Chain Route Line-Art
   3. Animated Stroke-Dashoffset SVG Curve Charts + Interactive Tooltips
   4. Custom Wave Micro-Loader, Maritime Chat Icon & HITL Button Morph
   5. True prefers-reduced-motion: reduce compliance
   ========================================================================== */

(function () {
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hasFinePointer = () =>
    window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  // --------------------------------------------------------------------------
  // 1. HORIZONTAL HERO SIDE-SLIDER (Timer + Manual Controls + Swipe + Pause)
  // --------------------------------------------------------------------------
  const sliderInstances = new WeakMap();

  function initHeroSlider(rootEl, options = {}) {
    const shell = rootEl || document.getElementById('heroSliderShell');
    if (!shell) return null;
    if (sliderInstances.has(shell)) return sliderInstances.get(shell);

    const track = shell.querySelector('.hero-slider-track');
    const slides = Array.from(shell.querySelectorAll('.hero-slide'));
    const dots = Array.from(shell.querySelectorAll('[data-hero-slide-to]'));
    const progressFill = shell.querySelector('.hero-slider-progress-fill');

    if (!track || slides.length === 0) return null;

    const intervalMs = Number(options.intervalMs) || 6000;
    const state = {
      index: 0,
      total: slides.length,
      manualPaused: prefersReducedMotion(),
      hoverOrFocusPaused: false,
      viewHiddenPaused: false,
      tabHiddenPaused: Boolean(document.hidden),
      timerId: null,
      progressRafId: null,
      dragRafId: null,
      dragWidth: 1,
      pointerDown: false,
      pointerId: null,
      dragStartX: 0,
      dragDeltaX: 0,
      dragStartTime: 0,
      suppressClickUntil: 0,
      lastWheelAt: 0
    };

    const isEffectivelyPaused = () =>
      state.manualPaused ||
      state.hoverOrFocusPaused ||
      state.viewHiddenPaused ||
      state.tabHiddenPaused ||
      prefersReducedMotion();

    function syncProgressBar() {
      if (!progressFill) return;
      if (state.progressRafId) {
        cancelAnimationFrame(state.progressRafId);
        state.progressRafId = null;
      }
      progressFill.style.transition = 'none';
      progressFill.style.transform = 'scaleX(0)';
      if (isEffectivelyPaused()) {
        shell.classList.add('is-paused');
        return;
      }
      shell.classList.remove('is-paused');
      // Avoid synchronous offsetWidth reflow; schedule transform on next paint frame
      state.progressRafId = requestAnimationFrame(() => {
        state.progressRafId = requestAnimationFrame(() => {
          state.progressRafId = null;
          if (isEffectivelyPaused()) return;
          progressFill.style.transition = `transform ${intervalMs}ms linear`;
          progressFill.style.transform = 'scaleX(1)';
        });
      });
    }

    function renderSlide(animate = true) {
      if (!animate || prefersReducedMotion()) {
        track.style.transition = 'none';
      } else {
        track.style.transition = 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)';
      }
      track.style.transform = `translate3d(-${state.index * 100}%, 0, 0)`;

      slides.forEach((slide, idx) => {
        const active = idx === state.index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
      });

      dots.forEach((dot, idx) => {
        const active = idx === state.index;
        dot.classList.toggle('active', active);
        dot.setAttribute('aria-selected', String(active));
      });

      shell.dataset.activeSlide = String(state.index);
    }

    function clearTimer() {
      if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
      }
    }

    function restartTimer() {
      clearTimer();
      syncProgressBar();
      if (isEffectivelyPaused() || state.total <= 1) return;
      state.timerId = setInterval(() => {
        goTo(state.index + 1, false);
      }, intervalMs);
    }

    function goTo(nextIdx, resetTimer = true) {
      state.index = ((nextIdx % state.total) + state.total) % state.total;
      renderSlide(true);
      if (resetTimer) {
        restartTimer();
      } else {
        syncProgressBar();
      }
    }

    function togglePause() {
      state.manualPaused = !state.manualPaused;
      restartTimer();
    }

    function setVisible(isVisible) {
      const nextHidden = !isVisible;
      if (state.viewHiddenPaused === nextHidden) return;
      state.viewHiddenPaused = nextHidden;
      restartTimer();
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const target = Number(dot.dataset.heroSlideTo);
        if (!Number.isNaN(target)) goTo(target, true);
      });
    });

    shell.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(state.index - 1, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(state.index + 1, true);
      } else if (e.key === ' ' && e.target === shell) {
        e.preventDefault();
        togglePause();
      }
    });

    shell.addEventListener('mouseenter', () => {
      state.hoverOrFocusPaused = true;
      restartTimer();
    });
    shell.addEventListener('mouseleave', () => {
      state.hoverOrFocusPaused = false;
      restartTimer();
    });
    shell.addEventListener('focusin', () => {
      state.hoverOrFocusPaused = true;
      restartTimer();
    });
    shell.addEventListener('focusout', (e) => {
      if (!shell.contains(e.relatedTarget)) {
        state.hoverOrFocusPaused = false;
        restartTimer();
      }
    });

    // Direct-on-image horizontal drag, flick & touch swipe with pointer capture
    const viewport = shell.querySelector('.hero-slider-viewport') || shell;
    viewport.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      if (e.target.closest('button, a')) return;
      state.pointerDown = true;
      state.pointerId = e.pointerId;
      state.dragStartX = e.clientX;
      state.dragDeltaX = 0;
      state.dragWidth = viewport.clientWidth || 1;
      state.dragStartTime = Date.now();
      shell.classList.add('is-dragging');
      track.style.transition = 'none';
      clearTimer();
      try {
        viewport.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!state.pointerDown) return;
      state.dragDeltaX = e.clientX - state.dragStartX;
      if (!state.dragRafId) {
        state.dragRafId = requestAnimationFrame(() => {
          state.dragRafId = null;
          if (!state.pointerDown) return;
          const pctOffset = (state.dragDeltaX / state.dragWidth) * 100;
          track.style.transform = `translate3d(${-(state.index * 100) + pctOffset}%, 0, 0)`;
        });
      }
    });

    const finishDrag = () => {
      if (!state.pointerDown) return;
      state.pointerDown = false;
      if (state.dragRafId) {
        cancelAnimationFrame(state.dragRafId);
        state.dragRafId = null;
      }
      shell.classList.remove('is-dragging');
      if (state.pointerId !== null) {
        try {
          viewport.releasePointerCapture(state.pointerId);
        } catch (_) {}
        state.pointerId = null;
      }
      const width = state.dragWidth || 1;
      const elapsed = Date.now() - state.dragStartTime;
      const distanceThreshold = Math.max(40, width * 0.14);
      const isQuickFlick = Math.abs(state.dragDeltaX) >= 24 && elapsed < 260;

      if (Math.abs(state.dragDeltaX) > 10) {
        state.suppressClickUntil = Date.now() + 250;
      }
      if (state.dragDeltaX <= -distanceThreshold || (isQuickFlick && state.dragDeltaX < 0)) {
        goTo(state.index + 1, true);
      } else if (state.dragDeltaX >= distanceThreshold || (isQuickFlick && state.dragDeltaX > 0)) {
        goTo(state.index - 1, true);
      } else {
        renderSlide(true);
        restartTimer();
      }
      state.dragDeltaX = 0;
    };

    viewport.addEventListener('pointerup', finishDrag);
    viewport.addEventListener('pointercancel', finishDrag);
    viewport.addEventListener('click', (e) => {
      if (Date.now() < state.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // Horizontal trackpad / mouse-wheel swipe directly on hero image
    viewport.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 22) return;
        const now = Date.now();
        if (now - state.lastWheelAt < 480) return;
        e.preventDefault();
        state.lastWheelAt = now;
        if (e.deltaX > 0) goTo(state.index + 1, true);
        else goTo(state.index - 1, true);
      },
      { passive: false }
    );

    document.addEventListener('visibilitychange', () => {
      state.tabHiddenPaused = Boolean(document.hidden);
      restartTimer();
    });

    renderSlide(false);
    restartTimer();

    const api = { goTo, togglePause, setVisible, getIndex: () => state.index, isPaused: () => isEffectivelyPaused() };
    sliderInstances.set(shell, api);
    return api;
  }

  // --------------------------------------------------------------------------
  // 2. OFFICIAL SIREE BRAND LOGO MARKUP (assets/siree.png -> siree-logo.webp/.png)
  // --------------------------------------------------------------------------
  function getOfficialLogoMarkup(size = 34, tone = 'dark') {
    const toneClass = tone === 'light' ? ' siree-brand-logo--light' : '';
    return `
      <picture>
        <source srcset="./assets/siree-logo.webp" type="image/webp">
        <img class="siree-brand-logo${toneClass}" src="./assets/siree-logo.png" alt="" width="${size}" height="${size}" decoding="async">
      </picture>
    `;
  }

  // --------------------------------------------------------------------------
  // 3. CUSTOM MARITIME WAVE-CHAT ICON FOR "TANYA SIREE AI" (Zero AI Sparkle)
  // --------------------------------------------------------------------------
  function getMaritimeChatIconSvg(size = 20) {
    return `
      <svg class="siree-chat-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/>
        <path class="chat-wave-stroke" d="M7.8 12.2c1.2-1.4 2.4-1.4 3.6 0 1.2 1.4 2.4 1.4 3.6 0 .6-.7 1.1-1 1.7-1"/>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // 4. CUSTOM WAVE MICRO-LOADER SVG
  // --------------------------------------------------------------------------
  function getWaveMicroLoaderSvg(label = 'Memproses Agen AI...') {
    return `
      <span class="siree-wave-loader" role="status" aria-label="${label}">
        <svg width="36" height="18" viewBox="0 0 48 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path class="loader-track" d="M3 10C7 4 11 4 15 10C19 16 23 16 27 10C31 4 35 4 39 10C41.5 13.7 43.5 14 45 10" stroke="rgba(21,91,120,0.18)" stroke-width="2.6" stroke-linecap="round"/>
          <path class="loader-pulse" d="M3 10C7 4 11 4 15 10C19 16 23 16 27 10C31 4 35 4 39 10C41.5 13.7 43.5 14 45 10" stroke="#0F766E" stroke-width="2.6" stroke-linecap="round" pathLength="100"/>
        </svg>
        <span class="loader-label">${label}</span>
      </span>
    `;
  }

  // --------------------------------------------------------------------------
  // 5. SELF-DRAWING COLD-CHAIN ROUTE LINE-ART SVG (PPS Lampulo -> Dapur 05.00)
  // --------------------------------------------------------------------------
  function getColdChainFlowSvg() {
    return `
      <svg class="coldchain-flow-svg" viewBox="0 0 880 202" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram alur Cold-Chain dari PPS Kutaraja Lampulo hingga Dapur Mitra 05.00 WIB">
        <defs>
          <linearGradient id="sireeFlowGrad" x1="40" y1="120" x2="840" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#123B4A"/>
            <stop offset="48%" stop-color="#0F766E"/>
            <stop offset="100%" stop-color="#286B80"/>
          </linearGradient>
          <clipPath id="sireeFlowClip1"><circle cx="76" cy="38" r="30"/></clipPath>
          <clipPath id="sireeFlowClip2"><circle cx="294" cy="38" r="30"/></clipPath>
          <clipPath id="sireeFlowClip3"><circle cx="524" cy="38" r="30"/></clipPath>
          <clipPath id="sireeFlowClip4"><circle cx="804" cy="38" r="30"/></clipPath>
        </defs>

        <g class="flow-photos" aria-hidden="true">
          <image href="./assets/flow-lampulo.jpg" x="46" y="8" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#sireeFlowClip1)"/>
          <circle cx="76" cy="38" r="30" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="76" cy="38" r="31.5" stroke="#123B4A" stroke-opacity="0.28" stroke-width="1.5"/>

          <image href="./assets/flow-qc.jpg" x="264" y="8" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#sireeFlowClip2)"/>
          <circle cx="294" cy="38" r="30" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="294" cy="38" r="31.5" stroke="#0F766E" stroke-opacity="0.32" stroke-width="1.5"/>

          <image href="./assets/flow-reefer.jpg" x="494" y="8" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#sireeFlowClip3)"/>
          <circle cx="524" cy="38" r="30" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="524" cy="38" r="31.5" stroke="#155B78" stroke-opacity="0.32" stroke-width="1.5"/>

          <image href="./assets/flow-dapur.jpg" x="774" y="8" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#sireeFlowClip4)"/>
          <circle cx="804" cy="38" r="30" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="804" cy="38" r="31.5" stroke="#155B78" stroke-opacity="0.36" stroke-width="1.5"/>
        </g>

        <g class="flow-connectors" stroke="#C5D5D9" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 5">
          <path d="M76 72 V 107"/>
          <path d="M294 72 V 91"/>
          <path d="M524 72 V 117"/>
          <path d="M804 72 V 99"/>
        </g>

        <path class="flow-base-path" d="M76 120 C 178 120, 190 104, 294 104 C 398 104, 412 130, 524 130 C 636 130, 654 112, 804 112" stroke="#D6E0E3" stroke-width="2.5" stroke-linecap="round"/>
        <path class="flow-draw-path" d="M76 120 C 178 120, 190 104, 294 104 C 398 104, 412 130, 524 130 C 636 130, 654 112, 804 112" stroke="url(#sireeFlowGrad)" stroke-width="3" stroke-linecap="round" pathLength="100"/>

        <g class="flow-node" transform="translate(76, 120)">
          <circle r="11" fill="#FFFFFF" stroke="#123B4A" stroke-width="2.5"/>
          <circle r="4" fill="#0F766E"/>
          <text x="0" y="30" text-anchor="middle" class="flow-node-title">Hub Lampulo</text>
          <text x="0" y="46" text-anchor="middle" class="flow-node-meta">Inbound TPI</text>
        </g>

        <g class="flow-node" transform="translate(294, 104)">
          <circle r="11" fill="#FFFFFF" stroke="#0F766E" stroke-width="2.5"/>
          <circle r="4" fill="#0F766E"/>
          <text x="0" y="30" text-anchor="middle" class="flow-node-title">QC SNI &gt;= 7,0</text>
          <text x="0" y="46" text-anchor="middle" class="flow-node-meta">Fillet 100% Net Yield</text>
        </g>

        <g class="flow-node" transform="translate(524, 130)">
          <circle r="11" fill="#FFFFFF" stroke="#155B78" stroke-width="2.5"/>
          <circle r="4" fill="#155B78"/>
          <text x="0" y="30" text-anchor="middle" class="flow-node-title">Cold-Chain Reefer</text>
          <text x="0" y="46" text-anchor="middle" class="flow-node-meta">IQF -18,5°C / Chilled -1,2°C</text>
        </g>

        <g class="flow-node" transform="translate(804, 112)">
          <circle r="12" fill="#155B78" stroke="#DEEEF3" stroke-width="3"/>
          <path d="M-4 0.5 L-1 3.5 L4.5 -2.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="0" y="31" text-anchor="middle" class="flow-node-title">Dapur Mitra</text>
          <text x="0" y="47" text-anchor="middle" class="flow-node-meta">Tiba 05.00 WIB</text>
        </g>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // 5B. MORNING DELIVERY ROUTE MAP SVG (Cold-Chain View - Single Draw-In)
  // --------------------------------------------------------------------------
  function escapeSvgText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function trimRouteLabel(name, maxLen = 17) {
    const clean = String(name || '').replace(/^\d+\.\s*/, '').trim();
    return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}...` : clean;
  }

  function renderMorningRouteMapSvg(container, stops = []) {
    if (!container) return;
    const list = (Array.isArray(stops) ? stops : []).slice(0, 4);
    if (list.length === 0) {
      container.innerHTML = '';
      return;
    }

    const width = 560;
    const height = 114;
    const startX = 52;
    const endX = 508;
    const totalNodes = list.length + 1;
    const stepX = totalNodes > 1 ? (endX - startX) / (totalNodes - 1) : 0;

    const points = [{ x: startX, y: 48, title: 'Hub Lampulo', meta: '04.45 WIB', isHub: true }];
    list.forEach((stop, idx) => {
      const x = Math.round(startX + stepX * (idx + 1));
      const y = idx % 2 === 0 ? 34 : 58;
      const shortSlot = String(stop.slot || '05.30 WIB').split('·')[0].trim();
      points.push({
        x,
        y,
        title: trimRouteLabel(stop.name),
        meta: shortSlot,
        isHub: false,
        orderNum: idx + 1
      });
    });

    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      const midX = Math.round((prev.x + curr.x) / 2);
      pathD += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
    }

    const nodesMarkup = points
      .map((pt) => {
        const stroke = pt.isHub ? '#123B4A' : '#0F766E';
        const fill = pt.isHub ? '#123B4A' : '#FFFFFF';
        const inner = pt.isHub
          ? '<circle r="3.5" fill="#D7F2F5"/>'
          : `<text x="0" y="3.5" text-anchor="middle" class="route-node-idx">${pt.orderNum}</text>`;
        return `
          <g class="route-map-node" transform="translate(${pt.x}, ${pt.y})">
            <circle r="11" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
            ${inner}
            <text x="0" y="27" text-anchor="middle" class="route-node-title">${escapeSvgText(pt.title)}</text>
            <text x="0" y="41" text-anchor="middle" class="route-node-meta">${escapeSvgText(pt.meta)}</text>
          </g>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg class="morning-route-svg" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="sireeMorningRouteGrad" x1="${startX}" y1="48" x2="${endX}" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#123B4A"/>
            <stop offset="55%" stop-color="#0F766E"/>
            <stop offset="100%" stop-color="#155B78"/>
          </linearGradient>
        </defs>
        <path class="route-map-base" d="${pathD}" stroke="#D6E0E3" stroke-width="2.5" stroke-linecap="round"/>
        <path class="route-map-draw" d="${pathD}" stroke="url(#sireeMorningRouteGrad)" stroke-width="3" stroke-linecap="round" pathLength="100"/>
        ${nodesMarkup}
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // 6. SUBTLE POINTER PARALLAX (Desktop fine-pointer, opt-in layers only)
  // --------------------------------------------------------------------------
  const parallaxStates = new WeakMap();

  function initMouseParallax() {
    if (prefersReducedMotion() || !hasFinePointer()) return;

    const stages = document.querySelectorAll('[data-parallax-stage]');
    stages.forEach((stage) => {
      if (parallaxStates.has(stage)) return;
      const layers = Array.from(stage.querySelectorAll('[data-parallax-depth]'));
      if (layers.length === 0) return;

      const state = { targetX: 0, targetY: 0, currentX: 0, currentY: 0, rafId: null };
      parallaxStates.set(stage, state);

      const tick = () => {
        state.currentX += (state.targetX - state.currentX) * 0.1;
        state.currentY += (state.targetY - state.currentY) * 0.1;

        layers.forEach((layer) => {
          const depth = Number(layer.dataset.parallaxDepth) || 6;
          const x = (state.currentX * depth).toFixed(2);
          const y = (state.currentY * depth).toFixed(2);
          layer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });

        const settled =
          Math.abs(state.targetX - state.currentX) < 0.002 &&
          Math.abs(state.targetY - state.currentY) < 0.002;
        state.rafId = settled ? null : requestAnimationFrame(tick);
      };

      const ensureTick = () => {
        if (!state.rafId) state.rafId = requestAnimationFrame(tick);
      };

      stage.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion()) return;
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        state.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        state.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        ensureTick();
      });

      stage.addEventListener('pointerleave', () => {
        state.targetX = 0;
        state.targetY = 0;
        ensureTick();
      });
    });
  }

  // --------------------------------------------------------------------------
  // 7. SCROLL-REVEAL (Subtle, once per element)
  // --------------------------------------------------------------------------
  let revealObserver = null;

  function initScrollReveal(root = document) {
    const items = root.querySelectorAll('.reveal-item:not(.is-visible)');
    if (items.length === 0) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );
    }

    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
        el.classList.add('is-visible');
      } else {
        revealObserver.observe(el);
      }
    });
  }

  // --------------------------------------------------------------------------
  // 8. SMOOTH KPI COUNT-UP
  // --------------------------------------------------------------------------
  function animateCountUp(el, target, formatter, duration = 620) {
    if (!el) return;
    const num = Number(target) || 0;
    const fmt = typeof formatter === 'function' ? formatter : (v) => String(Math.round(v));
    if (prefersReducedMotion()) {
      el.textContent = fmt(num);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(num * eased);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmt(num);
    };
    requestAnimationFrame(step);
  }

  // --------------------------------------------------------------------------
  // 9. ANIMATED SVG CURVE CHART ENGINE
  // --------------------------------------------------------------------------
  function buildSmoothPath(points) {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? i : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function renderAnimatedCurveChart(container, config) {
    if (!container || !config || !Array.isArray(config.series) || config.series.length === 0) return;

    const chartSig = JSON.stringify({
      eyebrow: config.eyebrow || '',
      title: config.title || '',
      labels: config.labels || [],
      min: config.min,
      max: config.max,
      thresholds: config.thresholds || [],
      series: config.series.map((s) => ({ name: s.name, values: s.values, color: s.color, dashed: !!s.dashed }))
    });
    if (container.dataset.chartSig === chartSig && container.querySelector('.siree-curve-svg')) {
      return;
    }
    container.dataset.chartSig = chartSig;

    const width = config.width || 640;
    const height = config.height || 228;
    const pad = { top: 22, right: 44, bottom: 34, left: 54 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const labels = config.labels || [];
    const allValues = [];
    config.series.forEach((s) => s.values.forEach((v) => allValues.push(Number(v))));
    if (Array.isArray(config.thresholds)) {
      config.thresholds.forEach((t) => allValues.push(Number(t.value)));
    }

    let minVal = config.min !== undefined ? config.min : Math.min(...allValues);
    let maxVal = config.max !== undefined ? config.max : Math.max(...allValues);
    if (maxVal === minVal) {
      maxVal += 5;
      minVal -= 5;
    } else {
      const margin = (maxVal - minVal) * 0.14;
      if (config.min === undefined) minVal -= margin;
      if (config.max === undefined) maxVal += margin;
    }

    const xAt = (idx) => {
      if (labels.length <= 1) return pad.left + plotW / 2;
      return pad.left + (idx / (labels.length - 1)) * plotW;
    };
    const yAt = (val) => pad.top + ((maxVal - val) / (maxVal - minVal)) * plotH;
    const formatY = config.formatY || ((v) => `${Math.round(v)}`);
    const uid = `chart-${Math.random().toString(36).slice(2, 8)}`;

    let gridSvg = '';
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const val = minVal + ((maxVal - minVal) * (steps - i)) / steps;
      const y = yAt(val).toFixed(1);
      gridSvg += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#E6EEF0" stroke-width="1"/>
        <text x="${pad.left - 8}" y="${Number(y) + 4}" text-anchor="end" class="chart-axis-text">${formatY(val)}</text>
      `;
    }

    let xAxisSvg = '';
    labels.forEach((lbl, idx) => {
      const x = xAt(idx).toFixed(1);
      xAxisSvg += `<text x="${x}" y="${height - 10}" text-anchor="middle" class="chart-axis-text">${lbl}</text>`;
    });

    let thresholdSvg = '';
    (config.thresholds || []).forEach((t) => {
      const yNum = yAt(t.value);
      const y = yNum.toFixed(1);
      const textW = Math.max(88, String(t.label || '').length * 6.4 + 14);
      const placeBelow = yNum < pad.top + 28;
      const boxY = placeBelow ? yNum + 5 : yNum - 21;
      const textY = boxY + 11.5;
      const boxX = width - pad.right - textW;
      thresholdSvg += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="${t.color || '#B64040'}" stroke-width="1.4" stroke-dasharray="5 5"/>
        <g class="chart-threshold-pill">
          <rect x="${boxX.toFixed(1)}" y="${boxY.toFixed(1)}" width="${textW.toFixed(1)}" height="16" rx="4" fill="#FFFFFF" fill-opacity="0.94" stroke="${t.color || '#B64040'}" stroke-opacity="0.35" stroke-width="1"/>
          <text x="${(width - pad.right - 7).toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="end" class="chart-threshold-label" fill="${t.color || '#8F2929'}">${t.label}</text>
        </g>
      `;
    });

    let defsSvg = '';
    let seriesSvg = '';
    let dotsSvg = '';

    config.series.forEach((s, sIdx) => {
      const pts = s.values.map((v, idx) => ({ x: xAt(idx), y: yAt(Number(v)), v: Number(v), idx }));
      const lineD = buildSmoothPath(pts);
      const color = s.color || (sIdx === 0 ? '#155B78' : '#0F766E');

      if (s.area) {
        const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;
        defsSvg += `
          <linearGradient id="${uid}-area-${sIdx}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
          </linearGradient>
        `;
        seriesSvg += `<path class="chart-area-fill" data-series-idx="${sIdx}" d="${areaD}" fill="url(#${uid}-area-${sIdx})"/>`;
      }

      const dashAttr = s.dashed ? 'stroke-dasharray="6 5"' : '';
      seriesSvg += `
        <path class="chart-curve-line ${s.dashed ? 'is-dashed' : ''}" data-series-idx="${sIdx}" d="${lineD}" stroke="${color}" stroke-width="${s.strokeWidth || 2.5}" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="100" ${dashAttr}/>
      `;

      pts.forEach((pt) => {
        const tipVal = config.formatTooltip ? config.formatTooltip(pt.v, s.name, labels[pt.idx]) : `${s.name}: ${pt.v}`;
        dotsSvg += `
          <g class="chart-point-group" data-series-idx="${sIdx}" tabindex="0" role="button" aria-label="${labels[pt.idx]} - ${tipVal}" data-tip-label="${labels[pt.idx]}" data-tip-series="${s.name}" data-tip-value="${tipVal}" data-tip-color="${color}" data-tip-x="${pt.x.toFixed(1)}" data-tip-y="${pt.y.toFixed(1)}">
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="22" fill="transparent"/>
            <circle class="chart-point-dot" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.2" fill="#FFFFFF" stroke="${color}" stroke-width="2.4"/>
          </g>
        `;
      });
    });

    const legendHtml = config.series
      .map(
        (s, sIdx) => `
        <button type="button" class="chart-legend-item" data-toggle-series="${sIdx}" aria-pressed="true">
          <span class="chart-legend-swatch${s.dashed ? ' dashed' : ''}" style="--swatch-color:${s.color || '#155B78'}" aria-hidden="true"></span>
          <span>${s.name}</span>
        </button>
      `
      )
      .join('');

    const srSummaryText = config.series
      .map((s) => {
        const nums = s.values.map(Number).filter((n) => !Number.isNaN(n));
        if (nums.length === 0) return '';
        const latest = nums[nums.length - 1];
        const minV = Math.min(...nums);
        const maxV = Math.max(...nums);
        return `${s.name}: nilai terbaru ${formatY(latest)}, rentang ${formatY(minV)} hingga ${formatY(maxV)}.`;
      })
      .filter(Boolean)
      .join(' ');

    container.innerHTML = `
      <div class="siree-curve-chart-shell">
        <div class="siree-curve-chart-head">
          <div>
            ${config.eyebrow ? `<span class="mono-eyebrow">${config.eyebrow}</span>` : ''}
            ${config.title ? `<h3 class="chart-card-title">${config.title}</h3>` : ''}
          </div>
          <div class="chart-legend" role="group" aria-label="Filter seri grafik">${legendHtml}</div>
        </div>
        <p class="sr-only">${srSummaryText}</p>
        <div class="siree-curve-chart-stage">
          <svg class="siree-curve-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${config.title || 'Grafik Siree'}">
            <defs>${defsSvg}</defs>
            ${gridSvg}
            ${xAxisSvg}
            ${seriesSvg}
            ${thresholdSvg}
            ${dotsSvg}
          </svg>
          <div class="chart-floating-tooltip" hidden role="status" aria-live="polite"></div>
        </div>
      </div>
    `;

    const stage = container.querySelector('.siree-curve-chart-stage');
    const tooltip = container.querySelector('.chart-floating-tooltip');
    const svg = container.querySelector('.siree-curve-svg');

    const showTip = (g) => {
      if (!tooltip || !stage || !svg) return;
      const svgRect = svg.getBoundingClientRect();
      const px = (Number(g.dataset.tipX) / width) * svgRect.width;
      const py = (Number(g.dataset.tipY) / height) * svgRect.height;

      tooltip.innerHTML = `
        <span class="tip-time">${g.dataset.tipLabel}</span>
        <strong class="tip-val"><span class="tip-dot" style="background:${g.dataset.tipColor}"></span>${g.dataset.tipValue}</strong>
      `;
      tooltip.hidden = false;
      const clampedX = Math.max(70, Math.min(svgRect.width - 70, px));
      tooltip.style.left = `${clampedX}px`;
      tooltip.style.top = `${Math.max(10, py - 14)}px`;
    };

    const hideTip = () => {
      if (tooltip) tooltip.hidden = true;
    };

    container.querySelectorAll('.chart-point-group').forEach((g) => {
      g.addEventListener('pointerenter', () => showTip(g));
      g.addEventListener('focus', () => showTip(g));
      g.addEventListener('pointerleave', hideTip);
      g.addEventListener('blur', hideTip);
    });

    container.querySelectorAll('[data-toggle-series]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = btn.dataset.toggleSeries;
        const currentlyOn = btn.getAttribute('aria-pressed') !== 'false';
        const nextOn = !currentlyOn;
        btn.setAttribute('aria-pressed', String(nextOn));
        btn.classList.toggle('is-muted', !nextOn);
        container.querySelectorAll(`[data-series-idx="${idx}"]`).forEach((node) => {
          node.classList.toggle('is-hidden-series', !nextOn);
        });
        hideTip();
      });
    });

    requestAnimationFrame(() => {
      container.querySelector('.siree-curve-chart-shell')?.classList.add('chart-drawn');
    });
  }

  // --------------------------------------------------------------------------
  // 10. HITL BUTTON MORPH FEEDBACK
  // --------------------------------------------------------------------------
  function triggerHitlMorph(buttonEl, doneLabel = 'Terkonfirmasi') {
    if (!buttonEl) return;
    buttonEl.classList.add('hitl-morph-confirmed');
    buttonEl.dataset.prevLabel = buttonEl.textContent;
    buttonEl.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path class="morph-check-path" d="M20 6 9 17l-5-5" pathLength="100"/>
      </svg>
      <span>${doneLabel}</span>
    `;
  }

  // --------------------------------------------------------------------------
  // 11. INITIALIZE INLINE SVG BRAND MARKS & HERO SLIDER ON DOM READY
  // --------------------------------------------------------------------------
  function mountBrandMarks() {
    document.querySelectorAll('[data-siree-logo]').forEach((slot) => {
      if (slot.querySelector('.siree-brand-logo')) return;
      const size = Number(slot.dataset.sireeLogo) || 34;
      const tone = slot.dataset.logoTone || 'dark';
      slot.innerHTML = getOfficialLogoMarkup(size, tone);
    });

    document.querySelectorAll('[data-siree-chat-icon]').forEach((slot) => {
      if (slot.firstElementChild) return;
      const size = Number(slot.dataset.sireeChatIcon) || 20;
      slot.innerHTML = getMaritimeChatIconSvg(size);
    });

    document.querySelectorAll('[data-coldchain-flow]').forEach((slot) => {
      if (slot.firstElementChild) return;
      slot.innerHTML = getColdChainFlowSvg();
    });
  }

  function setHeroVisible(isVisible) {
    const shell = document.getElementById('heroSliderShell');
    const api = shell ? sliderInstances.get(shell) : null;
    if (api && typeof api.setVisible === 'function') {
      api.setVisible(isVisible);
    }
  }

  function refresh() {
    mountBrandMarks();
    initHeroSlider();
    initMouseParallax();
    initScrollReveal();
  }

  window.SireeMotion = {
    refresh,
    setHeroVisible,
    initHeroSlider,
    mountBrandMarks,
    initMouseParallax,
    initScrollReveal,
    animateCountUp,
    renderAnimatedCurveChart,
    getOfficialLogoMarkup,
    getMaritimeChatIconSvg,
    getWaveMicroLoaderSvg,
    getColdChainFlowSvg,
    renderMorningRouteMapSvg,
    triggerHitlMorph
  };

  window.addEventListener('DOMContentLoaded', () => {
    refresh();
  });
})();
