// Portfolio site. Keeps the footer year current and runs the scroll
// reveal. Reveal only activates when the visitor allows motion: JS adds
// the motion-ok class to <html>, and CSS hides .reveal elements only
// under that class, so a reduced-motion or no-JS visit gets a still,
// complete page.
(function () {
  "use strict";

  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var revealEls = document.querySelectorAll(".reveal");
  if (reduceMotion.matches || !("IntersectionObserver" in window) || revealEls.length === 0) {
    return;
  }

  document.documentElement.classList.add("motion-ok");

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry, i) {
      if (entry.isIntersecting) {
        entry.target.style.setProperty("--reveal-delay", String(Math.min(i, 3) * 60) + "ms");
        entry.target.classList.add("inview");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

  revealEls.forEach(function (el) {
    observer.observe(el);
  });

  // Safety net: nothing stays hidden if observation ever stalls.
  window.setTimeout(function () {
    revealEls.forEach(function (el) {
      el.classList.add("inview");
    });
  }, 2500);
})();
