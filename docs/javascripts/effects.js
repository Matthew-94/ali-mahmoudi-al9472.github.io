/* Interaction layer: rotating roles, count-up numbers, scroll reveal, 3D tilt,
   and automatic publication badges. Respects prefers-reduced-motion. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var timers = [], observers = [];

  var ICON = {
    journal: "m19 1-5 5v11l5-4.5zm2 4v13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V6c-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1M10 18.41C8.75 18.09 7.5 18 6.5 18c-1.06 0-2.32.19-3.5.5V7.13c.91-.4 2.14-.63 3.5-.63s2.59.23 3.5.63z",
    conference: "M2 3h8a2 2 0 0 1 2-2 2 2 0 0 1 2 2h8v2h-1v11h-5.75L17 22h-2l-1.75-6h-2.5L9 22H7l1.75-6H3V5H2zm3 2v9h14V5z",
    pipeline: "M10 20H6V4h7v5h5v3.1l2-2V8l-6-6H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h4zm10.2-7c.1 0 .3.1.4.2l1.3 1.3c.2.2.2.6 0 .8l-1 1-2.1-2.1 1-1c.1-.1.2-.2.4-.2m0 3.9L14.1 23H12v-2.1l6.1-6.1z",
    thesis: "M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9zm6.82 6L12 12.72 5.18 9 12 5.28zM17 16l-5 2.72L7 16v-3.73L12 15l5-2.73z",
    award: "M18 2c-.9 0-2 1-2 2H8c0-1-1.1-2-2-2H2v9c0 1 1 2 2 2h2.2c.4 2 1.7 3.7 4.8 4v2.08C8 19.54 8 22 8 22h8s0-2.46-3-2.92V17c3.1-.3 4.4-2 4.8-4H20c1 0 2-1 2-2V2zM6 11H4V4h2zm10 .5c0 1.93-.58 3.5-4 3.5-3.41 0-4-1.57-4-3.5V6h8zm4-.5h-2V4h2z"
  };
  function chip(kind, label, icon) {
    return '<span class="chip chip--' + kind + '">' + (icon ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[icon] + '"/></svg>' : "") + label + "</span>";
  }

  function cleanup() {
    timers.forEach(clearInterval);
    observers.forEach(function (o) { o.disconnect(); });
    timers = []; observers = [];
    document.documentElement.classList.remove("rv-on");
  }

  function roles() {
    document.querySelectorAll("[data-roles]").forEach(function (el) {
      var list = el.getAttribute("data-roles").split("|"), i = 0;
      if (reduce || list.length < 2) return;
      timers.push(setInterval(function () {
        el.classList.add("is-out");
        setTimeout(function () {
          i = (i + 1) % list.length;
          el.textContent = list[i];
          el.classList.add("is-pre");
          el.classList.remove("is-out");
          void el.offsetWidth;
          el.classList.remove("is-pre");
        }, 350);
      }, 2800));
    });
  }

  function counters() {
    var els = document.querySelectorAll("[data-count]");
    if (!els.length || reduce || !("IntersectionObserver" in window)) return;
    function run(el) {
      var end = +el.getAttribute("data-count"), t0 = null;
      (function step(ts) {
        t0 = t0 || ts;
        var p = Math.min((ts - t0) / 1300, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    els.forEach(function (el) { el.textContent = "0"; io.observe(el); });
    observers.push(io);
  }

  function reveal() {
    if (reduce || !("IntersectionObserver" in window)) return;
    var els = document.querySelectorAll(".md-typeset .grid.cards > ul > li, .md-typeset .pub, .md-typeset table:not([class]), .md-typeset .timeline li, .md-typeset .area, .md-typeset .stat");
    document.documentElement.classList.add("rv-on");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("rv-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    els.forEach(function (el) {
      var n = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--d", Math.min(n, 6) * 70 + "ms");
      el.classList.add("rv");
      io.observe(el);
    });
    observers.push(io);
  }

  function tilt() {
    if (reduce || !finePointer) return;
    document.querySelectorAll(".md-typeset .area, .md-typeset .stat, .md-typeset .grid.cards > ul > li").forEach(function (el) {
      el.classList.add("tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
        el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  // Adds a type badge, year and status to each .pub card from its section heading and text,
  // so new entries written in plain Markdown get badges automatically.
  function pubs() {
    document.querySelectorAll(".md-typeset .pub").forEach(function (el) {
      if (el.getAttribute("data-meta")) return;
      el.setAttribute("data-meta", "1");
      var n = el, h = "";
      while ((n = n.previousElementSibling)) { if (n.tagName === "H2") { h = n.textContent.toLowerCase(); break; } }
      var kind = /journal/.test(h) ? "journal" : /conference/.test(h) ? "conference" : /under review|working/.test(h) ? "pipeline" : /thes/.test(h) ? "thesis" : null;
      if (!kind) return;
      var text = el.textContent, years = text.match(/\b(?:19|20)\d{2}\b/g), html = "";
      if (kind === "pipeline") {
        var s = /third revision/i.test(text) ? "Third revision" : /submitted to/i.test(text) ? "Submitted" : /ready to submit/i.test(text) ? "Ready to submit" : /working paper/i.test(text) ? "Working paper" : "In progress";
        html += chip("pipeline", s, "pipeline");
      } else {
        html += chip(kind, { journal: "Peer-reviewed", conference: "Talk", thesis: "Thesis" }[kind], kind);
        if (years) html += chip("year", years[years.length - 1]);
        if (/award/i.test(text)) html += chip("award", "Award winner", "award");
      }
      var meta = document.createElement("div");
      meta.className = "pub-meta";
      meta.innerHTML = html;
      el.insertBefore(meta, el.firstChild);
    });
  }

  function init() {
    cleanup();
    pubs();      // before reveal, so badges exist when cards animate in
    roles();
    counters();
    tilt();
    reveal();
  }

  if (window.document$) document$.subscribe(init);
  else document.addEventListener("DOMContentLoaded", init);
})();


/* Homepage welcome overlay: isolated from the existing effects. */
(function () {
  var key = 'aliAcademicWelcomeSeen';
  var visited = false;
  var active = null;
  var timer = null;
  try { visited = sessionStorage.getItem(key) === 'true'; } catch (_) {}

  function finish(dialog) {
    clearTimeout(timer);
    timer = null;
    if (dialog.open) dialog.close();
    dialog.classList.remove('is-closing');
    document.documentElement.classList.remove('welcome-open');
    if (active === dialog) active = null;
  }

  function enter() {
    var dialog = active;
    if (!dialog || !dialog.open || dialog.classList.contains('is-closing')) return;
    visited = true;
    try { sessionStorage.setItem(key, 'true'); } catch (_) {}
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish(dialog);
    } else {
      dialog.classList.add('is-closing');
      timer = setTimeout(function () { finish(dialog); }, 1000);
    }
  }

  function initWelcome() {
    if (active && !active.isConnected) finish(active);
    var dialog = document.getElementById('welcome-screen');
    if (!dialog || visited || dialog.open || typeof dialog.showModal !== 'function') return;
    if (!dialog.dataset.welcomeBound) {
      dialog.dataset.welcomeBound = 'true';
      dialog.querySelector('.welcome-enter').addEventListener('click', enter);
      dialog.addEventListener('cancel', function (event) { event.preventDefault(); enter(); });
    }
    dialog.showModal();
    active = dialog;
    document.documentElement.classList.add('welcome-open');
  }

  document.addEventListener('keydown', function (event) {
    if (!active || !active.open) return;
    if (event.code === 'Space' || event.key === 'Enter') {
      event.preventDefault();
      enter();
    }
  }, true);

  if (window.document$) window.document$.subscribe(initWelcome);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWelcome);
  else initWelcome();
})();
