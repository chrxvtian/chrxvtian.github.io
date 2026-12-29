// Portfolio — P1 SWARM SIGNAL.
// 1) Footer year. 2) Scroll reveal (motion-ok only). 3) Hero constellation:
// a living node graph over the seat-generated poster. Reduced motion gets
// one still frame and no loop; the poster alone carries the hero.
(function () {
  "use strict";

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Reduced motion, layer 2 (F4.3): root data-motion attribute driven by
     the same matchMedia check the JS guards use, kept live on change. */
  var rootEl = document.documentElement;
  function syncMotionAttr() {
    rootEl.setAttribute("data-motion", reduceMotion.matches ? "reduced" : "full");
  }
  syncMotionAttr();
  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", syncMotionAttr);
  }

  /* Reveal — recipe rule (F4.2): elements at or above the landing viewport
     (including a hash-landed target and anything containing it) start
     visible; only below-fold elements are hidden and observed. No blanket
     timeout. */
  var revealEls = document.querySelectorAll(".reveal");
  if (!reduceMotion.matches && "IntersectionObserver" in window && revealEls.length) {
    rootEl.classList.add("motion-ok");
    var hashTarget = null;
    if (window.location.hash) {
      try { hashTarget = document.querySelector(window.location.hash); } catch (e) { hashTarget = null; }
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          entry.target.style.setProperty("--reveal-delay", String(Math.min(i, 3) * 60) + "ms");
          entry.target.classList.add("inview");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    var landingBottom = window.innerHeight || 0;
    revealEls.forEach(function (el) {
      var inLanding = el.getBoundingClientRect().top < landingBottom;
      var isHashLanding = hashTarget && (el === hashTarget || el.contains(hashTarget) || hashTarget.contains(el));
      if (inLanding || isHashLanding) {
        el.classList.add("inview");
      } else {
        observer.observe(el);
      }
    });
  }

  /* Timeline signal line: draws as the visitor scrolls (motion-ok only) */
  var timeline = document.querySelector(".timeline");
  if (timeline && !reduceMotion.matches) {
    var tlTick = false;
    var updateTl = function () {
      tlTick = false;
      var r = timeline.getBoundingClientRect();
      var vh = window.innerHeight || 1;
      var p = (vh * 0.75 - r.top) / Math.max(1, r.height);
      timeline.style.setProperty("--tl-p", String(Math.max(0, Math.min(1, p)).toFixed(3)));
    };
    window.addEventListener("scroll", function () {
      if (!tlTick) { tlTick = true; window.requestAnimationFrame(updateTl); }
    }, { passive: true });
    updateTl();
  }

  /* Scroll-depth 3D — profile planes and work cards sit at different
     translateZ depths (data-z) inside perspective stages and shift at
     different rates (data-rate) as they pass through the viewport.
     rAF-driven, transform only. Reduced motion or no support: nothing
     is applied and everything renders flat and fully visible. */
  var depthEls = document.querySelectorAll("[data-depth]");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  function clearDepth() {
    depthEls.forEach(function (el) { el.style.transform = ""; });
  }
  if (depthEls.length && !reduceMotion.matches) {
    rootEl.classList.add("depth-on");
    var depthTick = false;
    var updateDepth = function () {
      depthTick = false;
      if (reduceMotion.matches) { clearDepth(); return; }
      var vh = window.innerHeight || 1;
      depthEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var z = parseFloat(el.getAttribute("data-z") || "0");
        var rate = parseFloat(el.getAttribute("data-rate") || "0.5");
        var delta = (r.top + r.height / 2 - vh / 2) / vh;
        delta = Math.max(-1, Math.min(1, delta)); /* clamped through-viewport range */
        var y = (-delta * rate * 36).toFixed(1);
        var rx = (delta * rate * -2.4).toFixed(2);
        el.style.transform =
          "translate3d(0px, " + y + "px, " + z + "px) rotateX(" + rx + "deg)";
      });
    };
    var onDepthScroll = function () {
      if (!depthTick) { depthTick = true; window.requestAnimationFrame(updateDepth); }
    };
    window.addEventListener("scroll", onDepthScroll, { passive: true });
    window.addEventListener("resize", onDepthScroll);
    updateDepth();
  }

  /* Business-card tilt — fine pointers only, motion allowed. Tilt is
     applied to the WRAPPER (.card-tilt); the flip transform lives on the
     inner card (.biz-card), so the two never combine or fight. */
  var tiltEl = document.getElementById("card-tilt");
  if (tiltEl && finePointer.matches && !reduceMotion.matches) {
    tiltEl.addEventListener("pointermove", function (e) {
      if (reduceMotion.matches) return;
      var r = tiltEl.getBoundingClientRect();
      var px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
      var py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
      tiltEl.style.transform = "rotateX(" + (-py * 4).toFixed(2) + "deg) rotateY(" + (px * 4).toFixed(2) + "deg)";
    });
    tiltEl.addEventListener("pointerleave", function () { tiltEl.style.transform = ""; });
  }

  /* Card flip — two drivers, one non-fight rule.
     Scroll driver: progress through the tall hero stage maps to
     rotateY 0deg -> 180deg on the preserve-3d card.
     Manual driver: the flip button toggles an explicit state.
     NON-FIGHT RULE: while a manual state is set, the scroll driver is
     ignored; the manual state is cleared only when the hero flip zone
     is fully passed (progress >= 1), where scroll and the flipped state
     agree (180deg), so control returns to scroll with no snap. */
  var bizCard = document.getElementById("biz-card");
  var heroEl = document.querySelector(".hero");
  var flipBtn = document.getElementById("flip-btn");
  if (bizCard && heroEl && !reduceMotion.matches) {
    var manualFlip = null; /* null = scroll drives; true/false = manual */
    var flippedNow = false;
    var flipTick = false;
    var flipProgress = function () {
      var total = heroEl.offsetHeight - (window.innerHeight || 1);
      if (total <= 0) return 0;
      var start = heroEl.offsetTop;
      var p = ((window.scrollY || 0) - start) / total;
      return Math.max(0, Math.min(1, p));
    };
    var applyFlip = function () {
      flipTick = false;
      if (reduceMotion.matches) { bizCard.style.transform = ""; return; }
      var prog = flipProgress();
      if (manualFlip !== null && prog >= 1) manualFlip = null;
      var angle = manualFlip !== null ? (manualFlip ? 180 : 0) : prog * 180;
      flippedNow = angle > 90;
      bizCard.style.transform = "rotateY(" + angle.toFixed(2) + "deg)";
      if (flipBtn) {
        flipBtn.setAttribute("aria-pressed", String(flippedNow));
        flipBtn.setAttribute("aria-label", flippedNow ? "Flip the business card to the front" : "Flip the business card to the back");
        flipBtn.textContent = flippedNow ? "Show front" : "Flip card";
      }
    };
    var onFlipScroll = function () {
      if (!flipTick) { flipTick = true; window.requestAnimationFrame(applyFlip); }
    };
    window.addEventListener("scroll", onFlipScroll, { passive: true });
    window.addEventListener("resize", onFlipScroll);
    if (flipBtn) {
      flipBtn.addEventListener("click", function () {
        manualFlip = !flippedNow;
        applyFlip();
      });
    }
    applyFlip();
  }

  /* Scrollspy nav (D9, design coat Dec 28, 2026): Chiang-style
     underline rule — the nav link for the section in view carries
     .active (rule grows 14px -> 28px and turns amber, in CSS).
     In-page anchors only; pages without those sections (the
     subpages share this script) simply never activate. Placed
     before the constellation block, whose early return must not
     skip it. */
  var spyLinks = document.querySelectorAll('.nav-list a[href^="#"]');
  var spySections = [];
  spyLinks.forEach(function (a) {
    var target = null;
    try { target = document.querySelector(a.getAttribute("href")); } catch (e) { target = null; }
    if (target) spySections.push({ link: a, el: target });
  });
  if (spySections.length && "IntersectionObserver" in window) {
    var spyHero = document.querySelector(".hero");
    var spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (spyHero && entry.target === spyHero) {
          /* The hero occupies the band: no section is active. The
             hero is observed first, so a section entry in the same
             batch still wins below. */
          spySections.forEach(function (s) { s.link.classList.remove("active"); });
          return;
        }
        spySections.forEach(function (s) {
          s.link.classList.toggle("active", s.el === entry.target);
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    if (spyHero) spyObserver.observe(spyHero);
    spySections.forEach(function (s) { spyObserver.observe(s.el); });
  }

  /* Constellation */
  var canvas = document.getElementById("swarm-canvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var W = 0, H = 0, nodes = [], raf = 0, running = false;

  function build() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.round(Math.min(64, Math.max(26, (W * H) / 26000)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: i % 9 === 0 ? 2.4 : 1.4,
        hub: i % 9 === 0
      });
    }
  }

  var parX = 0, parY = 0;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(parX, parY);
    var maxDist = 130;
    for (var i = 0; i < nodes.length; i++) {
      for (var j = i + 1; j < nodes.length; j++) {
        var a = nodes[i], b = nodes[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < maxDist) {
          ctx.strokeStyle = "rgba(174,182,194," + (0.20 * (1 - d / maxDist)).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    nodes.forEach(function (n) {
      ctx.fillStyle = n.hub ? "rgba(255,178,36,0.95)" : "rgba(240,239,234,0.75)";
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function step() {
    nodes.forEach(function (n) {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
      n.x = Math.max(0, Math.min(W, n.x));
      n.y = Math.max(0, Math.min(H, n.y));
    });
    draw();
    if (running) raf = window.requestAnimationFrame(step);
  }

  function start() {
    if (running || reduceMotion.matches) return;
    running = true;
    raf = window.requestAnimationFrame(step);
  }
  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
  }

  build();
  draw();
  if (reduceMotion.matches) return;

  var frame = canvas.closest ? canvas.closest(".hero") : canvas.parentElement;
  if (frame) {
    frame.addEventListener("pointermove", function (e) {
      var r = frame.getBoundingClientRect();
      parX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 10;
      parY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 7;
    });
    frame.addEventListener("pointerleave", function () { parX = 0; parY = 0; });
  }

  start();
  if ("IntersectionObserver" in window) {
    var heroObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) start(); else stop(); });
    }, { threshold: 0.05 });
    heroObserver.observe(canvas);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });
  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () { build(); draw(); }, 200);
  });
})();
