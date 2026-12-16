/*
 * Types out the landing-page terminal session, one command at a time.
 * - Plays once per browser session; later visits show the finished screen.
 * - Any click, key press or scroll skips straight to the end.
 * - Skipped entirely with prefers-reduced-motion, and content is fully visible without JS.
 */
(function () {
  "use strict";

  var CHAR_MS = 28;
  var AFTER_CMD_MS = 140;
  var AFTER_OUTPUT_MS = 220;
  var STORAGE_KEY = "term-played";

  function play() {
    var term = document.querySelector(".term[data-animate]");
    if (!term || term.dataset.played) return;
    term.dataset.played = "1";

    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seen = false;
    try { seen = sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (e) { /* storage disabled */ }
    if (reduced || seen) return;

    var steps = Array.prototype.slice.call(term.querySelectorAll(".t-step"));
    var timers = [];
    var done = false;

    var plan = steps.map(function (step) {
      var cmd = step.querySelector(".t-cmd");
      var out = step.querySelector(".t-out");
      var text = cmd ? cmd.textContent : "";
      step.classList.add("is-pending");
      if (out) out.classList.add("is-pending");
      if (cmd) cmd.textContent = "";
      return { step: step, cmd: cmd, out: out, text: text };
    });
    term.classList.add("is-typing");

    function finish() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      plan.forEach(function (p) {
        if (p.cmd) p.cmd.textContent = p.text;
        p.step.classList.remove("is-pending", "is-active");
        if (p.out) p.out.classList.remove("is-pending");
      });
      term.classList.remove("is-typing");
      try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (e) { /* ignore */ }
      ["click", "keydown", "wheel", "touchstart"].forEach(function (ev) {
        window.removeEventListener(ev, finish, true);
      });
    }

    ["click", "keydown", "wheel", "touchstart"].forEach(function (ev) {
      window.addEventListener(ev, finish, { capture: true, passive: true });
    });

    var t = 300;
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

    plan.forEach(function (p, i) {
      at(t, function () {
        if (i > 0) plan[i - 1].step.classList.remove("is-active");
        p.step.classList.remove("is-pending");
        p.step.classList.add("is-active");
      });
      for (var c = 1; c <= p.text.length; c++) {
        (function (n) {
          at(t + n * CHAR_MS, function () { p.cmd.textContent = p.text.slice(0, n); });
        })(c);
      }
      t += p.text.length * CHAR_MS + AFTER_CMD_MS;
      at(t, function () { if (p.out) p.out.classList.remove("is-pending"); });
      t += p.out ? AFTER_OUTPUT_MS : 0;
    });
    at(t, finish);
  }

  // Material's instant navigation swaps pages without a reload; document$ fires on each.
  if (window.document$ && typeof window.document$.subscribe === "function") {
    window.document$.subscribe(play);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", play);
  } else {
    play();
  }
})();
