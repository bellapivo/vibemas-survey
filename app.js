// This file runs the survey from config.js.
// You don't need to change anything here.
//
// The idea: a stack of index cards pinned to a corkboard. Each card is one
// question. You circle an answer or write it in, the card comes off the board,
// and the next one is already underneath.

(function () {
  var deck = document.getElementById("deck");
  var slip = document.getElementById("slip");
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
    var oops = el("section", "card current");
    oops.style.setProperty("--card", "#ffe27a");
    oops.appendChild(el("span", "pin"));
    oops.appendChild(el("h1", "ask", "Almost there."));
    oops.appendChild(el("p", "intro", "Something in config.js has a typo" + (line ? " on or just above line " + line : "") +
      ". It is usually a missing comma or a missing \" at the end of a line you changed."));
    deck.appendChild(oops);
    return;
  }

  var C = CONFIG;
  var QS = (C.questions || []).filter(function (q) { return q && q.ask; });
  var COLORS = (C.colors && C.colors.length) ? C.colors : ["#fbf6ea", "#ffe27a", "#ffc4d3", "#bfe2f6", "#cdeec4"];
  var url = String(C.sheetUrl || "").trim();
  var connected = /^https:\/\/script\.google(usercontent)?\.com\//.test(url);
  var answers = {};
  var trail = [{ kind: "welcome" }]; // the cards you've seen, so "back" works
  var sending = false;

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
  function leftAfter(i) { var n = 0; for (var j = i + 1; j < QS.length; j++) if (shown(j)) n++; return n; }

  // Readable ink for whatever card color someone picks.
  var probe = el("span");
  document.body.appendChild(probe);
  function inkFor(color) {
    probe.style.color = "";
    probe.style.color = color;
    var m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g) || [255, 255, 255];
    var lin = function (c) { c = c / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var L = 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]);
    return L < 0.32 ? "#fffaf0" : "#1f1a14";
  }
  function paint(node, depth) {
    var color = COLORS[depth % COLORS.length];
    node.style.setProperty("--card", color);
    node.style.setProperty("--ink", inkFor(color));
  }

  // A pen loop, drawn around whatever you pick.
  var LOOP = '<svg class="loop" aria-hidden="true"><path/></svg>';
  // Drawn at the answer's real size, so the line stays the same weight on short and long answers.
  function drawLoop(opt, animate) {
    var svg = opt.querySelector(".loop"), path = svg.querySelector("path");
    var w = opt.offsetWidth + 8, h = opt.offsetHeight + 6;
    if (!w || !h) return;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    var P = function (x, y) { return (x * w).toFixed(1) + " " + (y * h).toFixed(1); };
    path.setAttribute("d", "M" + P(0.09, 0.58) + " C" + P(0.07, 0.25) + " " + P(0.4, 0.1) + " " + P(0.7, 0.12) +
      " C" + P(0.9, 0.15) + " " + P(0.99, 0.38) + " " + P(0.95, 0.65) + " C" + P(0.9, 0.9) + " " + P(0.45, 0.98) + " " + P(0.2, 0.88) +
      " C" + P(0.06, 0.8) + " " + P(0.02, 0.58) + " " + P(0.12, 0.32) + " C" + P(0.16, 0.25) + " " + P(0.22, 0.2) + " " + P(0.27, 0.18));
    var len = Math.ceil(path.getTotalLength());
    path.style.transition = "none";
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = animate && !calm ? len : 0;
    if (animate && !calm) {
      path.getBoundingClientRect(); // start from "not drawn yet"
      path.style.transition = "stroke-dashoffset 0.45s ease";
      path.style.strokeDashoffset = 0;
    }
  }

  // ---- moving between cards --------------------------------------------------
  function current() { return deck.querySelector(".card.current"); }

  function show(direction) {
    var screen = trail[trail.length - 1];
    var depth = trail.length - 1;
    var old = current();
    var card = build(screen, depth);
    stackUnder(screen, depth);
    if (old) {
      old.classList.remove("current");
      old.inert = true;
      if (calm || direction === "back") old.remove();
      else {
        old.classList.add("toss");
        old.addEventListener("animationend", function () { old.remove(); }, { once: true });
        setTimeout(function () { old.remove(); }, 900); // in case the animation never ends
      }
    }
    if (!calm && old) card.classList.add(direction === "back" ? "untoss" : "settle");
    deck.insertBefore(card, deck.querySelector(".toss"));
    // coming back to a card: its circles are already drawn
    Array.prototype.forEach.call(card.querySelectorAll('.opt[aria-pressed="true"]'), function (o) { drawLoop(o, false); });
    drawSlip(screen);
    setTimeout(function () { focusIn(card); }, calm ? 0 : 380);
  }

  // The cards still waiting underneath: you can see how many are left.
  function stackUnder(screen, depth) {
    Array.prototype.forEach.call(deck.querySelectorAll(".under"), function (u) { u.remove(); });
    var left = screen.kind === "welcome" ? shownCount() + 1 : screen.kind === "q" ? leftAfter(screen.index) + 1 : 0;
    var tilts = [[7, 9, 1.6], [-6, 16, -1.2], [10, 22, 2.4]];
    for (var i = 0; i < Math.min(left, 3); i++) {
      var u = el("div", "under");
      u.setAttribute("aria-hidden", "true");
      paint(u, depth + 1 + i);
      u.style.transform = "translate(" + tilts[i][0] + "px," + tilts[i][1] + "px) rotate(" + tilts[i][2] + "deg)";
      u.style.zIndex = String(3 - i);
      deck.insertBefore(u, deck.firstChild);
    }
  }

  function go(screen) { trail.push(screen); show("forward"); }
  function back() { if (trail.length < 2 || sending) return; trail.pop(); show("back"); }

  function focusIn(card) {
    if (!card.isConnected) return;
    var f = card.querySelector("input, textarea");
    if (f && !coarse) return f.focus({ preventScroll: true });
    card.focus({ preventScroll: true });
  }

  // ---- building one card --------------------------------------------------------
  function build(screen, depth) {
    var card = el("section", "card current");
    card.tabIndex = -1;
    paint(card, depth);
    card.appendChild(el("span", "pin"));
    var head = el("div", "card-head");
    card.appendChild(head);
    if (screen.kind === "welcome") buildWelcome(card, head);
    else if (screen.kind === "q") buildQuestion(card, head, screen.index);
    else buildDone(card, head);
    return card;
  }

  function buildWelcome(card, head) {
    head.appendChild(el("span", "tag", C.from ? "from " + C.from : ""));
    card.appendChild(el("h1", "title", C.title || "A few questions"));
    if (C.intro) card.appendChild(el("p", "intro", C.intro));
    var row = el("div", "actions");
    if (QS.length) {
      var go1 = el("button", "next", C.startButton || "Start");
      go1.type = "button";
      go1.addEventListener("click", start);
      row.appendChild(go1);
      var plain = QS.filter(function (q) { return !q.onlyIf; }).length;
      row.appendChild(el("span", "count", plain === 1 ? "1 card" : plain + " cards"));
    } else {
      row.appendChild(el("p", "err", "Add your first question in config.js, under questions."));
    }
    card.appendChild(row);
  }

  function start() {
    if (trail[trail.length - 1].kind !== "welcome") return;
    var first = nextAfter(-1);
    if (first === -1) return finish();
    go({ kind: "q", index: first });
  }

  function buildQuestion(card, head, i) {
    var q = QS[i];
    var type = String(q.type || "short").toLowerCase();
    var key = keyOf(q);

    var b = el("button", "backlink", "← back");
    b.type = "button";
    b.addEventListener("click", back);
    head.appendChild(b);
    head.appendChild(el("span", "tag", placeOf(i) + " of " + shownCount()));

    var h = el("h1", "ask", q.ask);
    h.id = "q" + i;
    if (q.required) { var req = el("span", "req", " *"); req.title = "needs an answer"; h.appendChild(req); }
    card.appendChild(h);
    if (q.hint) card.appendChild(el("p", "hint", q.hint));
    if (type === "multi") card.appendChild(el("p", "hint", "circle as many as you like"));

    var field;
    if (type === "long") {
      field = el("textarea", "write");
      field.rows = 2;
      var grow = function () { field.style.height = "auto"; field.style.height = field.scrollHeight + "px"; };
      field.addEventListener("input", grow);
      setTimeout(grow, 0);
    } else if (type === "short" || type === "email") {
      field = el("input", "write");
      field.type = type === "email" ? "email" : "text";
      if (type === "email") { field.autocomplete = "email"; field.inputMode = "email"; field.autocapitalize = "off"; field.spellcheck = false; }
    }
    if (field) {
      field.setAttribute("aria-labelledby", h.id);
      field.placeholder = q.placeholder || (type === "email" ? "you@example.com" : "write it here");
      if (answers[key] != null) field.value = answers[key];
      field.addEventListener("input", function () { answers[key] = field.value; clearErr(card); });
      card.appendChild(field);
    }

    if (type === "choice" || type === "multi" || type === "scale") {
      var values = q.choices || [];
      if (type === "scale") {
        values = [];
        for (var v = parseInt(q.from, 10) || 1; v <= (parseInt(q.to, 10) || 10); v++) values.push(v);
      }
      var list = el("div", type === "scale" ? "opts scale" : "opts");
      list.setAttribute("role", "group");
      list.setAttribute("aria-labelledby", h.id);
      values.forEach(function (val) {
        var o = el("button", "opt");
        o.type = "button";
        o.innerHTML = LOOP;
        o.insertBefore(el("span", "txt", String(val)), o.firstChild);
        o.dataset.value = String(val);
        o.setAttribute("aria-pressed", isPicked(key, type, val) ? "true" : "false");
        o.addEventListener("click", function () { choose(card, q, type, val); });
        list.appendChild(o);
      });
      card.appendChild(list);
      if (type === "scale" && (q.low || q.high)) {
        var ends = el("div", "scale-ends");
        ends.appendChild(el("span", null, q.low || ""));
        ends.appendChild(el("span", null, q.high || ""));
        card.appendChild(ends);
      }
    }

    var row = el("div", "actions");
    var nx = el("button", "next");
    nx.type = "button";
    nx.textContent = nextAfter(i) === -1 ? "Send" : "Next";
    nx.addEventListener("click", function () { next(card, i); });
    row.appendChild(nx);
    card.appendChild(row);
    var err = el("p", "err");
    err.setAttribute("role", "alert");
    card.appendChild(err);
    card._q = { index: i, type: type, next: nx };
  }

  function isPicked(key, type, val) {
    var a = answers[key];
    if (type === "multi") return Array.isArray(a) && a.indexOf(val) !== -1;
    return a === val;
  }

  function choose(card, q, type, val) {
    if (sending || current() !== card) return;
    var key = keyOf(q);
    if (type === "multi") {
      var cur = (answers[key] || []).slice();
      var at = cur.indexOf(val);
      if (at === -1) cur.push(val); else cur.splice(at, 1);
      answers[key] = cur;
    } else {
      answers[key] = val;
    }
    Array.prototype.forEach.call(card.querySelectorAll(".opt"), function (o) {
      var v = type === "scale" ? +o.dataset.value : o.dataset.value;
      var on = isPicked(key, type, v);
      var was = o.getAttribute("aria-pressed") === "true";
      o.setAttribute("aria-pressed", on ? "true" : "false");
      if (on && !was) drawLoop(o, true);
    });
    clearErr(card);
    // a pick can change whether a later question gets asked
    card._q.next.textContent = nextAfter(card._q.index) === -1 ? "Send" : "Next";
    var tag = card.querySelector(".card-head .tag");
    if (tag) tag.textContent = placeOf(card._q.index) + " of " + shownCount();
    stackUnder(trail[trail.length - 1], trail.length - 1);
  }

  function clearErr(card) { var e = card.querySelector(".err"); if (e) e.textContent = ""; }

  function next(card, i) {
    if (sending || current() !== card) return;
    var q = QS[i];
    var type = card._q.type;
    var v = answers[keyOf(q)];
    var empty = v == null || (Array.isArray(v) ? !v.length : String(v).trim() === "");
    var err = card.querySelector(".err");
    if (q.required && empty) { err.textContent = type === "choice" || type === "scale" ? "circle one to keep going" : type === "multi" ? "circle at least one to keep going" : "this one needs an answer"; return; }
    if (type === "email" && !empty && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim())) {
      err.textContent = "that email doesn't look right. check for a typo"; return;
    }
    var n = nextAfter(i);
    if (n === -1) return finish(card);
    go({ kind: "q", index: n });
  }

  // ---- sending ------------------------------------------------------------------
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

  function finish(card) {
    var data = collect();
    if (!connected) { trail.push({ kind: "done", data: data, demo: true }); return show("forward"); }
    sending = true;
    var btn = card && card._q.next;
    if (btn) { btn.textContent = "Sending…"; btn.disabled = true; }
    fetch(url, { method: "POST", body: JSON.stringify({ answers: data }) }) // plain text on purpose: Google accepts it without extra setup
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error(j && j.error);
        sending = false;
        trail.push({ kind: "done", data: data, demo: false });
        show("forward");
      })
      .catch(function () {
        sending = false;
        if (btn) { btn.disabled = false; btn.textContent = "Try again"; }
        if (card) card.querySelector(".err").textContent = "your answers didn't send. check your connection and try again";
      });
  }

  function buildDone(card, head) {
    head.appendChild(el("span", "tag", C.from ? "from " + C.from : ""));
    card.appendChild(el("h1", "thanks", C.thanks || "Thank you!"));
    card.classList.add("last");
  }

  // ---- the paper slip under the cards (notes for the owner, demo preview) ----------
  function drawSlip(screen) {
    slip.textContent = "";
    slip.hidden = true;
    if (screen.kind === "welcome" && !connected) {
      slip.appendChild(el("p", null, url
        ? "Note for the owner: the link in config.js isn't your web app link. It starts with https://script.google.com and ends in /exec. The README shows where to find it."
        : "Demo mode: answers aren't saved yet. Add your Google Sheet link in config.js to start saving them."));
      slip.hidden = false;
    }
    if (screen.kind === "done" && screen.demo) {
      slip.appendChild(el("p", "slip-title", "Demo mode, so nothing was saved. This is the row your Google Sheet would get:"));
      var wrap = el("div", "table-wrap");
      var t = el("table");
      var hr = el("tr"), dr = el("tr");
      hr.appendChild(el("th", null, "submitted at"));
      dr.appendChild(el("td", null, new Date().toLocaleString()));
      Object.keys(screen.data).forEach(function (k) {
        hr.appendChild(el("th", null, k));
        var v = screen.data[k];
        dr.appendChild(el("td", null, Array.isArray(v) ? v.join(", ") : String(v)));
      });
      t.appendChild(hr); t.appendChild(dr);
      wrap.appendChild(t);
      slip.appendChild(wrap);
      slip.appendChild(el("p", null, "Add your Google Sheet link in config.js to start saving answers. The README shows how."));
      slip.hidden = false;
    }
  }

  // ---- keyboard -------------------------------------------------------------------
  document.addEventListener("keydown", function (e) {
    var screen = trail[trail.length - 1];
    var card = current();
    if (!card || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (e.key === "Enter") {
      if (t.tagName === "TEXTAREA" && (e.shiftKey || coarse)) return; // a new line
      if (t.tagName === "BUTTON") return; // the button does its own thing
      if (screen.kind === "welcome") { e.preventDefault(); start(); }
      else if (screen.kind === "q") { e.preventDefault(); next(card, screen.index); }
      return;
    }
    // arrow keys walk through the answers you can circle
    if ((e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "ArrowRight" || e.key === "ArrowLeft") && screen.kind === "q") {
      if (/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
      var opts = Array.prototype.slice.call(card.querySelectorAll(".opt"));
      if (!opts.length) return;
      e.preventDefault();
      var at = opts.indexOf(t);
      var step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
      opts[at === -1 ? 0 : (at + step + opts.length) % opts.length].focus();
    }
  });

  show("forward");
})();
