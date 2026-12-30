/* ==========================================================================
   SIREE — Custom SVG Assets & Purposeful Motion Engine (v3)
   Inspired by refrensi web.mp4 + oil-motion-effect engineering discipline:
   1. Self-Drawing 4-Layer Siree Wave Logo & Cold-Chain Route Line-Art
   2. Ambient Cold-Chain Orbs & Organic Maritime Wave SVG
   3. Mouse-Reactive Spring Parallax (fine-pointer desktop only)
   4. Animated Stroke-Dashoffset SVG Curve Charts + Interactive Tooltips
   5. Custom Wave Micro-Loader, Maritime Chat Icon & HITL Button Morph
   6. True prefers-reduced-motion: reduce compliance
   ========================================================================== */

(function () {
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hasFinePointer = () =>
    window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  // --------------------------------------------------------------------------
  // 1. SELF-DRAWING 4-LAYER SIREE WAVE LOGO SVG (Ocean, Flow, Continuity, Harmony)
  // --------------------------------------------------------------------------
  function getSelfDrawingLogoSvg(size = 34, tone = 'dark') {
    const bg = tone === 'light' ? '#155B78' : '#123B4A';
    const strokeMain = '#E6F2EE';
    const strokeAccent = '#B0CEC4';
    return `
      <svg class="siree-logo-svg" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="${bg}"/>
        <path class="siree-wave-path w1" d="M8 21.5C12.5 21.5 14.2 12 20.5 12C25.2 12 27.6 15.8 26.2 19.2" stroke="${strokeMain}" stroke-width="2.6" stroke-linecap="round" pathLength="100"/>
        <path class="siree-wave-path w2" d="M9.5 24.5C14.8 24.5 16.5 16.8 21.2 16.8C24.5 16.8 26.8 20.4 31.8 20.2" stroke="${strokeMain}" stroke-width="2.3" stroke-linecap="round" pathLength="100"/>
        <path class="siree-wave-path w3" d="M13 27.8C17.8 27.8 19.5 22.8 24.2 22.8C27.4 22.8 29.6 24.8 32.5 24.2" stroke="${strokeAccent}" stroke-width="2" stroke-linecap="round" pathLength="100"/>
        <path class="siree-wave-path w4" d="M16.2 30.8C20.2 31.5 24.8 30.2 28.5 28.2" stroke="#86A99C" stroke-width="1.8" stroke-linecap="round" pathLength="100"/>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // 2. CUSTOM MARITIME WAVE-CHAT ICON FOR "TANYA SIREE AI" (Zero AI Sparkle)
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
  // 3. CUSTOM WAVE MICRO-LOADER SVG (Inspired by refrensi web.mp4 01:32)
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
  // 4. SELF-DRAWING COLD-CHAIN ROUTE LINE-ART SVG (PPS Lampulo -> Dapur 05.00)
  // --------------------------------------------------------------------------
  function getColdChainFlowSvg() {
    return `
      <svg class="coldchain-flow-svg" viewBox="0 0 880 112" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram alur rantai dingin dari PPS Kutaraja Lampulo hingga Dapur Mitra 05.00 WIB">
        <defs>
          <linearGradient id="sireeFlowGrad" x1="40" y1="54" x2="840" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#123B4A"/>
            <stop offset="48%" stop-color="#0F766E"/>
            <stop offset="100%" stop-color="#286B80"/>
          </linearGradient>
        </defs>
        <path class="flow-base-path" d="M72 52 C 175 52, 185 26, 290 26 C 395 26, 405 76, 520 76 C 635 76, 650 42, 808 42" stroke="#D6E0E3" stroke-width="2.5" stroke-linecap="round"/>
        <path class="flow-draw-path" d="M72 52 C 175 52, 185 26, 290 26 C 395 26, 405 76, 520 76 C 635 76, 650 42, 808 42" stroke="url(#sireeFlowGrad)" stroke-width="3" stroke-linecap="round" pathLength="100"/>
        <path class="flow-dash-pulse" d="M72 52 C 175 52, 185 26, 290 26 C 395 26, 405 76, 520 76 C 635 76, 650 42, 808 42" stroke="#B0CEC4" stroke-width="2" stroke-linecap="round" stroke-dasharray="6 14"/>

        <!-- Node 1: PPS Lampulo -->
        <g class="flow-node" transform="translate(72, 52)">
          <circle r="11" fill="#FFFFFF" stroke="#123B4A" stroke-width="2.5"/>
          <circle r="4" fill="#0F766E"/>
          <text x="0" y="29" text-anchor="middle" class="flow-node-title">PPS Lampulo</text>
          <text x="0" y="44" text-anchor="middle" class="flow-node-meta">Inbound TPI</text>
        </g>

        <!-- Node 2: QC SNI -->
        <g class="flow-node" transform="translate(290, 26)">
          <circle r="11" fill="#FFFFFF" stroke="#0F766E" stroke-width="2.5"/>
          <circle r="4" fill="#0F766E"/>
          <text x="0" y="29" text-anchor="middle" class="flow-node-title">QC SNI >= 7.0</text>
          <text x="0" y="44" text-anchor="middle" class="flow-node-meta">Fillet 100% Net Yield</text>
        </g>

        <!-- Node 3: Cold Chain -->
        <g class="flow-node" transform="translate(520, 76)">
          <circle r="11" fill="#FFFFFF" stroke="#155B78" stroke-width="2.5"/>
          <circle r="4" fill="#155B78"/>
          <text x="0" y="-20" text-anchor="middle" class="flow-node-title">Cold-Chain Reefer</text>
          <text x="0" y="26" text-anchor="middle" class="flow-node-meta">IQF -18.5°C / Chilled -1.2°C</text>
        </g>

        <!-- Node 4: Dapur Mitra -->
        <g class="flow-node" transform="translate(808, 42)">
          <circle r="12" fill="#155B78" stroke="#DEEEF3" stroke-width="3"/>
          <path d="M-4 0.5 L-1 3.5 L4.5 -2.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="0" y="30" text-anchor="middle" class="flow-node-title">Dapur Mitra</text>
          <text x="0" y="45" text-anchor="middle" class="flow-node-meta">Tiba 05.00 WIB</text>
        </g>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // 5. MOUSE-REACTIVE SPRING PARALLAX (Desktop fine-pointer only)
  // --------------------------------------------------------------------------
  const parallaxStates = new WeakMap();

  function initMouseParallax() {
    if (prefersReducedMotion() || !hasFinePointer()) return;

    const stages = document.querySelectorAll('[data-parallax-stage]');
    stages.forEach((stage) => {
      if (parallaxStates.has(stage)) return;
      const layers = Array.from(stage.querySelectorAll('[data-parallax-depth]'));
      if (layers.length === 0) return;

      const state = {
        targetX: 0,
        targetY: 0,
        currentX: 0,
        currentY: 0,
        rafId: null
      };
      parallaxStates.set(stage, state);

      const tick = () => {
        state.currentX += (state.targetX - state.currentX) * 0.11;
        state.currentY += (state.targetY - state.currentY) * 0.11;

        layers.forEach((layer) => {
          const depth = Number(layer.dataset.parallaxDepth) || 12;
          const x = (state.currentX * depth).toFixed(2);
          const y = (state.currentY * depth).toFixed(2);
          layer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });

        const settled =
          Math.abs(state.targetX - state.currentX) < 0.002 &&
          Math.abs(state.targetY - state.currentY) < 0.002;
        if (!settled) {
          state.rafId = requestAnimationFrame(tick);
        } else {
          state.rafId = null;
        }
      };

      const ensureTick = () => {
        if (!state.rafId) {
          state.rafId = requestAnimationFrame(tick);
        }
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
  // 6. SCROLL-REVEAL (Pre-hidden synchronously, zero scroll-flash-replay)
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
  // 7. SMOOTH KPI COUNT-UP (rAF ease-out-quart)
  // --------------------------------------------------------------------------
  function animateCountUp(el, target, formatter, duration = 680) {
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
  // 8. ANIMATED SVG CURVE CHART ENGINE (Stroke-Dashoffset + Interactive Tooltip)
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

    const width = config.width || 640;
    const height = config.height || 228;
    const pad = { top: 22, right: 20, bottom: 34, left: 54 };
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

    // Horizontal grid lines (4 steps)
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

    // X-axis labels
    let xAxisSvg = '';
    labels.forEach((lbl, idx) => {
      const x = xAt(idx).toFixed(1);
      xAxisSvg += `<text x="${x}" y="${height - 10}" text-anchor="middle" class="chart-axis-text">${lbl}</text>`;
    });

    // Optional threshold lines
    let thresholdSvg = '';
    (config.thresholds || []).forEach((t) => {
      const y = yAt(t.value).toFixed(1);
      thresholdSvg += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="${t.color || '#B64040'}" stroke-width="1.4" stroke-dasharray="5 5"/>
        <text x="${width - pad.right}" y="${Number(y) - 5}" text-anchor="end" class="chart-threshold-label" fill="${t.color || '#8F2929'}">${t.label}</text>
      `;
    });

    // Series paths + area + interactive points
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
            <stop offset="0%" stop-color="${color}" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
          </linearGradient>
        `;
        seriesSvg += `<path class="chart-area-fill" d="${areaD}" fill="url(#${uid}-area-${sIdx})"/>`;
      }

      const dashAttr = s.dashed ? 'stroke-dasharray="6 5"' : '';
      seriesSvg += `
        <path class="chart-curve-line ${s.dashed ? 'is-dashed' : ''}" d="${lineD}" stroke="${color}" stroke-width="${s.strokeWidth || 2.6}" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="100" ${dashAttr}/>
      `;

      pts.forEach((pt) => {
        const tipVal = config.formatTooltip ? config.formatTooltip(pt.v, s.name, labels[pt.idx]) : `${s.name}: ${pt.v}`;
        dotsSvg += `
          <g class="chart-point-group" tabindex="0" role="button" aria-label="${labels[pt.idx]} - ${tipVal}" data-tip-label="${labels[pt.idx]}" data-tip-series="${s.name}" data-tip-value="${tipVal}" data-tip-color="${color}" data-tip-x="${pt.x.toFixed(1)}" data-tip-y="${pt.y.toFixed(1)}">
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="12" fill="transparent"/>
            <circle class="chart-point-dot" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.2" fill="#FFFFFF" stroke="${color}" stroke-width="2.4"/>
          </g>
        `;
      });
    });

    const legendHtml = config.series
      .map(
        (s) => `
        <span class="chart-legend-item">
          <span class="chart-legend-swatch${s.dashed ? ' dashed' : ''}" style="--swatch-color:${s.color || '#155B78'}"></span>
          <span>${s.name}</span>
        </span>
      `
      )
      .join('');

    container.innerHTML = `
      <div class="siree-curve-chart-shell">
        <div class="siree-curve-chart-head">
          <div>
            ${config.eyebrow ? `<span class="mono-eyebrow">${config.eyebrow}</span>` : ''}
            ${config.title ? `<h3 class="chart-card-title">${config.title}</h3>` : ''}
          </div>
          <div class="chart-legend">${legendHtml}</div>
        </div>
        <div class="siree-curve-chart-stage">
          <svg class="siree-curve-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${config.title || 'Grafik Siree'}">
            <defs>${defsSvg}</defs>
            ${gridSvg}
            ${thresholdSvg}
            ${xAxisSvg}
            ${seriesSvg}
            ${dotsSvg}
          </svg>
          <div class="chart-floating-tooltip" hidden role="status" aria-live="polite"></div>
        </div>
      </div>
    `;

    // Wire interactive hover & keyboard focus tooltips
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

    // Trigger draw-in animation when visible
    requestAnimationFrame(() => {
      container.querySelector('.siree-curve-chart-shell')?.classList.add('chart-drawn');
    });
  }

  // --------------------------------------------------------------------------
  // 9. HITL BUTTON MORPH FEEDBACK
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
  // 10. INITIALIZE INLINE SVG BRAND MARKS ON DOM READY
  // --------------------------------------------------------------------------
  function mountBrandMarks() {
    document.querySelectorAll('[data-siree-logo]').forEach((slot) => {
      const size = Number(slot.dataset.sireeLogo) || 34;
      const tone = slot.dataset.logoTone || 'dark';
      slot.innerHTML = getSelfDrawingLogoSvg(size, tone);
    });

    document.querySelectorAll('[data-siree-chat-icon]').forEach((slot) => {
      const size = Number(slot.dataset.sireeChatIcon) || 20;
      slot.innerHTML = getMaritimeChatIconSvg(size);
    });

    document.querySelectorAll('[data-coldchain-flow]').forEach((slot) => {
      slot.innerHTML = getColdChainFlowSvg();
    });
  }

  function refresh() {
    mountBrandMarks();
    initMouseParallax();
    initScrollReveal();
  }

  window.SireeMotion = {
    refresh,
    mountBrandMarks,
    initMouseParallax,
    initScrollReveal,
    animateCountUp,
    renderAnimatedCurveChart,
    getSelfDrawingLogoSvg,
    getMaritimeChatIconSvg,
    getWaveMicroLoaderSvg,
    getColdChainFlowSvg,
    triggerHitlMorph
  };

  window.addEventListener('DOMContentLoaded', () => {
    refresh();
  });
})();
