(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  var sr = doc.getElementById("sr-status");
  var applyFilter = null;   // set by the publication filter, reused by the print hook
  var renderCoref = null;   // set by the coreference layer, reused by the print hook

  function say(msg) {
    if (!sr) return;
    sr.textContent = "";
    window.setTimeout(function () { sr.textContent = msg; }, 30);
  }
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  // 1. Theme toggle
  try {
    var toggle = doc.querySelector(".theme-toggle");
    if (toggle) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var effective = function () {
        var t = root.getAttribute("data-theme");
        return t === "light" || t === "dark" ? t : (mq.matches ? "dark" : "light");
      };
      var sync = function () {
        toggle.setAttribute("aria-pressed", effective() === "dark" ? "true" : "false");
        var forced = root.getAttribute("data-theme");
        if (forced === "light" || forced === "dark") {
          all('meta[name="theme-color"]').forEach(function (m) {
            m.setAttribute("content", forced === "dark" ? "#151413" : "#fbfaf7");
          });
        }
      };
      toggle.hidden = false;
      sync();
      toggle.addEventListener("click", function () {
        var next = effective() === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("theme", next); } catch (e) {}
        sync();
      });
      var onMq = function () {
        var stored = null;
        try { stored = localStorage.getItem("theme"); } catch (e) {}
        if (!stored) sync();
      };
      if (mq.addEventListener) mq.addEventListener("change", onMq);
      else if (mq.addListener) mq.addListener(onMq);
    }
  } catch (e) {}

  // 2. Active-section nav
  try {
    var sections = all("main > section[data-nav]");
    var navLinks = all(".site-nav a[data-nav]");
    if (sections.length && navLinks.length) {
      var header = doc.querySelector(".site-header");
      var ticking = false;
      var update = function () {
        ticking = false;
        var sticky = header && window.getComputedStyle(header).position === "sticky";
        var line = (sticky ? header.offsetHeight : 0) + window.innerHeight * 0.3;
        var active = sections[0];
        sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) active = s; });
        if (window.innerHeight + window.pageYOffset >= root.scrollHeight - 2) active = sections[sections.length - 1];
        var key = active.getAttribute("data-nav");
        navLinks.forEach(function (a) {
          if (a.getAttribute("data-nav") === key) a.setAttribute("aria-current", "location");
          else a.removeAttribute("aria-current");
        });
      };
      var req = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
      window.addEventListener("scroll", req, { passive: true });
      window.addEventListener("resize", req);
      update();
    }
  } catch (e) {}

  // 3. Publication filter
  try {
    var filter = doc.querySelector(".pub-filter");
    var pubs = all(".pub");
    if (filter && pubs.length) {
      var counts = { all: pubs.length };
      pubs.forEach(function (p) { var t = p.getAttribute("data-type"); counts[t] = (counts[t] || 0) + 1; });
      var buttons = all("button[data-filter]", filter);
      var types = Object.keys(counts).filter(function (k) { return k !== "all"; });
      if (types.length >= 2) {
        buttons.forEach(function (b) {
          var n = counts[b.getAttribute("data-filter")] || 0;
          var c = b.querySelector(".count");
          if (c) c.textContent = n;
          if (n === 0) b.hidden = true;
        });
        var current = "all";
        applyFilter = function (type) {
          if (type) current = type;
          var shown = 0;
          pubs.forEach(function (p) {
            var ok = current === "all" || p.getAttribute("data-type") === current;
            p.hidden = !ok;
            if (ok) shown++;
          });
          all(".pub-year").forEach(function (y) {
            y.hidden = !all(".pub", y).some(function (p) { return !p.hidden; });
          });
          return shown;
        };
        filter.addEventListener("click", function (ev) {
          var b = ev.target.closest("button[data-filter]");
          if (!b) return;
          buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          var k = applyFilter(b.getAttribute("data-filter"));
          say("Showing " + k + " of " + pubs.length + " publications");
        });
        filter.hidden = false;
      }
    }
  } catch (e) {}

  // 4. BibTeX copy
  try {
    all("details.bib").forEach(function (d) {
      var pre = d.querySelector("pre");
      var code = d.querySelector("code");
      if (!pre) return;
      var btn = doc.createElement("button");
      var timer = null;
      btn.type = "button";
      btn.className = "bib-copy";
      btn.textContent = "Copy BibTeX";
      var reset = function (txt) {
        btn.textContent = txt;
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { btn.textContent = "Copy BibTeX"; }, 2000);
      };
      var ok = function () { reset("Copied ✓"); say("BibTeX copied to clipboard"); };
      var fail = function () {
        d.open = true;
        try {
          var r = doc.createRange();
          r.selectNodeContents(code || pre);
          var s = window.getSelection();
          s.removeAllRanges();
          s.addRange(r);
        } catch (e) {}
        reset("Press Ctrl+C");
        say("Copy failed; the BibTeX is selected");
      };
      var legacy = function (text) {
        var ta = doc.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
        doc.body.appendChild(ta);
        ta.select();
        var done = false;
        try { done = doc.execCommand("copy"); } catch (e) {}
        doc.body.removeChild(ta);
        return done;
      };
      btn.addEventListener("click", function () {
        var text = pre.textContent.trim();
        if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(ok, function () { legacy(text) ? ok() : fail(); });
        } else {
          legacy(text) ? ok() : fail();
        }
      });
      d.parentNode.insertBefore(btn, d);
    });
  } catch (e) {}

  // 5. Coreference layer
  try {
    var main = doc.querySelector("main");
    var mentions = main ? all(".m[data-e]", main) : [];
    if (mentions.length) {
      var PRON = /^(i|me|my|mine|myself|he|him|his|she|her|hers|they|them|their|theirs)$/i;
      var order = [], info = {};
      mentions.forEach(function (m) {
        var id = m.getAttribute("data-e");
        if (!info[id]) { info[id] = { n: 0, label: "" }; order.push(id); }
        info[id].n++;
        var t = m.textContent.replace(/\s+/g, " ").trim();
        if (PRON.test(t)) return;
        t = t.replace(/^(Prof\.? |Dr\.? )/, "");
        if (t.length > info[id].label.length) info[id].label = t;
      });
      order.forEach(function (id, i) { info[id].ci = i < 3 ? String(i + 1) : "x"; });
      mentions.forEach(function (m) { m.setAttribute("data-ci", info[m.getAttribute("data-e")].ci); });

      var legend = doc.querySelector(".coref-legend");
      var holder = legend && legend.querySelector(".coref-buttons");
      var legendBtns = [];
      order.forEach(function (id) {
        if (info[id].n < 2) { console.warn("coref: singleton entity", id); return; }
        if (!holder) return;
        var b = doc.createElement("button");
        b.type = "button";
        b.className = "coref-btn";
        b.setAttribute("data-e", id);
        b.setAttribute("data-ci", info[id].ci);
        b.setAttribute("aria-pressed", "false");
        b.setAttribute("aria-label", "Highlight the " + info[id].n + " mentions of " + info[id].label);
        b.appendChild(doc.createTextNode(info[id].label + " "));
        var c = doc.createElement("span");
        c.className = "count";
        c.textContent = info[id].n;
        b.appendChild(c);
        holder.appendChild(b);
        legendBtns.push(b);
      });
      if (legend && legendBtns.length) legend.hidden = false;

      var pinned = null, preview = null, source = null, timer = null, suspended = false;
      renderCoref = function () {
        var shown = suspended ? null : (preview !== null ? preview : pinned);
        mentions.forEach(function (m) {
          var on = shown !== null && m.getAttribute("data-e") === shown;
          m.classList.toggle("is-chain", on);
          m.classList.toggle("is-source", on && m === source && preview !== null);
        });
        legendBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-e") === pinned ? "true" : "false");
        });
      };
      var setPin = function (id) {
        pinned = id;
        renderCoref();
        say(id ? info[id].n + " mentions of " + info[id].label + " highlighted" : "Highlighting cleared");
      };

      main.addEventListener("pointerover", function (ev) {
        if (ev.pointerType !== "mouse") return;
        var m = ev.target.closest && ev.target.closest(".m[data-e]");
        if (!m) return;
        if (ev.relatedTarget && m.contains(ev.relatedTarget)) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          preview = m.getAttribute("data-e");
          source = m;
          renderCoref();
        }, 150);
      });
      main.addEventListener("pointerout", function (ev) {
        var m = ev.target.closest && ev.target.closest(".m[data-e]");
        if (!m) return;
        if (ev.relatedTarget && m.contains(ev.relatedTarget)) return;
        window.clearTimeout(timer);
        if (preview !== null) { preview = null; source = null; renderCoref(); }
      });

      doc.addEventListener("click", function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        // A click inside a link only navigates; it never pins or unpins.
        if (t.closest("a")) return;
        var btn = t.closest(".coref-btn");
        if (btn) { var e1 = btn.getAttribute("data-e"); setPin(pinned === e1 ? null : e1); return; }
        var m = t.closest(".m[data-e]");
        if (m && main.contains(m)) {
          var sel = window.getSelection && window.getSelection().toString();
          if (sel) return;
          var e2 = m.getAttribute("data-e");
          setPin(pinned === e2 ? null : e2);
          return;
        }
        // Using another control (filter, BibTeX, theme toggle) keeps the pinned chain.
        if (t.closest("button, summary, details, input, select, textarea, label")) return;
        if (pinned !== null) setPin(null);
      });
      doc.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && pinned !== null) setPin(null);
      });

      window.addEventListener("beforeprint", function () { suspended = true; renderCoref(); });
      window.addEventListener("afterprint", function () { suspended = false; renderCoref(); });
    }
  } catch (e) {}

  // 6. Print hook: show every publication, then restore the filter
  try {
    window.addEventListener("beforeprint", function () {
      all(".pub, .pub-year").forEach(function (el) { el.hidden = false; });
    });
    window.addEventListener("afterprint", function () { if (applyFilter) applyFilter(); });
  } catch (e) {}
})();
