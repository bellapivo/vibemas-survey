// This file runs the survey from config.js.
// You don't need to change anything here.

(function () {
  var stack = document.getElementById("stack");
  var backBtn = document.querySelector(".back");
  var countEl = document.querySelector(".count");
  var fromEl = document.querySelector(".from");
  var barFill = document.querySelector(".bar-fill");
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---- config.js has a typo ---------------------------------------------
  if (typeof CONFIG === "undefined") {
    var line = window.__configErrorLine;
    var s = el("section", "sheet");
    s.style.setProperty("--bg", "#f2b134");
    s.style.setProperty("--fg", "#16131f");
    var inner = el("div", "inner");
    inner.appendChild(el("h1", "ask", "Almost there."));
    inner.appendChild(el("p", "intro", "Something in config.js has a typo" + (line ? " on or just above line " + line : "") +
      ". It is usually a missing comma or a missing \" at the end of a line you changed."));
    s.appendChild(inner);
    stack.appendChild(s);
    return;
  }

  var C = CONFIG;
  var QS = (C.questions || []).filter(function (q) { return q && q.ask; });
  var COLORS = (C.colors && C.colors.length) ? C.colors : ["#2f4bbf", "#f2b134", "#e86fa0", "#5b3cc4", "#7cc6e8"];
  var url = String(C.sheetUrl || "").trim();
  var connected = /^https:\/\/script\.google(usercontent)?\.com\//.test(url);
  var wrongLink = url && !connected;
  var answers = {};
  var screens = []; // what's on the stack, bottom to top
  var sending = false;

  fromEl.textContent = C.from || "";
  document.title = C.title || "survey";

  function norm(s) { return String(s == null ? "" : s).toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim(); }
  function keyOf(q) { return String(q.ask).trim(); }

  // Is this question asked, given the answers so far?
  function shown(i) {
    var rule = QS[i].onlyIf;
    if (!rule) return true;
    var src = QS.filter(function (q) { return norm(q.ask) === norm(rule.ask); })[0];
    if (!src) return true; // the rule points at a question that isn't there: just ask it
    var got = answers[keyOf(src)];
    var want = norm(rule.answer);
    if (Array.isArray(got)) return got.some(function (g) { return norm(g) === want; });
    return norm(got) === want;
  }
  function nextAfter(i) { for (var j = i + 1; j < QS.length; j++) if (shown(j)) return j; return -1; }
  function shownCount() { var n = 0; for (var j = 0; j < QS.length; j++) if (shown(j)) n++; return n; }
  function placeOf(i) { var n = 0; for (var j = 0; j <= i; j++) if (shown(j)) n++; return n; }

  // Pick readable words for each paper color.
  var probe = el("span");
  document.body.appendChild(probe);
  function inkFor(color) {
    probe.style.color = "";
    probe.style.color = color;
    var m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g) || [255, 255, 255];
    var lin = function (c) { c = c / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var L = 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]);
    return L < 0.32 ? "#fff8ec" : "#16131f";
  }

  // A torn top edge, a little different on every sheet.
  function tornEdge(seed) {
    var pts = [], x = 0, r = seed * 9301 + 49297;
    function rand() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    while (x < 100) { pts.push(x.toFixed(2) + "% " + (2 + rand() * 9).toFixed(1) + "px"); x += 1.2 + rand() * 2.2; }
    pts.push("100% " + (2 + rand() * 9).toFixed(1) + "px", "100% 100%", "0 100%");
    return "polygon(" + pts.join(", ") + ")";
  }

  function newSheet(kind, index) {
    var n = screens.length;
    var bg = COLORS[n % COLORS.length];
    var s = el("section", "sheet");
    s.style.setProperty("--bg", bg);
    s.style.setProperty("--fg", inkFor(bg));
    s.style.zIndex = String(n + 1);
    s.tabIndex = -1;
    if (n > 0) s.style.clipPath = tornEdge(n + 1);
    var inner = el("div", "inner");
    s.appendChild(inner);
    return { kind: kind, index: index, el: s, inner: inner };
  }

  function push(screen) {
    var below = screens[screens.length - 1];
    if (below) { below.el.inert = true; below.el.setAttribute("aria-hidden", "true"); }
    screens.push(screen);
    stack.appendChild(screen.el);
    if (screens.length > 1 && !calm) {
      screen.el.classList.add("enter");
      screen.el.addEventListener("animationend", function () { screen.el.classList.remove("enter"); }, { once: true });
    }
    sync();
    setTimeout(function () { focusIn(screen); }, calm ? 0 : 420);
  }

  function back() {
    if (screens.length < 2 || sending) return;
    var top = screens.pop();
    var now = screens[screens.length - 1];
    now.el.inert = false;
    now.el.removeAttribute("aria-hidden");
    if (calm) top.el.remove();
    else {
      top.el.classList.add("leave");
      top.el.addEventListener("animationend", function () { top.el.remove(); }, { once: true });
    }
    if (now.kind === "q") refreshButton(now);
    sync();
    focusIn(now);
  }
  backBtn.addEventListener("click", back);

  function sync() {
    var top = screens[screens.length - 1];
    document.documentElement.style.setProperty("--chrome", top.el.style.getPropertyValue("--fg"));
    document.documentElement.style.setProperty("--chrome-bg", top.el.style.getPropertyValue("--bg"));
    backBtn.hidden = !(top.kind === "q" && screens.length > 1);
    if (top.kind === "q") {
      countEl.textContent = placeOf(top.index) + " of " + shownCount();
      barFill.style.transform = "scaleX(" + ((placeOf(top.index) - 1) / shownCount()) + ")";
    } else {
      countEl.textContent = "";
      barFill.style.transform = "scaleX(" + (top.kind === "done" ? 1 : 0) + ")";
    }
  }

  function focusIn(screen) {
    var f = screen.el.querySelector("input, textarea");
    if (f && !coarse) f.focus({ preventScroll: true });
    else screen.el.focus({ preventScroll: true });
  }

  // ---- first screen ------------------------------------------------------
  function welcome() {
    var w = newSheet("welcome", -1);
    w.inner.classList.add("welcome");
    w.inner.appendChild(el("h1", "title", C.title || "A few quick questions"));
    if (C.intro) w.inner.appendChild(el("p", "intro", C.intro));
    var row = el("div", "okrow");
    var go = el("button", "ok big", C.startButton || "Start");
    go.type = "button";
    go.addEventListener("click", start);
    row.appendChild(go);
    var plain = QS.filter(function (q) { return !q.onlyIf; }).length;
    row.appendChild(el("span", "enter-hint", plain + " questions" + (coarse ? "" : " · press Enter ↵")));
    w.inner.appendChild(row);
    if (!connected) {
      w.inner.appendChild(el("p", "owner", wrongLink
        ? "Note for the owner: the link in config.js isn't your web app link. It should start with https://script.google.com and end in /exec. The README shows where to find it."
        : "Demo mode: answers aren't saved yet. Add your Google Sheet link in config.js to start saving them."));
    }
    push(w);
  }
  function start() {
    var first = nextAfter(-1);
    if (first === -1) return finish();
    question(first);
  }

  // ---- one question -------------------------------------------------------
  function question(i) {
    var q = QS[i];
    var type = String(q.type || "short").toLowerCase();
    var key = keyOf(q);
    var sc = newSheet("q", i);
    var inner = sc.inner;
    var num = el("p", "num");
    num.appendChild(document.createTextNode(String(placeOf(i))));
    num.appendChild(el("span", null, " →"));
    inner.appendChild(num);
    var h = el("h1", "ask", q.ask + (q.required ? " *" : ""));
    h.id = "q" + i;
    inner.appendChild(h);
    if (q.hint) inner.appendChild(el("p", "hint", q.hint));
    if (type === "multi") inner.appendChild(el("p", "hint", "Choose as many as you like"));

    var field;
    if (type === "long") {
      field = el("textarea", "line");
      field.rows = 1;
      var grow = function () { field.style.height = "auto"; field.style.height = field.scrollHeight + "px"; };
      field.addEventListener("input", grow);
      setTimeout(grow, 0);
    } else if (type === "short" || type === "email") {
      field = el("input", "line");
      field.type = type === "email" ? "email" : "text";
      if (type === "email") { field.autocomplete = "email"; field.inputMode = "email"; field.autocapitalize = "off"; }
    }
    if (field) {
      field.setAttribute("aria-labelledby", h.id);
      field.placeholder = q.placeholder || (type === "email" ? "name@example.com" : "Type your answer here");
      if (answers[key] != null) field.value = answers[key];
      field.addEventListener("input", function () { answers[key] = field.value; clearErr(sc); });
      inner.appendChild(field);
    }

    if (type === "choice" || type === "multi") {
      var list = el("div", "opts");
      list.setAttribute("role", "group");
      list.setAttribute("aria-labelledby", h.id);
      (q.choices || []).forEach(function (c, k) {
        var b = el("button", "opt");
        b.type = "button";
        b.appendChild(el("span", "key", String.fromCharCode(65 + k)));
        b.appendChild(el("span", "txt", c));
        var picked = type === "multi" ? (answers[key] || []).indexOf(c) !== -1 : answers[key] === c;
        b.setAttribute("aria-pressed", picked ? "true" : "false");
        b.addEventListener("click", function () { choose(sc, c); });
        list.appendChild(b);
      });
      inner.appendChild(list);
    }

    if (type === "scale") {
      var lo = parseInt(q.from, 10) || 1, hi = parseInt(q.to, 10) || 10;
      var rowS = el("div", "scale");
      rowS.setAttribute("role", "group");
      rowS.setAttribute("aria-labelledby", h.id);
      for (var v = lo; v <= hi; v++) (function (v) {
        var b = el("button", "opt num-opt", String(v));
        b.type = "button";
        b.setAttribute("aria-pressed", answers[key] === v ? "true" : "false");
        b.addEventListener("click", function () { choose(sc, v); });
        rowS.appendChild(b);
      })(v);
      inner.appendChild(rowS);
      if (q.low || q.high) {
        var ends = el("div", "scale-ends");
        ends.appendChild(el("span", null, q.low || ""));
        ends.appendChild(el("span", null, q.high || ""));
        inner.appendChild(ends);
      }
    }

    var okrow = el("div", "okrow");
    var ok = el("button", "ok");
    ok.type = "button";
    ok.addEventListener("click", function () { next(sc); });
    okrow.appendChild(ok);
    okrow.appendChild(el("span", "enter-hint", coarse ? "" : (type === "long" ? "Shift + Enter for a new line" : "press Enter ↵")));
    inner.appendChild(okrow);
    var err = el("p", "err");
    err.setAttribute("role", "alert");
    inner.appendChild(err);

    sc.type = type;
    sc.key = key;
    sc.q = q;
    sc.ok = ok;
    refreshButton(sc);
    push(sc);
  }

  function refreshButton(sc) {
    sc.ok.textContent = nextAfter(sc.index) === -1 ? "Send" : "OK ✓";
  }
  function clearErr(sc) { sc.el.querySelector(".err").textContent = ""; }

  function choose(sc, value) {
    if (sending || screens[screens.length - 1] !== sc) return;
    var opts = sc.el.querySelectorAll(".opt");
    if (sc.type === "multi") {
      var cur = (answers[sc.key] || []).slice();
      var at = cur.indexOf(value);
      if (at === -1) cur.push(value); else cur.splice(at, 1);
      answers[sc.key] = cur;
      Array.prototype.forEach.call(opts, function (o) { o.setAttribute("aria-pressed", cur.indexOf(o.querySelector(".txt").textContent) !== -1 ? "true" : "false"); });
    } else {
      answers[sc.key] = value;
      Array.prototype.forEach.call(opts, function (o) {
        var v = sc.type === "scale" ? +o.textContent : o.querySelector(".txt").textContent;
        o.setAttribute("aria-pressed", v === value ? "true" : "false");
      });
    }
    clearErr(sc);
    refreshButton(sc);
    // Picking one answer moves you on, unless it's the last question (then you press Send).
    if (sc.type !== "multi" && nextAfter(sc.index) !== -1) {
      sc.el.classList.add("chosen");
      setTimeout(function () { sc.el.classList.remove("chosen"); if (screens[screens.length - 1] === sc) next(sc); }, 380);
    }
  }

  function next(sc) {
    if (sending) return;
    var v = answers[sc.key];
    var empty = v == null || (Array.isArray(v) ? !v.length : String(v).trim() === "");
    var err = sc.el.querySelector(".err");
    if (sc.q.required && empty) { err.textContent = "This one needs an answer."; return; }
    if (sc.type === "email" && !empty && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim())) {
      err.textContent = "That email doesn't look right. Check for a typo."; return;
    }
    var n = nextAfter(sc.index);
    if (n === -1) return finish(sc);
    question(n);
  }

  // ---- sending ----------------------------------------------------------------
  function collect() {
    var out = {};
    QS.forEach(function (q, i) {
      if (!shown(i)) return; // skipped by an "onlyIf" rule: don't send an old answer
      var v = answers[keyOf(q)];
      if (v == null || (Array.isArray(v) && !v.length) || String(v).trim() === "") return;
      out[keyOf(q)] = typeof v === "string" ? v.trim() : v;
    });
    return out;
  }

  function finish(sc) {
    var data = collect();
    if (!connected) return done(data, true);
    sending = true;
    var ok = sc && sc.ok;
    if (ok) { ok.textContent = "Sending…"; ok.disabled = true; }
    fetch(url, { method: "POST", body: JSON.stringify({ answers: data }) }) // plain text on purpose: Google accepts it without extra setup
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error); sending = false; done(data, false); })
      .catch(function () {
        sending = false;
        if (ok) { ok.disabled = false; ok.textContent = "Try again"; }
        if (sc) sc.el.querySelector(".err").textContent = "Your answers didn't send. Check your connection and try again.";
      });
  }

  function done(data, demo) {
    var d = newSheet("done", -1);
    d.inner.classList.add("welcome");
    d.inner.appendChild(el("h1", "thanks", C.thanks || "Thank you!"));
    if (demo) {
      var box = el("div", "demo");
      box.appendChild(el("p", "demo-title", "Demo mode: this wasn't saved. Here's the row your Google Sheet would get:"));
      var wrap = el("div", "table-wrap");
      var t = el("table");
      var hr = el("tr"), dr = el("tr");
      hr.appendChild(el("th", null, "submitted at"));
      dr.appendChild(el("td", null, new Date().toLocaleString()));
      Object.keys(data).forEach(function (k) {
        hr.appendChild(el("th", null, k));
        dr.appendChild(el("td", null, Array.isArray(data[k]) ? data[k].join(", ") : String(data[k])));
      });
      t.appendChild(hr); t.appendChild(dr);
      wrap.appendChild(t);
      box.appendChild(wrap);
      box.appendChild(el("p", "demo-foot", "To start saving answers, add your Google Sheet link in config.js. The README shows how."));
      d.inner.appendChild(box);
    }
    push(d);
  }

  // ---- keyboard ----------------------------------------------------------------
  document.addEventListener("keydown", function (e) {
    var top = screens[screens.length - 1];
    if (!top || e.metaKey || e.ctrlKey || e.altKey) return;
    var inText = /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
    if (e.key === "Enter") {
      if (e.target.tagName === "TEXTAREA" && (e.shiftKey || coarse)) return; // a new line
      if (e.target.tagName === "BUTTON" && e.target !== top.el) return;    // let the button do its own thing
      if (top.kind === "welcome") { e.preventDefault(); start(); }
      else if (top.kind === "q") { e.preventDefault(); next(top); }
      return;
    }
    if (top.kind !== "q" || inText) return;
    if (top.type === "choice" || top.type === "multi") {
      var k = e.key.toUpperCase().charCodeAt(0) - 65;
      var c = (top.q.choices || [])[k];
      if (e.key.length === 1 && c != null) { e.preventDefault(); choose(top, c); }
    } else if (top.type === "scale" && /^[0-9]$/.test(e.key)) {
      var n = e.key === "0" ? 10 : +e.key;
      var lo = parseInt(top.q.from, 10) || 1, hi = parseInt(top.q.to, 10) || 10;
      if (n >= lo && n <= hi) { e.preventDefault(); choose(top, n); }
    }
  });

  welcome();
})();
