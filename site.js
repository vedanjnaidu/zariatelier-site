/* ==========================================================================
   ZARI ATELIER — site.js (v2)
   One motion language: power4.out for reveals, expo.inOut for transitions.
   No JS, no GSAP, or reduced motion = a static, readable page.
   ========================================================================== */
{
  window.__zari = true;

  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const store = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
    del: (k) => { try { sessionStorage.removeItem(k); } catch {} },
  };

  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (!hasGsap) html.classList.remove("motion", "show-loader", "is-entering");
  const MOTION = hasGsap && html.classList.contains("motion");
  const FINE = matchMedia("(pointer: fine)").matches;
  const EASE = "power4.out";
  const EASE_IO = "expo.inOut";

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    // Phones: the address bar showing/hiding must not re-measure pinned sections (stops jumps)
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (window.SplitText) gsap.registerPlugin(SplitText);
  }

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (MOTION && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollToEl = (el) => {
    if (!el) return;
    lenis ? lenis.scrollTo(el, { offset: -70, duration: 1.4 }) : el.scrollIntoView({ behavior: MOTION ? "smooth" : "auto" });
  };

  /* ---------- Header ---------- */
  const header = $("[data-header]");
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle("is-solid", y > 40);
      const menuOpen = document.body.classList.contains("menu-open");
      header.classList.toggle("is-hidden", !menuOpen && y > 240 && y > lastY + 2);
      if (y < lastY - 2) header.classList.remove("is-hidden");
    }
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menu ---------- */
  const menu = $("[data-menu]");
  const menuBtn = $("[data-menu-btn]");
  const mainEl = $("main");
  const setMenu = (open) => {
    if (!menu || !menuBtn) return;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menu.inert = !open;
    if (mainEl) mainEl.inert = open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-open", open);
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) setTimeout(() => $("a", menu)?.focus({ preventScroll: true }), 300);
  };
  if (menu) {
    menu.inert = true;
    const imgs = $$("[data-menu-img]", menu);
    const links = $$("[data-menu-link]", menu);
    const showImg = (i) => imgs.forEach((im) => im.classList.toggle("is-on", im.dataset.menuImg === String(i)));
    const current = links.find((l) => l.getAttribute("aria-current") === "page");
    const reset = () => showImg(current ? current.dataset.menuLink : 0);
    reset();
    links.forEach((l) => {
      l.addEventListener("pointerenter", () => showImg(l.dataset.menuLink));
      l.addEventListener("focus", () => showImg(l.dataset.menuLink));
    });
    $(".menu__list", menu)?.addEventListener("pointerleave", reset);
  }
  menuBtn?.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu?.classList.contains("is-open")) { setMenu(false); menuBtn.focus(); }
  });

  /* ---------- Page transitions ---------- */
  const curtain = $(".curtain");
  const curtainMark = curtain && $(".wordmark", curtain);
  const curtainThread = curtain && $(".curtain__thread", curtain);
  const curtainArt = curtain && $(".curtain__art", curtain);
  const leave = (href) => {
    store.set("zari-nav", "1");
    if (menu?.classList.contains("is-open")) setMenu(false);
    const tl = gsap.timeline({ onComplete: () => { location.href = href; } })
      .fromTo(curtain, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: EASE_IO });
    if (curtainArt) {
      const art = makeThreadArt(curtainArt, monogramStrokes(curtainArt), { step: 3, fly: 0.35, wave: 16, yaw: 0.8, pitch: 0.35, spin: 2.6, turns: 7 });
      gsap.ticker.add((t, dt) => art.draw(dt / 1000));
      tl.to(art.st, { progress: 1, duration: 0.95, ease: "power1.inOut" }, 0.2)
        .to(art.st, { settle: 1, duration: 0.45, ease: "power2.out" }, ">-0.15")
        .to({}, { duration: 0.12 });
    }
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || !MOTION || !curtain) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const raw = a.getAttribute("href");
    if (!raw || raw.startsWith("#") || a.target === "_blank" || a.hasAttribute("download") || (/^[a-z]+:/i.test(raw) && !/^https?:/i.test(raw))) return;
    const url = new URL(a.href, location.href);
    if (url.host !== location.host || url.protocol !== location.protocol) return;
    if (url.pathname === location.pathname) {
      if (url.hash) return;
      e.preventDefault(); scrollToEl(document.body); return;
    }
    e.preventDefault();
    leave(url.href);
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (menu?.classList.contains("is-open")) setMenu(false);
    scrollToEl(target);
  });
  const enterCurtain = () => {
    store.del("zari-nav");
    if (!html.classList.contains("is-entering") || !curtain) return 0;
    let tick = null, art = null;
    if (curtainArt) {
      art = makeThreadArt(curtainArt, monogramStrokes(curtainArt), { step: 3, wave: 16, yaw: 0.8, pitch: 0.35, spin: 2.6, turns: 7, complete: true });
      tick = (t, dt) => art.draw(dt / 1000);
      gsap.ticker.add(tick);
    }
    const tl = gsap.timeline({ onComplete: () => {
      html.classList.remove("is-entering");
      if (tick) gsap.ticker.remove(tick);
      gsap.set([curtain, curtainMark, curtainThread, curtainArt], { clearProps: "all" });
    } });
    tl.set(curtain, { clipPath: "inset(0% 0% 0% 0%)" });
    if (art) tl.to(art.st, { settle: 0, duration: 0.6, ease: "power2.in" }, 0.15).to(art.st, { alpha: 0, duration: 0.45 }, 0.4);
    tl.to(curtain, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.9, ease: EASE_IO }, 0.45);
    return 0.75;
  };
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && curtain && hasGsap) {
      gsap.set([curtain, curtainMark, curtainThread], { clearProps: "all" });
      html.classList.remove("is-entering");
      lenis?.start();
    }
  });

  /* ---------- Reveals ---------- */
  const show = (el) => gsap.set(el, { visibility: "visible" });
  const initSplits = () => {
    $$("[data-split]").forEach((el) => {
      if (!window.SplitText) return show(el);
      SplitText.create(el, {
        type: "lines", mask: "lines", autoSplit: true,
        onSplit(self) {
          show(el);
          return gsap.from(self.lines, { yPercent: 110, duration: 1.3, ease: EASE, stagger: 0.1, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        },
      });
    });
  };
  const initReveals = () => {
    $$("[data-reveal]").forEach((el) => {
      const type = el.dataset.reveal;
      show(el);
      const st = { trigger: el, start: "top 88%", once: true };
      if (type === "mask") {
        const img = $("img", el);
        gsap.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: EASE_IO, scrollTrigger: st });
        if (img && !img.hasAttribute("data-parallax")) gsap.fromTo(img, { scale: 1.2 }, { scale: 1, duration: 1.9, ease: EASE, scrollTrigger: st });
      } else if (type === "stitch-v") {
        gsap.fromTo(el, { scaleY: 0 }, { scaleY: 1, duration: 1.6, ease: EASE_IO, scrollTrigger: st });
      } else if (type === "medal") {
        gsap.fromTo(el, { scale: 0.6, rotation: -25, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 1.6, ease: "expo.out", scrollTrigger: st });
      } else if (type === "stagger") {
        gsap.from(el.children, { y: 28, autoAlpha: 0, duration: 1.1, ease: EASE, stagger: 0.1, scrollTrigger: st });
      } else {
        gsap.from(el, { y: 24, autoAlpha: 0, duration: 1.1, ease: EASE, scrollTrigger: st });
      }
    });
    $$("[data-parallax]").forEach((el) => {
      const n = parseFloat(el.dataset.parallax) || 6;
      gsap.fromTo(el, { yPercent: -n }, { yPercent: n, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
    $$(".show__word span").forEach((el) => {
      gsap.fromTo(el, { xPercent: 10 }, { xPercent: -10, ease: "none", scrollTrigger: { trigger: el.closest("section"), start: "top bottom", end: "bottom top", scrub: true } });
    });
    $$("[data-draw]").forEach((svg) => {
      show(svg);
      const lines = $$("path, ellipse, circle:not(.berry)", svg);
      lines.forEach((p) => { const len = p.getTotalLength ? p.getTotalLength() : 100; gsap.set(p, { strokeDasharray: len, strokeDashoffset: len }); });
      gsap.timeline({ scrollTrigger: { trigger: svg, start: "top 90%", end: "bottom 50%", scrub: 1 } })
        .to(lines, { strokeDashoffset: 0, ease: "none", stagger: 0.04, duration: 1 })
        .from($$(".berry", svg), { scale: 0, transformOrigin: "50% 50%", stagger: 0.02, duration: 0.3 }, 0.4);
    });
  };

  /* ---------- Floating garment: tilt toward the pointer, slow float, moving light ---------- */
  const initTilt = () => {
    $$("[data-tilt]").forEach((wrap) => {
      const body = $(".obj__body", wrap);
      const shadow = $(".obj__shadow", wrap);
      const float = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut", duration: 3.4 } })
        .to(body, { y: -12 }, 0)
        .to(shadow, { scaleX: 0.86, opacity: 0.75 }, 0);
      let sway = null;
      if (FINE) {
        const rx = gsap.quickTo(body, "rotationX", { duration: 1.4, ease: "power3" });
        const ry = gsap.quickTo(body, "rotationY", { duration: 1.4, ease: "power3" });
        const zone = wrap.closest("section") || wrap;
        zone.addEventListener("pointermove", (e) => {
          const r = zone.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 14);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
        });
        zone.addEventListener("pointerleave", () => { rx(0); ry(0); });
      } else {
        sway = gsap.fromTo(body, { rotationY: -6 }, { rotationY: 6, duration: 4.5, yoyo: true, repeat: -1, ease: "sine.inOut" });
      }
      ScrollTrigger.create({
        trigger: wrap, start: "top bottom", end: "bottom top",
        onToggle: (st) => { st.isActive ? float.play() : float.pause(); if (sway) st.isActive ? sway.play() : sway.pause(); },
      });
    });
  };

  /* ---------- Home: opening ---------- */
  const heroIn = (delay = 0, fromLoader = false) => {
    const hero = $(".hero");
    if (!hero) return;
    const objEl = $(".obj--hero", hero);
    const title = $(".hero__title", hero);
    const bits = $$("[data-hero]", hero);
    gsap.set(bits, { visibility: "visible" });
    const tl = gsap.timeline({ delay });
    if (objEl) tl.fromTo(objEl, { autoAlpha: 0, y: 90, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 2.2, ease: "expo.out" }, 0);
    if (!fromLoader && title) {
      gsap.set(title, { visibility: "visible" });
      if (window.SplitText) {
        const split = SplitText.create($(".hero__word", title), { type: "chars", mask: "chars" });
        tl.from(split.chars, { yPercent: 108, duration: 1.4, ease: EASE, stagger: 0.07 }, 0.25);
      }
    }
    tl.from(bits, { y: 20, autoAlpha: 0, duration: 1.2, ease: EASE, stagger: 0.08 }, fromLoader ? 0.35 : 0.7);
    $$("[data-draw-in]", hero).forEach((svg) => {
      const lines = $$("path, ellipse, circle:not(.berry)", svg);
      lines.forEach((p) => { const len = p.getTotalLength ? p.getTotalLength() : 100; gsap.set(p, { strokeDasharray: len, strokeDashoffset: len }); });
      tl.to(lines, { strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut", stagger: 0.05 }, fromLoader ? 0.4 : 0.8)
        .from($$(".berry", svg), { scale: 0, transformOrigin: "50% 50%", duration: 0.5, stagger: 0.03, ease: "back.out(2)" }, "-=1");
    });

    // Scrolling away: the polo lifts and recedes, the copy fades (desktop)
    if (objEl) gsap.to(objEl, { yPercent: -6, scale: 0.94, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    gsap.matchMedia().add("(min-width: 900px)", () => {
      gsap.to($(".hero__copy", hero), { yPercent: -16, autoAlpha: 0.1, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    });
  };

  /* ==========================================================================
     Thread art: a 3D spool of gold thread unwinds and stitches a shape.
     Each point of the shape starts wound on a spinning spool; as `progress` grows, points are
     released in order and fly to their place. While it works the whole scene sways in 3D and the
     thread breathes in depth; `settle` (0 to 1) brings everything flat and face-on, exactly on the
     2D shape. Drawn on a canvas with simple perspective and depth shading: no library, no download.
     ========================================================================== */
  const GLYPHS = {
    Z: [[[0.04, 0], [0.96, 0], [0.04, 1], [0.96, 1]]],
    A: [[[0, 1], [0.5, 0], [1, 1]], [[0.2, 0.66], [0.8, 0.66]]],
    R: [[[0.1, 1], [0.1, 0], [0.5, 0.01], ...Array.from({ length: 11 }, (_, k) => { const a = -Math.PI / 2 + (Math.PI * k) / 10; return [0.5 + 0.29 * Math.cos(a), 0.265 + 0.255 * Math.sin(a)]; }), [0.1, 0.52]], [[0.42, 0.52], [0.96, 1]]],
    I: [[[0.5, 0], [0.5, 1]]],
  };
  const glyphStrokes = (ch, box) => (GLYPHS[ch] || []).map((st) => st.map(([u, v]) => [box.l + u * box.w, box.t + v * box.h]));

  const makeThreadArt = (canvas, strokes, opt = {}) => {
    const o = Object.assign({ step: 4, fly: 0.7, wave: 26, yaw: 0.55, pitch: 0.28, spin: 1.5, turns: 10, D: 900, width: 1.5 }, opt);
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, cy = H / 2;

    // Resample every stroke into evenly spaced points. A point whose incoming segment is a jump between strokes is "travel".
    const P = [];
    strokes.forEach((stk) => {
      stk.forEach((pt, k) => {
        if (k === 0) { P.push({ x: pt[0], y: pt[1], travel: P.length > 0 }); return; }
        const [x0, y0] = stk[k - 1], dx = pt[0] - x0, dy = pt[1] - y0, n = Math.max(1, Math.round(Math.hypot(dx, dy) / o.step));
        for (let j = 1; j <= n; j++) P.push({ x: x0 + (dx * j) / n, y: y0 + (dy * j) / n, travel: false });
      });
    });
    const N = P.length;
    const R = o.spoolR || Math.min(W, H) * 0.08, SH = o.spoolH || Math.min(W, H) * 0.22;
    P.forEach((p, i) => { const u = i / Math.max(1, N - 1); p.a = u * o.turns * Math.PI * 2; p.sy = (u - 0.5) * SH; p.rel = null; });

    const st = { progress: 0, settle: 0, alpha: 1, t: 0 };
    if (o.complete) { st.progress = 1; st.settle = 1; P.forEach((p) => { p.rel = -99; }); }
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const B = 6;
    const draw = (dt) => {
      st.t += dt;
      const t = st.t, k = 1 - st.settle;
      const released = Math.floor(st.progress * N);
      const yaw = o.yaw * Math.sin(t * 0.9) * k, pitch = o.pitch * Math.cos(t * 0.7) * k;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const S = [];
      for (let i = 0; i < N; i++) {
        const p = P[i];
        if (i < released && p.rel === null) p.rel = t;
        const m = p.rel === null ? 0 : ease(Math.min(1, (t - p.rel) / o.fly));
        const ang = p.a + t * o.spin;                                     // the spool keeps turning
        const sx = R * Math.cos(ang), sz = R * Math.sin(ang);
        const wave = Math.sin(i * 0.09 + t * 2.2) * o.wave * k;            // the thread breathes in depth
        const X = sx + (p.x - cx - sx) * m, Y = p.sy + (p.y - cy - p.sy) * m, Z = sz + (wave - sz) * m;
        const x1 = X * cyw + Z * syw, z1 = -X * syw + Z * cyw;            // sway around Y
        const y1 = Y * cp - z1 * sp, z2 = Y * sp + z1 * cp;               // and around X
        const f = o.D / (o.D + z2);
        S.push([cx + x1 * f, cy + y1 * f, z2, m]);
      }
      ctx.clearRect(0, 0, W, H);
      if (st.alpha <= 0.01) return;
      ctx.globalAlpha = st.alpha;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      const buckets = Array.from({ length: B }, () => []);
      const zr = Math.max(R, o.wave) * 1.2;
      for (let i = 1; i < N; i++) {
        if (P[i].travel && S[i][3] > 0.5) continue;                         // jumps between letters vanish once settled
        const z = (S[i][2] + S[i - 1][2]) / 2;
        const b = Math.min(B - 1, Math.max(0, Math.floor(((zr - z) / (2 * zr)) * B)));
        buckets[b].push(i);
      }
      buckets.forEach((seg, b) => {
        if (!seg.length) return;
        const near = b / (B - 1);
        ctx.beginPath();
        seg.forEach((i) => { ctx.moveTo(S[i - 1][0], S[i - 1][1]); ctx.lineTo(S[i][0], S[i][1]); });
        ctx.strokeStyle = `rgba(214,174,112,${0.05 + near * 0.08})`;
        ctx.lineWidth = o.width * (3 + near * 3.5);
        ctx.stroke();                                                       // soft glow
        ctx.strokeStyle = `rgba(222,184,122,${0.4 + near * 0.6})`;
        ctx.lineWidth = o.width * (0.6 + near * 0.9);
        ctx.stroke();                                                       // the thread
      });
      if (released > 0 && released < N) {                                  // a glint where the thread is being laid
        const h = S[released - 1];
        const g = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], 14);
        g.addColorStop(0, "rgba(255,240,210,0.95)"); g.addColorStop(1, "rgba(255,240,210,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h[0], h[1], 14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    return { st, draw };
  };

  // The monogram for page changes: a stitched ring with a Z inside
  const monogramStrokes = (canvas) => {
    const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
    const cx = W / 2, cy = H / 2, r = Math.max(46, Math.min(84, Math.min(W, H) * 0.09));
    const ring = Array.from({ length: 73 }, (_, k) => { const a = -Math.PI / 2 + (Math.PI * 2 * k) / 72; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    const z = glyphStrokes("Z", { l: cx - r * 0.46, t: cy - r * 0.5, w: r * 0.92, h: r });
    return [ring, ...z];
  };

  // Opening: the spool unwinds into Z-A-R-I in 3D; the % is real (fonts + the hero polo).
  // When the stitching settles flat, it becomes the real "ZARI" text, which glides into the hero.
  const intro = () => new Promise((resolve) => {
    const L = $(".loader");
    if (!L || !html.classList.contains("show-loader")) return resolve(false);
    window.scrollTo(0, 0);
    const word = $(".loader__word", L);
    const letters = $$(".loader__word i", L);
    const title = $(".hero__title");
    const target = $(".hero__word");
    const pct = $(".loader__pct", L);
    const canvas = $(".thread-art", L);
    const cs = getComputedStyle(title);
    Object.assign(word.style, { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight });
    gsap.set(word, { xPercent: -50, yPercent: -50, x: 0, y: 0, opacity: 0 });
    gsap.set(letters, { y: 0, yPercent: 0 });

    const start = () => {
      // Measure the real letters so the thread lands exactly on them
      const mctx = document.createElement("canvas").getContext("2d");
      mctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize);
      const strokes = [];
      letters.forEach((el) => {
        const ch = el.textContent.trim(), r = el.getBoundingClientRect(), m = mctx.measureText(ch);
        const fa = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent, fd = m.fontBoundingBoxDescent || 0;
        const baseline = r.top + (lh - (fa + fd)) / 2 + fa;
        const left = r.left - (m.actualBoundingBoxLeft || 0), right = r.left + (m.actualBoundingBoxRight || m.width);
        const top = baseline - m.actualBoundingBoxAscent;
        strokes.push(...glyphStrokes(ch, { l: left, t: top, w: right - left, h: baseline - top }));
      });
      const art = makeThreadArt(canvas, strokes, { width: Math.max(1.2, parseFloat(cs.fontSize) / 70) });
      const tick = (time, dt) => art.draw(dt / 1000);
      gsap.ticker.add(tick);

      let ready = false, finished = false, move = null, heroStarted = false;
      const startHero = (d) => { if (!heroStarted) { heroStarted = true; heroIn(d, true); } };
      const finish = () => {
        if (finished) return;
        finished = true;
        gsap.ticker.remove(tick);
        gsap.set(title, { visibility: "visible" });
        html.classList.remove("show-loader");
        resolve(true);
      };
      const setP = () => { pct.textContent = String(Math.round(art.st.progress * 100)); };
      const tl = gsap.timeline({ onComplete: () => setTimeout(finish, 1700) });
      tl.to(".loader__meta", { opacity: 1, duration: 0.5 }, 0)
        .fromTo(canvas, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0)
        .to(art.st, { progress: 0.84, duration: 2.3, ease: "power1.inOut", onUpdate: setP }, 0.5)
        .addPause("+=0", () => { if (ready) gsap.delayedCall(0, () => tl.play()); })
        .to(art.st, { progress: 1, duration: 0.5, ease: "power2.out", onUpdate: setP })
        .addLabel("settle")
        .to(art.st, { settle: 1, duration: 1.2, ease: "power3.inOut" }, "settle")       // turns face-on and flattens
        .to(".loader__meta", { opacity: 0, duration: 0.4 }, "settle")
        .addLabel("text", "settle+=1.1")
        .to(word, { opacity: 1, duration: 0.6, ease: "power2.out" }, "text")             // the thread becomes the type
        .to(art.st, { alpha: 0, duration: 0.6, ease: "power2.in" }, "text+=0.1")
        .addLabel("move", "text+=0.75")
        .add(() => {
          const a = word.getBoundingClientRect(), b = target.getBoundingClientRect();
          move = gsap.to(word, { x: `+=${b.left - a.left}`, y: `+=${b.top - a.top}`, duration: 1.4, ease: EASE_IO, onComplete: finish });
          gsap.to(".loader__bg", { opacity: 0, duration: 1.4, ease: "power2.inOut", delay: 0.1 });
          startHero(0.35);
        }, "move");

      const heroImg = $(".obj--hero img");
      Promise.race([
        Promise.all([document.fonts.ready, heroImg && heroImg.decode ? heroImg.decode().catch(() => {}) : null]),
        new Promise((r) => setTimeout(r, 6000)),
      ]).then(() => { ready = true; if (tl.paused()) tl.play(); });

      const skip = () => {
        if (finished) return;
        tl.kill(); move?.kill();
        startHero(0);
        finish();
      };
      L.addEventListener("click", skip, { once: true });
      window.addEventListener("keydown", skip, { once: true });
    };
    // The letters must be measured in the final font
    Promise.race([document.fonts.load(`${cs.fontWeight} ${cs.fontSize} Cinzel`), new Promise((r) => setTimeout(r, 1500))]).then(start, start);
  });

  /* ---------- Home: the study (pinned, the polo turns) ---------- */
  const initStudy = () => {
    const stage = $(".study__stage");
    if (!stage || !MOTION) return;
    gsap.matchMedia().add("all", () => {   // desktop and phones
      const ch = $$(".st-ch", stage);
      const list = $$(".study__list li", stage);
      const front = $('[data-s="front"]', stage), buttons = $('[data-s="buttons"]', stage);
      const back = $('[data-s="back"]', stage), side = $('[data-s="side"]', stage);
      const num = $(".st-index__num", stage), fill = $(".st-index__fill", stage);
      const total = ch.length;
      gsap.set(ch, { autoAlpha: 0 });
      gsap.set(ch[0], { autoAlpha: 1 });
      gsap.set([buttons, back, side], { autoAlpha: 0 });
      gsap.set(front, { rotationY: -16 });
      list[0]?.classList.add("is-on");
      const times = [0];
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: stage, pin: true, start: "top top", end: () => "+=" + window.innerHeight * 4.2,
          scrub: 1, invalidateOnRefresh: true,
        },
        // Runs as the scrubbed animation catches up, so the counter never lags behind the picture
        onUpdate: () => {
          const t = tl.time();
          const i = Math.max(0, times.filter((x) => t >= x - 0.3).length - 1);
          const label = `${String(i + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
          if (num.textContent !== label) {
            num.textContent = label;
            list.forEach((li, k) => li.classList.toggle("is-on", k === i));
          }
        },
      });
      const swap = (from, to) => {
        const at = tl.duration() + 0.5;
        times.push(at);
        tl.to(ch[from], { autoAlpha: 0, y: -24, duration: 0.5 }, at)
          .fromTo(ch[to], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6 }, at + 0.35);
        return at;
      };
      const focus = (sc, px, py) => ({ scale: sc, xPercent: (0.5 - px) * sc * 100, yPercent: (0.5 - py) * sc * 100 });

      tl.to(front, { rotationY: 0, duration: 1 }, 0);                                              // the silhouette
      let at = swap(0, 1); tl.to(front, { ...focus(2.1, 0.56, 0.16), duration: 1.3 }, at);       // collar & cuffs
      at = swap(1, 2);                                                                            // the buttons, up close
      tl.to(front, { ...focus(2.6, 0.5, 0.3), autoAlpha: 0, duration: 0.9 }, at)
        .fromTo(buttons, { autoAlpha: 0, scale: 1.15 }, { autoAlpha: 1, scale: 1, duration: 1, ease: "power2.out" }, at + 0.4);
      at = swap(2, 3);                                                                            // turn around: the back
      tl.to(buttons, { autoAlpha: 0, scale: 0.94, duration: 0.6, ease: "power2.in" }, at)
        .fromTo(back, { rotationY: -80, autoAlpha: 0 }, { rotationY: 0, autoAlpha: 1, duration: 1.1, ease: "power2.out" }, at + 0.5);
      at = swap(3, 4);                                                                            // keep turning: the side and sleeve
      tl.to(back, { rotationY: 80, autoAlpha: 0, duration: 0.7, ease: "power2.in" }, at)
        .fromTo(side, { rotationY: -80, autoAlpha: 0 }, { rotationY: 0, autoAlpha: 1, duration: 0.9, ease: "power2.out" }, at + 0.6);
      tl.to({}, { duration: 0.6 });
      tl.fromTo(fill, { scaleX: 1 / total }, { scaleX: 1, ease: "none", duration: tl.duration() }, 0);
    });
  };

  /* ---------- Side rail ---------- */
  const initRail = () => {
    const fill = $(".rail__fill"), num = $(".rail__num"), tot = $(".rail__total");
    const secs = $$("[data-index]");
    if (!fill) return;
    if (!secs.length) { num?.remove(); tot?.remove(); }
    else if (tot) tot.textContent = String(secs.length).padStart(2, "0");
    if (!MOTION) return;
    gsap.to(fill, { scaleY: 1, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 } });
    secs.forEach((s, i) => ScrollTrigger.create({
      trigger: s, start: "top 50%", end: "bottom 50%",
      onToggle: (self) => { if (self.isActive && num) num.textContent = String(i + 1).padStart(2, "0"); },
    }));
  };

  /* ---------- Forms: validate, send to the inbox, then show the thank-you state ---------- */
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  /* Form delivery: FormSubmit sends each entry to this inbox. The first entry triggers a one-time activation email. */
  const FORM_ENDPOINT = "https://formsubmit.co/ajax/zariatelierofficial@gmail.com";
  const fieldError = (input, msg) => {
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    const err = input.closest(".field")?.querySelector(".err");
    if (err) err.textContent = msg || "";
  };
  const validate = (form) => {
    let firstBad = null;
    $$("input, select, textarea", form).forEach((el) => {
      if (el.type === "radio" || el.type === "hidden") return;
      let msg = "";
      const v = el.value.trim();
      if (el.required && !v) msg = "Please fill this in.";
      else if (el.type === "email" && v && !EMAIL.test(v)) msg = "Please enter a valid email address.";
      fieldError(el, msg);
      if (msg && !firstBad) firstBad = el;
    });
    return firstBad;
  };
  $$("form[data-form]").forEach((form) => {
    const msg = $(".form-msg", form);
    form.setAttribute("novalidate", "");
    form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true") fieldError(e.target, ""); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = validate(form);
      if (bad) {
        bad.focus();
        if (msg) { msg.className = "form-msg is-error"; msg.textContent = form.dataset.form === "newsletter" ? "Please enter a valid email address." : "Please check the highlighted fields."; }
        return;
      }
      if (form.dataset.sending) return;
      const btn = $('[type="submit"]', form);
      const kind = form.dataset.form;
      const subjects = { newsletter: "New newsletter signup", contact: "New contact message", interest: "New interest: The Polo" };
      const data = Object.fromEntries(new FormData(form).entries());
      data._subject = "ZARI ATELIER: " + (subjects[kind] || "New form entry");
      data._template = "table";
      data._captcha = "false";
      data.form = kind;
      data.page = location.pathname;
      let out = msg;
      if (!out) { out = document.createElement("p"); out.className = "form-msg"; out.setAttribute("role", "status"); form.appendChild(out); }
      form.dataset.sending = "1";
      if (btn) btn.disabled = true;
      out.className = "form-msg"; out.textContent = "Sending…";
      fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
        .then((r) => r.json().then((j) => { if (!r.ok || String(j.success) === "false") throw new Error(j.message || "failed"); }))
        .then(() => {
          const done = form.closest("[data-form-wrap]")?.querySelector("[data-form-done]");
          if (done) {
            out.className = "form-msg"; out.textContent = "";
            form.hidden = true; done.hidden = false; done.focus?.();
          } else {
            out.className = "form-msg is-ok";
            out.textContent = form.dataset.ok || "Thank you.";
          }
          form.reset();
        })
        .catch(() => {
          out.className = "form-msg is-error";
          out.textContent = "Sorry, that didn't send. Please try again, or email zariatelierofficial@gmail.com.";
        })
        .finally(() => { delete form.dataset.sending; if (btn) btn.disabled = false; });
    });
  });

  /* ---------- Product page ---------- */
  const initProduct = () => {
    const dialog = $("#interest-dialog");
    if (dialog) {
      const open = () => {
        const size = $('input[name="size"]:checked')?.value;
        const sel = $("#i-size", dialog);
        if (sel && size) sel.value = size;
        const wrap = $("[data-form-wrap]", dialog);
        $("form", wrap).hidden = false; $("[data-form-done]", wrap).hidden = true;
        dialog.showModal();
        lenis?.stop();
      };
      $$("[data-open-interest]").forEach((b) => b.addEventListener("click", open));
      dialog.addEventListener("close", () => lenis?.start());
      $$("[data-close]", dialog).forEach((b) => b.addEventListener("click", () => dialog.close()));
      dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
      if (location.hash === "#interest") setTimeout(open, 600);
    }
    // Dropdowns: slide open and closed instead of snapping
    if (MOTION) {
      $$(".acc details").forEach((d) => {
        const sum = $("summary", d), body = $(".acc__body", d);
        if (!sum || !body) return;
        let busy = false;
        sum.addEventListener("click", (e) => {
          e.preventDefault();
          if (busy) return;
          busy = true;
          if (d.open) {
            gsap.fromTo(body, { height: body.offsetHeight, opacity: 1 }, { height: 0, opacity: 0, duration: 0.5, ease: "power3.inOut",
              onComplete: () => { d.open = false; gsap.set(body, { clearProps: "height,opacity" }); busy = false; } });
          } else {
            d.open = true;
            const h = body.offsetHeight;
            gsap.fromTo(body, { height: 0, opacity: 0 }, { height: h, opacity: 1, duration: 0.6, ease: "power3.out",
              onComplete: () => { gsap.set(body, { clearProps: "height,opacity" }); busy = false; } });
          }
        });
      });
    }
    const sizeOut = $("[data-size-out]");
    $$('input[name="size"]').forEach((r) => r.addEventListener("change", () => { if (sizeOut) sizeOut.textContent = r.value; }));

    // Lightbox: thumbnails, click to zoom (follows the pointer), swipe on touch
    const items = $$(".gallery__item");
    const lb = $(".lightbox");
    if (items.length && lb) {
      const stage = $(".lightbox__stage", lb);
      const lbImg = $("img", stage);
      const lbNum = $(".lightbox__num", lb);
      const thumbs = $$("[data-lb-go]", lb);
      let idx = 0, last = null;
      const unzoom = () => stage.classList.remove("is-zoom");
      const render = (animate) => {
        unzoom();
        const src = $("img", items[idx]);
        const apply = () => { lbImg.src = src.dataset.full || src.currentSrc || src.src; lbImg.alt = src.alt; stage.classList.remove("is-swap"); };
        if (animate && MOTION) { stage.classList.add("is-swap"); setTimeout(apply, 180); } else apply();
        lbNum.textContent = `${idx + 1} / ${items.length}`;
        thumbs.forEach((t, i) => t.setAttribute("aria-current", String(i === idx)));
        thumbs[idx]?.scrollIntoView({ block: "nearest", inline: "center" });
      };
      const openLb = (i) => { idx = i; last = document.activeElement; render(false); lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false"); lb.inert = false; lenis?.stop(); $("[data-lb-close]", lb).focus(); };
      const closeLb = () => { unzoom(); lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true"); lb.inert = true; lenis?.start(); last?.focus(); };
      const step = (d) => { idx = (idx + d + items.length) % items.length; render(true); };
      thumbs.forEach((t, i) => t.addEventListener("click", () => { idx = i; render(true); }));
      const setOrigin = (e) => {
        const r = lbImg.getBoundingClientRect();
        const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
        const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
        lbImg.style.transformOrigin = `${x}% ${y}%`;
      };
      let downX = null, moved = false;
      lbImg.addEventListener("pointerdown", (e) => { downX = e.clientX; moved = false; });
      lbImg.addEventListener("pointermove", (e) => {
        if (downX !== null && Math.abs(e.clientX - downX) > 8) moved = true;
        if (stage.classList.contains("is-zoom") && e.pointerType === "mouse") setOrigin(e);
      });
      lbImg.addEventListener("pointerup", (e) => {
        const dx = downX === null ? 0 : e.clientX - downX;
        downX = null;
        if (moved && e.pointerType !== "mouse" && !stage.classList.contains("is-zoom") && Math.abs(dx) > 50) { step(dx < 0 ? 1 : -1); return; }
        if (moved) return;
        setOrigin(e);
        stage.classList.toggle("is-zoom");
      });
      lb.inert = true;
      items.forEach((it, i) => it.addEventListener("click", () => openLb(i)));
      $("[data-lb-close]", lb).addEventListener("click", closeLb);
      $("[data-lb-prev]", lb).addEventListener("click", () => step(-1));
      $("[data-lb-next]", lb).addEventListener("click", () => step(1));
      lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
      document.addEventListener("keydown", (e) => {
        if (!lb.classList.contains("is-open")) return;
        if (e.key === "Escape") closeLb();
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      });
    }

    // Phone gallery: buttons and a live counter
    const gal = $(".gallery");
    const galBtns = $$("[data-gal]");
    if (gal && galBtns.length) {
      const move = (d) => gal.scrollBy({ left: d * gal.clientWidth * 0.82, behavior: MOTION ? "smooth" : "auto" });
      galBtns.forEach((b) => b.addEventListener("click", () => move(+b.dataset.gal)));
      gal.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
      });
      const count = $("[data-gal-count]");
      const shots = $$(".gallery__item", gal);
      let raf = 0;
      gal.addEventListener("scroll", () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const mid = gal.getBoundingClientRect().left + gal.clientWidth / 2;
          let best = 0, dist = Infinity;
          shots.forEach((el, i) => { const r = el.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < dist) { dist = d; best = i; } });
          if (count) count.textContent = `${best + 1} / ${shots.length}`;
        });
      }, { passive: true });
    }
  };

  /* ---------- Boot ---------- */
  const boot = async () => {
    initProduct();
    initRail();
    if (!MOTION) return;
    const delay = enterCurtain();   // the arrival monogram needs no fonts: start it at once
    try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch {}
    initStudy();            // pin first, so later triggers measure the pin spacing
    initSplits();
    initReveals();
    initTilt();
    const played = await intro();
    if (!played) heroIn(delay);
    ScrollTrigger.refresh();
  };
  boot();
}
