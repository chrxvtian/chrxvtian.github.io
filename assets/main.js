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

  var frame = canvas.parentElement;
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
