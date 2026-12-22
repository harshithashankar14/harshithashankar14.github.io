/* Harshitha Shankar, portfolio. Plain JavaScript, no dependencies.
   The figures read window.HS_DATA from data.js, generated from the project notebooks:
   - Fig. 0: the 7,032 customers in the cleaned IBM Telco sample (tenure, monthly charge, churned).
   - Fig. 2: the churn model's held-out predictions for the 1,407 test customers (the random_state = 42 split).
   - Fig. 3 and 4: the RTB rent series for Dublin, plus the notebook's backtest and forecast outputs. */
(() => {
  "use strict";
  window.HS_READY = true;

  const doc = document.documentElement;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const D = window.HS_DATA || null;
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionOn = () => !reduceMQ.matches && !doc.classList.contains("motion-off");
  const motionSubs = [];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const NF = {};
  const fmt = (n, dec = 0) =>
    (NF[dec] || (NF[dec] = new Intl.NumberFormat("en-IE", { minimumFractionDigits: dec, maximumFractionDigits: dec }))).format(n);
  const eur = (n) => (n <= -0.5 ? "−€" : "€") + fmt(Math.abs(Math.round(n)));
  const eurK = (n) => {
    if (Math.abs(n) < 0.5) return "€0";
    const k = Math.abs(n) / 1000;
    return (n < 0 ? "−€" : "€") + (Number.isInteger(k) ? fmt(k) : fmt(k, 1)) + "K";
  };
  const niceStep = (raw) => {
    if (!(raw > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs, parent, text) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };
  const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); };
  const cssVar = (name, fallback) => getComputedStyle(doc).getPropertyValue(name).trim() || fallback;
  const onVisible = (el, cb) => {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver((entries) => entries.forEach((e) => cb(e.isIntersecting))).observe(el);
  };
  // Calls cb when the element's width changes (and once at the start).
  const onResize = (el, cb) => {
    if ("ResizeObserver" in window) {
      let w = -1;
      new ResizeObserver((entries) => {
        const nw = Math.round(entries[0].contentRect.width);
        if (nw !== w) { w = nw; cb(); }
      }).observe(el);
    } else {
      window.addEventListener("resize", cb);
      cb();
    }
  };
  const fontsReady = (cb) => { if (document.fonts && document.fonts.ready) document.fonts.ready.then(cb); };

  /* Motion: respects the OS setting; the button pauses everything else. */
  function initMotionToggle() {
    const btn = $("#motion-toggle");
    if (!btn) return;
    const label = $(".mt-label", btn);
    const sync = () => {
      const on = motionOn();
      label.textContent = on ? "Pause motion" : "Play motion";
      btn.setAttribute("aria-label", label.textContent);
      motionSubs.forEach((fn) => fn(on));
    };
    btn.addEventListener("click", () => {
      const off = !doc.classList.contains("motion-off");
      doc.classList.toggle("motion-off", off);
      try { localStorage.setItem("motion", off ? "off" : "on"); } catch (e) { /* storage blocked */ }
      sync();
    });
    if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", sync);
    sync();
  }

  function initEnter() {
    const go = () => requestAnimationFrame(() => requestAnimationFrame(() => doc.classList.add("ready")));
    if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]).then(go);
    else go();
  }

  function initReveal() {
    const els = $$("[data-reveal]");
    if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    els.forEach((el) => io.observe(el));
  }

  /* Key numbers (and section numbers) roll into place like an odometer the first time they
     scroll into view. The HTML holds the final value, which screen readers read as plain text. */
  function initOdometers() {
    const els = $$("[data-count], .sec-num");
    if (!motionOn() || !("IntersectionObserver" in window)) return;
    const STRIP = "01234567890123456789".split("").map((d) => `<span>${d}</span>`).join("");
    els.forEach((el) => {
      const text = el.textContent.trim();
      const wrap = document.createElement("span");
      wrap.className = "odo";
      wrap.setAttribute("aria-hidden", "true");
      let k = 0;
      for (const ch of text) {
        if (!/\d/.test(ch)) { wrap.appendChild(document.createTextNode(ch)); continue; }
        const d = document.createElement("span");
        d.className = "odo-d";
        d.innerHTML = `<span class="odo-ph">${ch}</span><span class="odo-s">${STRIP}</span>`;
        d.lastChild.dataset.to = String(10 + Number(ch)); // roll through one full turn, then land
        d.lastChild.style.setProperty("--k", k++);
        wrap.appendChild(d);
      }
      const sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = text;
      el.textContent = "";
      el.append(wrap, sr);
    });
    const land = (el) => $$(".odo-s", el).forEach((s) => { s.style.transform = `translateY(-${Number(s.dataset.to) * 5}%)`; });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); land(e.target); } });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
    motionSubs.push((on) => { if (!on) els.forEach(land); });
  }

  /* Nav: underline on the section in view, scroll progress, solid background once scrolled. */
  function initNav() {
    const nav = $("#nav");
    if (!nav) return;
    const bar = $(".progress", nav), ind = $(".nav-ind", nav);
    const links = $$(".nav-links a", nav);
    const targets = links.map((a) => document.getElementById(a.getAttribute("href").slice(1)));
    let current = null;
    const place = () => {
      if (!ind) return;
      if (!current || !current.offsetParent) { ind.style.opacity = "0"; return; }
      ind.style.opacity = "1";
      ind.style.width = current.offsetWidth - 24 + "px";
      ind.style.transform = `translateX(${current.offsetLeft + 12}px)`;
    };
    const update = () => {
      const y = window.scrollY, max = doc.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
      nav.classList.toggle("scrolled", y > 8);
      let idx = -1;
      const line = window.innerHeight * 0.35;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < line) idx = i; });
      if (max > 0 && y >= max - 4) idx = targets.length - 1;
      const next = links[idx] || null;
      if (next !== current) {
        links.forEach((a) => {
          a.classList.toggle("on", a === next);
          if (a === next) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
        current = next;
        place();
      }
    };
    let queued = false;
    window.addEventListener("scroll", () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; update(); });
    }, { passive: true });
    window.addEventListener("resize", () => { place(); update(); });
    fontsReady(place);
    update();
  }

  /* The role under the name retypes itself every few seconds. */
  function initRoles() {
    const el = $("#role");
    if (!el) return;
    const roles = el.dataset.roles.split("|");
    let i = 0;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      if (motionOn()) {
        // Type the first role in after the name has risen.
        el.textContent = "";
        await wait(1200);
        for (let n = 1; n <= roles[0].length; n++) { el.textContent = roles[0].slice(0, n); await wait(55); }
      }
      for (;;) {
        await wait(2800);
        if (!motionOn() || document.hidden) continue;
        const cur = el.textContent;
        for (let n = cur.length - 1; n >= 0; n--) { el.textContent = cur.slice(0, n); await wait(22); }
        i = (i + 1) % roles.length;
        const next = roles[i];
        for (let n = 1; n <= next.length; n++) { el.textContent = next.slice(0, n); await wait(46); }
      }
    })();
  }

  /* Ribbons drift on their own; scrolling speeds them up, skews them and sets their direction. */
  function initRibbons() {
    const box = $(".ribbons");
    if (!box) return;
    const rows = $$(".ribbon-track", box).map((track, i) => {
      const set = $(".ribbon-set", track);
      if (set) track.appendChild(set.cloneNode(true));
      return { track, set, w: 0, x: 0, dir: i % 2 ? 1 : -1, base: i % 2 ? 0.45 : 0.6 };
    });
    const measure = () => rows.forEach((r) => { r.w = r.set ? r.set.offsetWidth : 0; });
    let lastY = window.scrollY, vel = 0, flow = 1, visible = false, raf = 0;
    const frame = () => {
      raf = 0;
      const y = window.scrollY, dy = y - lastY;
      lastY = y;
      vel += (dy - vel) * 0.12;
      if (Math.abs(dy) > 0.5) flow = dy > 0 ? 1 : -1;
      const boost = Math.min(Math.abs(vel) * 0.5, 12), skew = clamp(-vel * 0.25, -8, 8);
      rows.forEach((r) => {
        if (!r.w) return;
        r.x += (r.base + boost) * r.dir * flow;
        if (r.x <= -r.w) r.x += r.w;
        if (r.x > 0) r.x -= r.w;
        r.track.style.transform = `translate3d(${r.x.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      });
      if (visible && motionOn()) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (raf || !visible || !motionOn()) return;
      if (!rows[0].w) measure();
      lastY = window.scrollY;
      raf = requestAnimationFrame(frame);
    };
    window.addEventListener("resize", measure);
    fontsReady(measure);
    onVisible(box, (v) => { visible = v; start(); });
    motionSubs.push((on) => { if (on) start(); else rows.forEach((r) => { r.track.style.transform = ""; }); });
  }

  /* Fig. 0: every customer, tenure against monthly bill, with a lens that reads the churn rate under it. */
  function initFig0() {
    const fig = $("#fig0");
    if (!fig || !D || !D.customers) return;
    const canvas = $("canvas", fig);
    const ctx = canvas.getContext("2d");
    const outN = $("#lr-n"), outFill = $("#lr-fill"), outWhere = $("#lr-where");

    const raw = atob(D.customers);
    const n = raw.length / 3;
    const T = new Float32Array(n), M = new Float32Array(n), C = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const b = raw.charCodeAt(j);
      T[i] = b & 127;
      C[i] = b >> 7;
      M[i] = ((raw.charCodeAt(j + 1) << 8) | raw.charCodeAt(j + 2)) / 10;
    }
    // Fixed jitter so whole-month tenures don't stack into stripes.
    let seed = 20250;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const JX = new Float32Array(n), JY = new Float32Array(n), DL = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      JX[i] = rnd() - 0.5;
      JY[i] = (rnd() - 0.5) * 0.8;
      DL[i] = (T[i] / 72) * 0.55 + rnd() * 0.12; // intro: points rise left to right
    }

    const X0 = 0, X1 = 73, Y0 = 14, Y1 = 124;
    const pad = { l: 46, r: 14, t: 40, b: 30 };
    let W = 0, H = 0, dpr = 1;
    const PX = new Float32Array(n), PY = new Float32Array(n);
    const sx = (v) => pad.l + ((v - X0) / (X1 - X0)) * (W - pad.l - pad.r);
    const sy = (v) => H - pad.b - ((v - Y0) / (Y1 - Y0)) * (H - pad.t - pad.b);
    const ix = (x) => X0 + ((x - pad.l) / (W - pad.l - pad.r)) * (X1 - X0);
    const iy = (y) => Y0 + ((H - pad.b - y) / (H - pad.t - pad.b)) * (Y1 - Y0);

    const ROSE = cssVar("--rose", "#ff6f91"), SLATE = cssVar("--slate", "#7f8898"), MINT = cssVar("--mint", "#5fe3c4");
    const MUTED = cssVar("--muted", "#8d919b"), GRID = cssVar("--line", "#1e222a"), BG = cssVar("--bg", "#0b0c0f");
    const MONO = cssVar("--mono", "monospace");

    const lens = { x: 0, y: 0, r: 46, user: false, placed: false };
    // The intro waits until the chart scrolls into view (onVisible flips `visible`).
    let intro = motionOn() ? 0 : 1, introStart = 0, lastUser = -1e9, visible = false, raf = 0, lastRead = "";

    function layout() {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const oldW = W, oldH = H;
      W = r.width; H = r.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      for (let i = 0; i < n; i++) { PX[i] = sx(T[i] + JX[i]); PY[i] = sy(M[i] + JY[i]); }
      lens.r = clamp(W * 0.085, 34, 52);
      if (!lens.placed) { lens.x = sx(6); lens.y = sy(86); lens.placed = true; }
      else if (oldW && oldH) { lens.x *= W / oldW; lens.y *= H / oldH; }
    }

    const text = (s, x, y) => {
      ctx.lineWidth = 4; ctx.strokeStyle = BG; ctx.strokeText(s, x, y);
      ctx.fillText(s, x, y);
    };

    function readout(cnt, ch) {
      const t = clamp(ix(lens.x), 0, 72), m = clamp(iy(lens.y), Y0, Y1);
      const key = `${cnt}:${ch}:${Math.round(t)}:${Math.round(m)}`;
      if (key === lastRead) return;
      lastRead = key;
      if (!cnt) { outN.textContent = "no customers here"; outFill.style.width = "0"; }
      else {
        outN.textContent = `${fmt(cnt)} customers · ${Math.round((100 * ch) / cnt)}% left`;
        outFill.style.width = ((100 * ch) / cnt).toFixed(1) + "%";
      }
      outWhere.textContent = `tenure ≈ ${Math.round(t)} mo · bill ≈ €${Math.round(m)}`;
    }

    function draw() {
      if (!W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      ctx.strokeStyle = GRID;
      ctx.fillStyle = MUTED;
      ctx.font = `10.5px ${MONO}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let v = 20; v <= 120; v += 20) {
        const y = Math.round(sy(v)) + 0.5;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
        ctx.fillText("€" + v, pad.l - 8, y);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let v = 0; v <= 72; v += 12) ctx.fillText(String(v), sx(v), H - pad.b + 9);

      const p = intro, size = W < 420 ? 1.8 : 2.2, floor = H - pad.b;
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? ROSE : SLATE;
        ctx.globalAlpha = pass ? 0.8 : 0.42;
        for (let i = 0; i < n; i++) {
          if (C[i] !== pass) continue;
          let y = PY[i];
          if (p < 1) {
            if (p < DL[i]) continue;
            const k = clamp((p - DL[i]) / 0.33, 0, 1);
            y = floor + (y - floor) * (1 - Math.pow(1 - k, 3));
          }
          ctx.fillRect(PX[i] - size / 2, y - size / 2, size, size);
        }
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = MUTED;
      ctx.font = `10.5px ${MONO}`;
      ctx.textAlign = "right"; ctx.textBaseline = "bottom";
      text("tenure, months →", W - pad.r - 2, floor - 6);
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      text("↑ monthly bill", pad.l + 6, pad.t - 2);

      if (p < 1) return;
      const r2 = lens.r * lens.r, big = size + 0.8;
      let cnt = 0, ch = 0;
      ctx.save();
      ctx.beginPath(); ctx.arc(lens.x, lens.y, lens.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(11, 12, 15, 0.62)"; ctx.fill();
      ctx.clip();
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? ROSE : "#cfd5df";
        ctx.globalAlpha = pass ? 1 : 0.72;
        for (let i = 0; i < n; i++) {
          if (C[i] !== pass) continue;
          const dx = PX[i] - lens.x, dy = PY[i] - lens.y;
          if (dx * dx + dy * dy > r2) continue;
          cnt++; ch += pass;
          ctx.fillRect(PX[i] - big / 2, PY[i] - big / 2, big, big);
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = MINT; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(lens.x, lens.y, lens.r, 0, Math.PI * 2); ctx.stroke();
      if (cnt) {
        ctx.font = `600 12px ${MONO}`;
        ctx.fillStyle = MINT;
        ctx.textAlign = "center";
        const above = lens.y - lens.r - 8 > pad.t + 6;
        ctx.textBaseline = above ? "bottom" : "top";
        text(`${Math.round((100 * ch) / cnt)}% left`, lens.x, above ? lens.y - lens.r - 6 : lens.y + lens.r + 6);
      }
      readout(cnt, ch);
    }

    function frame(now) {
      raf = 0;
      if (intro < 1) {
        if (!motionOn()) intro = 1;
        else if (visible) {
          if (!introStart) introStart = now;
          intro = clamp((now - introStart) / 1800, 0, 1);
        }
      }
      let moving = false;
      if (intro >= 1 && !lens.user && now - lastUser > 1400 && motionOn()) {
        // With no one steering, the lens drifts slowly across the customers.
        const s = (now - introStart) * 0.001;
        const tx = sx(36 + 31 * Math.sin(s * 0.21 - 1.35)), ty = sy(70 + 38 * Math.sin(s * 0.33 + 0.6));
        lens.x += (tx - lens.x) * 0.04;
        lens.y += (ty - lens.y) * 0.04;
        moving = true;
      }
      draw();
      if (visible && (intro < 1 || moving)) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const place = (e) => {
      const r = canvas.getBoundingClientRect();
      lens.x = clamp(e.clientX - r.left, pad.l, W - pad.r);
      lens.y = clamp(e.clientY - r.top, pad.t, H - pad.b);
      intro = 1;
    };
    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      lens.user = true; lastUser = performance.now();
      place(e); kick();
    });
    canvas.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      lens.user = false; lastUser = performance.now();
      setTimeout(kick, 1450);
    });
    canvas.addEventListener("pointerdown", (e) => {
      // A tap parks the lens for a few seconds before it starts drifting again.
      const hold = e.pointerType === "mouse" ? 0 : 4000;
      lens.user = e.pointerType === "mouse";
      lastUser = performance.now() + hold;
      place(e); kick();
      if (hold) setTimeout(kick, hold + 1450);
    });

    onVisible(fig, (v) => { visible = v; if (v) kick(); });
    onResize(canvas, () => { layout(); kick(); });
    motionSubs.push(kick);
    fontsReady(kick);
  }

  /* Fig. 2: aim a retention campaign with the model's held-out predictions. */
  function initSim() {
    const root = $("#sim");
    if (!root || !D || !D.test) return;
    const P = D.test.p, MC = D.test.m, Y = D.test.y, n = P.length; // sorted riskiest first
    const cumTP = new Int32Array(n + 1), cumBill = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) {
      const churn = Y.charCodeAt(i) === 49;
      cumTP[i + 1] = cumTP[i] + (churn ? 1 : 0);
      cumBill[i + 1] = cumBill[i] + (churn ? MC[i] / 100 : 0);
    }
    const churners = cumTP[n], MONTHS = 12;
    const countAbove = (t) => {
      const th = Math.round(t * 1e6); // P holds risk in millionths
      let lo = 0, hi = n;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (P[mid] >= th) lo = mid + 1; else hi = mid; }
      return lo;
    };
    // Same arithmetic as the notebook: revenue kept = saved churners' bills x 12 months x success rate.
    const calc = (t, offer, rate) => {
      const k = countAbove(t), tp = cumTP[k], rev = cumBill[k] * MONTHS * rate, cost = k * offer;
      return { k, tp, rev, cost, net: rev - cost };
    };

    const inT = $("#sim-t"), inO = $("#sim-offer"), inR = $("#sim-rate");
    const DEF = { t: 0.5, o: 50, r: 0.3 };
    const out = { t: $("#sim-t-out"), o: $("#sim-offer-out"), r: $("#sim-rate-out") };
    const kpi = { k: $("#k-contacted"), tp: $("#k-reached"), prec: $("#k-precision"), cost: $("#k-cost"), rev: $("#k-rev"), net: $("#k-net") };
    const state = $("#sim-state"), reset = $("#sim-reset");
    const cv = $("#sim-dots"), cx = cv.getContext("2d"), svg = $("#sim-curve");
    const ROSE = cssVar("--rose", "#ff6f91"), SLATE = cssVar("--slate", "#7f8898"), MINT = cssVar("--mint", "#5fe3c4");
    let cell = 9, cols = 1, cw = 0, chh = 0, dpr = 1;
    // First view: the dots sweep in riskiest first and the curve draws itself.
    let introP = motionOn() ? 0 : 1, animateCurve = false;

    function layoutDots() {
      const w = cv.parentElement.clientWidth;
      if (!w) return;
      cell = w < 380 ? 7 : w < 560 ? 8 : 9;
      cols = Math.max(1, Math.floor(w / cell));
      cw = cols * cell;
      chh = Math.ceil(n / cols) * cell;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.style.width = cw + "px";
      cv.style.height = chh + "px";
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(chh * dpr);
    }

    function drawDots(k) {
      if (!cw) return;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx.clearRect(0, 0, cw, chh);
      const r = cell * 0.34, TAU = Math.PI * 2, limit = Math.ceil(introP * n);
      const groups = [[ROSE, 1, true, true], [SLATE, 0.9, true, false], [ROSE, 0.22, false, true], [SLATE, 0.2, false, false]];
      for (const [color, alpha, contacted, churn] of groups) {
        cx.beginPath();
        for (let i = 0; i < limit; i++) {
          if ((i < k) !== contacted || (Y.charCodeAt(i) === 49) !== churn) continue;
          const x = (i % cols) * cell + cell / 2, y = Math.floor(i / cols) * cell + cell / 2;
          cx.moveTo(x + r, y);
          cx.arc(x, y, r, 0, TAU);
        }
        cx.globalAlpha = alpha;
        cx.fillStyle = color;
        cx.fill();
      }
      cx.globalAlpha = 1;
      if (introP >= 1 && k > 0 && k < n) {
        const row = Math.floor(k / cols), col = k % cols;
        cx.strokeStyle = MINT; cx.lineWidth = 2; cx.lineJoin = "round";
        cx.beginPath();
        if (col === 0) { cx.moveTo(0, row * cell); cx.lineTo(cw, row * cell); }
        else {
          cx.moveTo(0, (row + 1) * cell); cx.lineTo(col * cell, (row + 1) * cell);
          cx.lineTo(col * cell, row * cell); cx.lineTo(cw, row * cell);
        }
        cx.stroke();
      }
    }

    const TS = [];
    for (let i = 5; i <= 95; i++) TS.push(i / 100);
    function drawCurve(t, o, r) {
      const w = Math.max(260, svg.clientWidth || 0), h = svg.clientHeight || 210;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      clear(svg);
      const pl = 56, pr = 14, pt = 24, pb = 26;
      const nets = TS.map((x) => calc(x, o, r).net);
      let lo = Math.min(0, ...nets), hi = Math.max(0, ...nets);
      const step = niceStep((hi - lo) / 4);
      lo = Math.floor(lo / step) * step;
      hi = Math.ceil(hi / step) * step;
      if (hi === lo) hi = lo + step;
      const X = (v) => pl + ((v - 0.05) / 0.9) * (w - pl - pr);
      const Yv = (v) => pt + ((hi - v) / (hi - lo)) * (h - pt - pb);
      for (let v = lo; v <= hi + step / 2; v += step) {
        svgEl("line", { x1: pl, x2: w - pr, y1: Yv(v), y2: Yv(v), class: Math.abs(v) < step / 2 ? "zero" : "grid" }, svg);
        svgEl("text", { x: pl - 8, y: Yv(v) + 4, "text-anchor": "end" }, svg, eurK(v));
      }
      [0.1, 0.3, 0.5, 0.7, 0.9].forEach((v) => svgEl("text", { x: X(v), y: h - 6, "text-anchor": "middle" }, svg, v.toFixed(1)));
      const pts = TS.map((x, i) => `${X(x).toFixed(1)},${Yv(nets[i]).toFixed(1)}`);
      const base = Yv(clamp(0, lo, hi)).toFixed(1);
      svgEl("path", { d: `M${X(0.05).toFixed(1)},${base}L${pts.join("L")}L${X(0.95).toFixed(1)},${base}Z`, class: "area" }, svg);
      svgEl("path", { d: "M" + pts.join("L"), class: "line" }, svg);
      let bi = 0;
      nets.forEach((v, i) => { if (v > nets[bi]) bi = i; });
      const bx = X(TS[bi]), by = Yv(nets[bi]);
      svgEl("circle", { cx: bx, cy: by, r: 4, class: "peak" }, svg);
      svgEl("text", { x: bx, y: by - 10, class: "peak-lab", "text-anchor": bx > w * 0.7 ? "end" : bx < w * 0.3 ? "start" : "middle" }, svg,
        `peak ${eur(nets[bi])} at ${TS[bi].toFixed(2)}`);
      const c = calc(t, o, r), qx = X(t);
      svgEl("line", { x1: qx, x2: qx, y1: Yv(c.net), y2: h - pb, class: "cur" }, svg);
      svgEl("circle", { cx: qx, cy: Yv(c.net), r: 5.5, class: "cur-dot" }, svg);
      if (animateCurve) {
        animateCurve = false;
        const path = $(".line", svg), len = path.getTotalLength();
        path.style.strokeDasharray = String(len);
        path.style.strokeDashoffset = String(len);
        svg.classList.add("intro");
        requestAnimationFrame(() => requestAnimationFrame(() => {
          path.style.transition = "stroke-dashoffset 1.7s cubic-bezier(0.2, 0.8, 0.2, 1)";
          path.style.strokeDashoffset = "0";
        }));
      } else {
        svg.classList.remove("intro");
      }
    }

    const setFill = (input) => {
      const min = +input.min, max = +input.max;
      input.style.setProperty("--fill", ((100 * (+input.value - min)) / (max - min)).toFixed(1) + "%");
    };
    let liveTimer = 0;
    function update() {
      const t = +inT.value, o = +inO.value, r = +inR.value;
      [inT, inO, inR].forEach(setFill);
      const c = calc(t, o, r);
      out.t.textContent = t.toFixed(2);
      out.o.textContent = "€" + o;
      out.r.textContent = Math.round(r * 100) + "%";
      kpi.k.textContent = fmt(c.k);
      kpi.tp.innerHTML = `${fmt(c.tp)} <small>of ${churners} · ${Math.round((100 * c.tp) / churners)}%</small>`;
      kpi.prec.textContent = c.k ? Math.round((100 * c.tp) / c.k) + "%" : "–";
      kpi.cost.textContent = eur(c.cost);
      kpi.rev.textContent = eur(c.rev);
      kpi.net.textContent = eur(c.net);
      kpi.net.classList.toggle("neg", c.net < 0);
      inT.setAttribute("aria-valuetext", `${t.toFixed(2)}, contacts ${fmt(c.k)} customers`);
      inO.setAttribute("aria-valuetext", `€${o} per contact`);
      inR.setAttribute("aria-valuetext", `${Math.round(r * 100)}% accept`);
      drawDots(c.k);
      drawCurve(t, o, r);
      const isDefault = Math.abs(t - DEF.t) < 1e-9 && o === DEF.o && Math.abs(r - DEF.r) < 1e-9;
      reset.hidden = isDefault;
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => {
        state.textContent = isDefault
          ? "My original assumptions: this is the €49K on my resume."
          : `Contacting ${fmt(c.k)} customers reaches ${fmt(c.tp)} of ${churners} churners and nets an estimated ${eur(c.net)}.`;
      }, 250);
    }
    [inT, inO, inR].forEach((el) => el.addEventListener("input", update));
    reset.addEventListener("click", () => {
      inT.value = DEF.t; inO.value = DEF.o; inR.value = DEF.r;
      update();
      inT.focus();
    });
    onResize(cv.parentElement, () => { layoutDots(); update(); });

    const runIntro = () => {
      if (introP >= 1) return;
      if (!motionOn()) { introP = 1; update(); return; }
      animateCurve = true;
      update();
      const t0 = performance.now();
      const step = (now) => {
        const raw = clamp((now - t0) / 1400, 0, 1);
        introP = 1 - Math.pow(1 - raw, 2);
        drawDots(countAbove(+inT.value));
        if (raw < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (introP < 1 && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); runIntro(); }
      }, { threshold: 0.2 });
      io.observe(root);
    } else {
      introP = 1;
    }
  }

  /* Fig. 3: Dublin rent, with views for the trend, the five-year rise, the backtest and the forecast. */
  function initRent() {
    const root = $("#rentfig");
    if (!root || !D || !D.rent) return;
    const R = D.rent, V = R.values, NA = V.length;     // 73 quarters: Q4 2007 to Q4 2025
    const BT0 = 65, BT = R.backtest.pred;              // Q1 2024 to Q4 2025, predicted blind
    const FC = R.forecast.values;                      // Q1 to Q4 2026, indices NA to NA + 3
    const LOW = 14, FIVE = 52, LAST = NA - 1, SPLIT = 64; // Q2 2011, Q4 2020, Q4 2025, Q4 2023
    const label = (i) => { const k = 3 + i; return `Q${(k % 4) + 1} ${2007 + Math.floor(k / 4)}`; };
    const q1 = (year) => 4 * (year - 2007) - 3;
    const value = (i) => (i <= LAST ? V[i] : FC[i - NA]);
    const chart = $(".rent-chart", root), svg = $("svg", chart), tip = $("#rent-tip"), note = $("#rent-note");
    const btns = $$(".seg-btn", root);
    const seg = $(".seg", root), ind = document.createElement("span");
    ind.className = "seg-ind";
    ind.setAttribute("aria-hidden", "true");
    seg.prepend(ind);
    seg.classList.add("has-ind");
    const placeInd = () => {
      const b = btns.find((x) => x.classList.contains("on"));
      if (!b) return;
      ind.style.width = b.offsetWidth + "px";
      ind.style.height = b.offsetHeight + "px";
      ind.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
    };
    const VIEWS = {
      history: { x0: 0, x1: NA + 3, y0: 800, y1: 2400 },
      five: { x0: 0, x1: NA + 3, y0: 800, y1: 2400 },
      backtest: { x0: q1(2021), x1: NA + 3, y0: 1600, y1: 2300 },
      forecast: { x0: q1(2021), x1: NA + 3, y0: 1600, y1: 2300 },
    };
    const NOTES = {
      history: "Rent fell to €1,002 a month in Q2 2011, then climbed to €2,165 by Q4 2025, 64.9% above where the series starts.",
      five: "From €1,724 in Q4 2020 to €2,165 in Q4 2025: up 25.6% in five years, and 4.3% in the last year alone.",
      backtest: "Trained only on data to Q4 2023, the model predicted the next 8 quarters with a 1.5% average error. Every prediction came in under the real rent: Dublin kept rising faster than a damped trend expects.",
      forecast: "Refit on all 73 quarters, the model forecast €2,186 for Q1 2026, rising to €2,234 by Q4 2026.",
    };
    let mode = "history", view = { ...VIEWS.history }, anim = 0, hover = -1, W = 0, H = 0;
    let introP = motionOn() ? 0 : 1; // the line draws itself the first time the chart is seen
    const pad = { l: 56, r: 18, t: 24, b: 30 };
    const X = (i) => pad.l + ((i - view.x0) / (view.x1 - view.x0)) * (W - pad.l - pad.r);
    const Yv = (v) => pad.t + ((view.y1 - v) / (view.y1 - view.y0)) * (H - pad.t - pad.b);
    const f1 = (v) => v.toFixed(1);

    function render() {
      const box = svg.getBoundingClientRect();
      W = box.width; H = box.height;
      if (!W) return;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      clear(svg);
      const defs = svgEl("defs", {}, svg);
      const clip = svgEl("clipPath", { id: "rent-clip" }, defs);
      svgEl("rect", { x: pad.l, y: pad.t - 8, width: W - pad.l - pad.r + 8, height: H - pad.t - pad.b + 8 }, clip);
      const grad = svgEl("linearGradient", { id: "rent-grad", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      svgEl("stop", { offset: "0%", "stop-color": "#5fe3c4", "stop-opacity": 0.2 }, grad);
      svgEl("stop", { offset: "100%", "stop-color": "#5fe3c4", "stop-opacity": 0 }, grad);

      const step = niceStep((view.y1 - view.y0) / 5);
      for (let v = Math.ceil(view.y0 / step) * step; v <= view.y1 + 0.01; v += step) {
        svgEl("line", { x1: pad.l, x2: W - pad.r, y1: f1(Yv(v)), y2: f1(Yv(v)), class: "grid" }, svg);
        svgEl("text", { x: pad.l - 8, y: f1(Yv(v) + 4), "text-anchor": "end" }, svg, "€" + fmt(v));
      }
      const every = view.x1 - view.x0 > 40 ? 2 : 1;
      for (let yr = 2008; yr <= 2026; yr++) {
        const i = q1(yr);
        if ((yr - 2008) % every || i < view.x0 - 0.01 || i > view.x1 + 0.01) continue;
        svgEl("line", { x1: f1(X(i)), x2: f1(X(i)), y1: H - pad.b, y2: H - pad.b + 4, class: "guide" }, svg);
        svgEl("text", { x: f1(X(i)), y: H - pad.b + 18, "text-anchor": "middle" }, svg, String(yr));
      }

      const g = svgEl("g", { "clip-path": "url(#rent-clip)" }, svg);
      const line = (from, to, f) => {
        let d = "";
        for (let i = from; i <= to; i++) d += (i === from ? "M" : "L") + f1(X(i)) + "," + f1(Yv(f(i)));
        return d;
      };
      const top = pad.t, height = H - pad.t - pad.b, base = f1(Yv(view.y0));
      if (mode === "five") svgEl("rect", { x: X(FIVE), y: top, width: X(LAST) - X(FIVE), height, class: "band" }, g);
      if (mode === "backtest") svgEl("rect", { x: X(SPLIT + 0.5), y: top, width: X(LAST + 0.5) - X(SPLIT + 0.5), height, class: "band-test" }, g);
      if (mode === "forecast") svgEl("rect", { x: X(LAST + 0.5), y: top, width: W, height, class: "band-fc" }, g);

      // During the intro only part of the line is drawn, ending at an interpolated point.
      const upto = introP * LAST, end = Math.floor(upto);
      let path = line(0, end, value), tipX = end;
      if (end < LAST && upto > end) {
        const fr = upto - end;
        tipX = end + fr;
        path += `L${f1(X(tipX))},${f1(Yv(V[end] + (V[end + 1] - V[end]) * fr))}`;
      }
      svgEl("path", { d: path + `L${f1(X(tipX))},${base}L${f1(X(0))},${base}Z`, fill: "url(#rent-grad)" }, g);
      svgEl("path", { d: path, class: "actual" }, g);
      if (introP < 1) return;
      if (mode === "five") svgEl("path", { d: line(FIVE, LAST, value), class: "hl" }, g);

      const dot = (i, v, cls = "dot", r = 4) => svgEl("circle", { cx: f1(X(i)), cy: f1(Yv(v)), r, class: cls }, svg);
      const ann = (s, x, y, cls = "ann", anchor = "start") => svgEl("text", { x: f1(x), y: f1(y), class: cls, "text-anchor": anchor }, svg, s);

      if (mode === "backtest") {
        let d = `M${f1(X(SPLIT))},${f1(Yv(V[SPLIT]))}`;
        for (let i = BT0; i <= LAST; i++) d += `L${f1(X(i))},${f1(Yv(V[i]))}`;
        for (let i = LAST; i >= BT0; i--) d += `L${f1(X(i))},${f1(Yv(BT[i - BT0]))}`;
        svgEl("path", { d: d + "Z", class: "gap" }, g);
        svgEl("path", { d: `M${f1(X(SPLIT))},${f1(Yv(V[SPLIT]))}` + BT.map((v, j) => `L${f1(X(BT0 + j))},${f1(Yv(v))}`).join(""), class: "pred" }, g);
        BT.forEach((v, j) => dot(BT0 + j, v, "pred-dot", 3.5));
        const sx = X(SPLIT + 0.5);
        svgEl("line", { x1: f1(sx), x2: f1(sx), y1: pad.t, y2: H - pad.b, class: "split" }, svg);
        ann("training data ends", sx - 8, pad.t + 12, "ann", "end");
        ann("predicted blind", sx + 8, pad.t + 12);
        ann("average error 1.5%", X(LAST) - 2, H - pad.b - 14, "ann-strong", "end");
      }
      if (mode === "forecast") {
        svgEl("path", { d: `M${f1(X(LAST))},${f1(Yv(V[LAST]))}` + FC.map((v, j) => `L${f1(X(NA + j))},${f1(Yv(v))}`).join(""), class: "fc" }, g);
        FC.forEach((v, j) => dot(NA + j, v, "fc-dot", 3.5));
        ann("2026 forecast", X(LAST + 0.5) + 6, pad.t + 12);
        ann("€2,234 · Q4 2026", X(NA + 3), Yv(FC[0]) + 28, "ann-strong", "end");
      }
      if (mode === "history") {
        dot(0, V[0]); ann("€1,313 · Q4 2007", X(0) + 8, Yv(V[0]) - 12);
        dot(LOW, V[LOW]); ann("€1,002 · Q2 2011", X(LOW), Yv(V[LOW]) + 22, "ann", "middle");
        dot(LAST, V[LAST]); ann("€2,165 · Q4 2025", X(LAST) - 8, Yv(V[LAST]) - 14, "ann-strong", "end");
      }
      if (mode === "five") {
        dot(FIVE, V[FIVE]); ann("€1,724 · Q4 2020", X(FIVE) + 8, Yv(V[FIVE]) + 22);
        dot(LAST, V[LAST]); ann("€2,165 · Q4 2025", X(LAST) - 8, Yv(V[LAST]) - 14, "ann-strong", "end");
        ann("+25.6% in five years", (X(FIVE) + X(LAST)) / 2, Yv(1450), "ann-gold", "middle");
      }

      if (hover >= 0) {
        svgEl("line", { x1: f1(X(hover)), x2: f1(X(hover)), y1: pad.t, y2: H - pad.b, class: "guide" }, svg);
        if (mode === "backtest" && hover >= BT0 && hover <= LAST) dot(hover, BT[hover - BT0], "pred-dot", 5);
        dot(hover, value(hover), hover > LAST ? "fc-dot" : "dot", 5);
      }
    }

    function showTip(i) {
      const maxI = mode === "forecast" ? NA + 3 : LAST;
      i = clamp(Math.round(i), Math.ceil(view.x0), Math.min(maxI, Math.floor(view.x1)));
      if (i !== hover) { hover = i; render(); }
      const v = value(i);
      let html = `<b>${label(i)}</b><br>`;
      html += i > LAST ? `<span class="muted">forecast</span> €${fmt(Math.round(v))}` : `€${fmt(Math.round(v))} <span class="muted">a month</span>`;
      if (mode === "backtest" && i >= BT0 && i <= LAST) {
        const p = BT[i - BT0];
        html += `<br><span class="muted">predicted</span> €${fmt(p)} <span class="muted">(${((100 * (p - v)) / v).toFixed(1).replace("-", "−")}%)</span>`;
      }
      tip.innerHTML = html;
      tip.hidden = false;
      const cr = chart.getBoundingClientRect(), sr = svg.getBoundingClientRect();
      tip.style.left = clamp(X(i) + sr.left - cr.left, 80, cr.width - 80) + "px";
      tip.style.top = Yv(v) + sr.top - cr.top + "px";
    }
    function hideTip() {
      tip.hidden = true;
      if (hover !== -1) { hover = -1; render(); }
    }
    const fromEvent = (e) => {
      const r = svg.getBoundingClientRect();
      showTip(view.x0 + ((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)) * (view.x1 - view.x0));
    };
    svg.addEventListener("pointermove", fromEvent);
    svg.addEventListener("pointerdown", fromEvent);
    svg.addEventListener("pointerleave", hideTip);

    function setMode(m) {
      if (m === mode || !VIEWS[m]) return;
      mode = m;
      btns.forEach((b) => {
        const on = b.dataset.mode === m;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      placeInd();
      note.textContent = NOTES[m];
      tip.hidden = true;
      hover = -1;
      cancelAnimationFrame(anim);
      const from = { ...view }, to = VIEWS[m];
      if (!motionOn()) { view = { ...to }; render(); return; }
      const t0 = performance.now(), dur = 650;
      const step = (now) => {
        const k = clamp((now - t0) / dur, 0, 1);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        for (const key in to) view[key] = from[key] + (to[key] - from[key]) * e;
        render();
        if (k < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    }
    btns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    onResize(svg, render);
    onResize(seg, placeInd);
    fontsReady(() => { render(); placeInd(); });

    const runIntro = () => {
      if (introP >= 1) return;
      if (!motionOn()) { introP = 1; render(); return; }
      const t0 = performance.now();
      const step = (now) => {
        const raw = clamp((now - t0) / 1900, 0, 1);
        introP = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
        if (raw >= 1) svg.classList.add("fresh");
        render();
        if (raw < 1) requestAnimationFrame(step);
        else setTimeout(() => svg.classList.remove("fresh"), 900);
      };
      requestAnimationFrame(step);
    };
    if (introP < 1 && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); runIntro(); }
      }, { threshold: 0.3 });
      io.observe(root);
    } else {
      introP = 1;
    }
  }

  /* Fig. 4: the salary it takes, at whatever share of income you choose. */
  function initSalary() {
    const root = $("#salary");
    if (!root || !D || !D.rent) return;
    const beds = D.rent.beds;
    const wrap = $("#sal-bars"), input = $("#sal-share"), out = $("#sal-out");
    const scale = Math.max(...beds.map((b) => b[1])) * 12 / +input.min;
    wrap.innerHTML = beds.map(([name, rent]) =>
      `<div class="sal-row${name.startsWith("Dublin") ? " sal-avg" : ""}">` +
      `<span class="sal-name">${name}<small>€${fmt(Math.round(rent))} a month</small></span>` +
      `<span class="sal-track"><span class="sal-bar"></span></span><span class="sal-val"></span></div>`).join("");
    const rows = $$(".sal-row", wrap);
    // First view: bars grow from zero and the salaries count up with them.
    let grown = !motionOn() || !("IntersectionObserver" in window);
    const update = (k = 1) => {
      const share = +input.value;
      out.textContent = Math.round(share * 100) + "%";
      input.style.setProperty("--fill", ((100 * (share - +input.min)) / (+input.max - +input.min)).toFixed(1) + "%");
      input.setAttribute("aria-valuetext", `${Math.round(share * 100)}% of income`);
      beds.forEach(([, rent], i) => {
        const salary = Math.round((rent * 12) / share / 100) * 100;
        $(".sal-bar", rows[i]).style.width = grown ? ((100 * salary) / scale).toFixed(2) + "%" : "0%";
        $(".sal-val", rows[i]).textContent = "€" + fmt(Math.round((salary * k) / 100) * 100);
      });
    };
    input.addEventListener("input", () => update());
    update(grown ? 1 : 0);
    if (grown) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      grown = true;
      const bars = rows.map((r) => $(".sal-bar", r));
      bars.forEach((b, i) => { b.style.transitionDuration = "1.2s"; b.style.transitionDelay = i * 110 + "ms"; });
      update(0);
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / 1500, 0, 1);
        update(1 - Math.pow(1 - k, 3));
        if (k < 1) requestAnimationFrame(step);
        else bars.forEach((b) => { b.style.transitionDuration = ""; b.style.transitionDelay = ""; });
      };
      requestAnimationFrame(step);
    }, { threshold: 0.3 });
    io.observe(root);
  }

  /* Toolkit: each skill lists where it was used. */
  function initToolkit() {
    const list = $("#tk-list");
    if (!list) return;
    const NAMES = {
      hgs: ["HGS", "#hgs"], hrr: ["HRR Infra", "#hrr"], graphx: ["GraphX", "#graphx"],
      churn: ["Churn study", "#churn"], rent: ["Dublin rent study", "#rent"], cyber: ["Cyberbullying paper", "#cyber"],
    };
    const chips = $$(".chip");
    const show = (chip) => {
      chips.forEach((c) => c.classList.toggle("on", c === chip));
      list.innerHTML = (chip.dataset.uses || "").split(/\s+/).filter((u) => NAMES[u])
        .map((u) => `<a href="${NAMES[u][1]}">${NAMES[u][0]}</a>`).join(" · ");
    };
    chips.forEach((c) => {
      c.addEventListener("mouseenter", () => show(c));
      c.addEventListener("focus", () => show(c));
      c.addEventListener("click", () => show(c));
    });
    const first = chips.find((c) => c.textContent.trim() === "Python");
    if (first) show(first);
  }

  function initCopy() {
    const btn = $("#copy-email");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      const email = btn.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
        btn.textContent = "Copied ✓";
      } catch (e) {
        btn.textContent = email;
      }
      setTimeout(() => { btn.textContent = "Copy email"; }, 2200);
    });
  }

  /* Headings rise in word by word (the hero name letter by letter). The split copy is hidden from
     screen readers, which read an unsplit copy instead. */
  function initSplit() {
    if (!motionOn()) return;
    $$("[data-split]").forEach((el) => {
      const chars = el.dataset.split === "chars";
      const plain = el.cloneNode(true);
      $$(".sr-only", plain).forEach((n) => n.remove());
      $$("br", plain).forEach((n) => n.replaceWith(" "));
      let i = 0;
      const walk = (node) => {
        Array.from(node.childNodes).forEach((child) => {
          if (child.nodeType === 3) {
            if (!child.textContent.trim()) return;
            const frag = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement("span");
              w.className = "w";
              w.setAttribute("aria-hidden", "true");
              (chars ? Array.from(part) : [part]).forEach((piece) => {
                const s = document.createElement("span");
                s.className = "wi";
                s.style.setProperty("--i", i++);
                s.textContent = piece;
                w.appendChild(s);
              });
              frag.appendChild(w);
            });
            child.replaceWith(frag);
          } else if (child.nodeType === 1 && child.tagName !== "BR" && !child.classList.contains("sr-only")) {
            walk(child);
          }
        });
      };
      walk(el);
      const sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = plain.textContent.replace(/\s+/g, " ").trim();
      el.prepend(sr);
      el.classList.add("is-split");
    });
  }

  function initStagger() {
    $$("[data-stagger]").forEach((p) => Array.from(p.children).forEach((c, i) => c.style.setProperty("--i", i)));
  }

  /* Hero background: a field of dots that ripples slowly and parts around the cursor. */
  function initField() {
    const hero = $(".hero");
    if (!hero) return;
    const cv = document.createElement("canvas");
    cv.className = "field";
    cv.setAttribute("aria-hidden", "true");
    hero.prepend(cv);
    const ctx = cv.getContext("2d");
    const MINT = cssVar("--mint", "#5fe3c4");
    let W = 0, H = 0, dpr = 1, gap = 26, cols = 0, rows = 0, visible = false, raf = 0;
    let mx = -1e4, my = -1e4, near = 0, target = 0;
    const hot = [];
    const layout = () => {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      gap = W < 700 ? 30 : 26;
      cols = Math.ceil(W / gap) + 1;
      rows = Math.ceil(H / gap) + 1;
    };
    const draw = (now) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const t = now * 0.001, R = 160, R2 = R * R;
      hot.length = 0;
      ctx.fillStyle = "#ffffff";
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let x = i * gap + (j % 2 ? gap / 2 : 0), y = j * gap;
          const wave = Math.sin(x * 0.011 + t * 0.9) * Math.cos(y * 0.012 - t * 0.7);
          y += wave * 5;
          let a = 0.075 + wave * 0.04;
          const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
          if (near > 0.01 && d2 < R2) {
            const d = Math.sqrt(d2) || 1, f = (1 - d / R) * near;
            x += (dx / d) * f * f * 30;
            y += (dy / d) * f * f * 30;
            if (f > 0.08) { hot.push(x, y, f); continue; }
            a += f * 0.4;
          }
          ctx.globalAlpha = a;
          ctx.fillRect(x - 0.65, y - 0.65, 1.3, 1.3);
        }
      }
      ctx.fillStyle = MINT;
      for (let k = 0; k < hot.length; k += 3) {
        const f = hot[k + 2], s = 1.4 + f * 2.2;
        ctx.globalAlpha = Math.min(1, 0.25 + f * 0.9);
        ctx.fillRect(hot[k] - s / 2, hot[k + 1] - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    };
    const loop = (now) => {
      raf = 0;
      near += (target - near) * 0.06;
      draw(now);
      if (visible && motionOn() && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf && visible && motionOn() && W) raf = requestAnimationFrame(loop); };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      target = my > 0 && my < H ? 1 : 0;
    }, { passive: true });
    doc.addEventListener("mouseleave", () => { target = 0; });
    document.addEventListener("visibilitychange", start);
    onVisible(hero, (v) => { visible = v; start(); });
    onResize(cv, () => { layout(); start(); });
    motionSubs.push((on) => { if (on) start(); });
  }

  /* A soft ring follows the mouse and grows over anything clickable (mouse only; the real cursor stays). */
  function initCursor() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const ring = document.createElement("div");
    ring.className = "cursor";
    ring.setAttribute("aria-hidden", "true");
    ring.innerHTML = "<i></i>";
    document.body.appendChild(ring);
    const HOT = "a, button, .chip, input, label.ctl, .seg-btn";
    const OFF = "#fig0 canvas, .rent-chart svg, #sim-dots, #sim-curve";
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, seen = false;
    const tick = () => {
      raf = 0;
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      ring.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(tx - x) > 0.2 || Math.abs(ty - y) > 0.2) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY;
      if (!seen) { x = tx; y = ty; seen = true; }
      const el = e.target instanceof Element ? e.target : null;
      ring.classList.add("on");
      ring.classList.toggle("hot", !!(el && el.closest(HOT)));
      ring.classList.toggle("hide", !!(el && el.closest(OFF)));
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    doc.addEventListener("mouseleave", () => ring.classList.remove("on"));
    window.addEventListener("pointerdown", () => ring.classList.add("down"));
    window.addEventListener("pointerup", () => ring.classList.remove("down"));
  }

  /* Cards light up around the cursor. */
  function initSpotlight() {
    $$(".finding, .fig, .card-study, .edu, .fig0 .frame").forEach((el) => el.classList.add("spot"));
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.addEventListener("pointermove", (e) => {
      const el = e.target instanceof Element ? e.target.closest(".spot") : null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", Math.round(e.clientX - r.left) + "px");
      el.style.setProperty("--my", Math.round(e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* Buttons lean towards the cursor. */
  function initMagnetic() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    $$(".btn").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        if (!motionOn()) return;
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${(dx * 0.2).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }

  /* The hero photo tilts towards the cursor, with a glare that follows it. */
  function initTilt() {
    const fig = $(".hero-photo"), frame = fig && $(".photo-frame", fig);
    if (!frame || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    fig.addEventListener("pointermove", (e) => {
      if (!motionOn()) return;
      const r = frame.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) / r.width, 0, 1), py = clamp((e.clientY - r.top) / r.height, 0, 1);
      frame.classList.add("tilting");
      frame.style.transform = `perspective(900px) rotateY(${((px - 0.5) * 12).toFixed(2)}deg) rotateX(${((0.5 - py) * 10).toFixed(2)}deg) scale(1.02)`;
      frame.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      frame.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      // Depth: the portrait follows the cursor a little, the backdrop moves the other way.
      frame.style.setProperty("--dx", ((px - 0.5) * 2).toFixed(3));
      frame.style.setProperty("--dy", ((py - 0.5) * 2).toFixed(3));
    });
    fig.addEventListener("pointerleave", () => {
      frame.classList.remove("tilting");
      frame.style.transform = "";
      frame.style.removeProperty("--dx");
      frame.style.removeProperty("--dy");
    });
  }

  /* Scroll depth: the hero layers drift at different speeds, and the big name fills in at the end. */
  function initParallax() {
    const photo = $(".hero-photo"), copy = $(".hero-copy"), big = $(".bigname span");
    let queued = false;
    const update = () => {
      queued = false;
      const y = window.scrollY, on = motionOn(), near = y < window.innerHeight * 1.5;
      const field = $(".hero .field");
      if (photo) photo.style.translate = on && near ? `0 ${(y * 0.12).toFixed(1)}px` : "";
      if (copy) copy.style.translate = on && near ? `0 ${(y * -0.04).toFixed(1)}px` : "";
      if (field) field.style.translate = on && near ? `0 ${(y * 0.35).toFixed(1)}px` : "";
      if (big) {
        // 0% when the name first appears, 100% when the page is scrolled to the very end.
        const top = big.getBoundingClientRect().top + y, end = doc.scrollHeight - window.innerHeight;
        const p = clamp((y + window.innerHeight - top) / Math.max(1, end + window.innerHeight - top), 0, 1);
        big.style.setProperty("--fill", (on ? p * 100 : 100).toFixed(1) + "%");
      }
    };
    window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    motionSubs.push(update);
    update();
  }

  /* Nav links roll up to a mint copy of themselves on hover. */
  function initRoll() {
    $$(".nav-links a, .footer a").forEach((a) => {
      const tn = Array.from(a.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim());
      if (!tn) return;
      const text = tn.textContent.trim(), trailing = /\s$/.test(tn.textContent);
      const roll = document.createElement("span"), a1 = document.createElement("span"), a2 = document.createElement("span");
      roll.className = "roll";
      a1.textContent = text;
      a2.textContent = text;
      a2.setAttribute("aria-hidden", "true");
      roll.append(a1, a2);
      a.replaceChild(roll, tn);
      if (trailing) roll.after(document.createTextNode(" "));
    });
  }

  /* The big name at the foot of the page is sized to fill its width. */
  function initBigName() {
    const box = $(".bigname"), span = box && $("span", box);
    if (!span) return;
    const fit = () => {
      const avail = (box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) * 2) * 0.98;
      let fs = 100;
      for (let k = 0; k < 3; k++) { // a few passes, since glyph widths don't scale perfectly with size
        span.style.fontSize = fs + "px";
        const w = span.offsetWidth;
        if (!w || avail <= 0) return;
        fs = Math.max(30, (fs * avail) / w);
      }
      span.style.fontSize = fs.toFixed(1) + "px";
    };
    onResize(box, fit);
    fontsReady(fit);
  }

  const init = () => {
    [initMotionToggle, initSplit, initStagger, initOdometers, initEnter, initReveal, initNav, initRoles, initRibbons,
      initField, initCursor, initSpotlight, initMagnetic, initTilt, initParallax, initRoll, initBigName,
      initFig0, initSim, initRent, initSalary, initToolkit, initCopy].forEach((fn) => {
      try { fn(); } catch (err) { console.error(fn.name, err); }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
