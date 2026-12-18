/*
  OSTEODEX — app logic (vanilla JS, no build step).
  Sections: helpers · saved progress · header/search · atlas + skeleton · lexicon · drill terminal
*/
(function () {
  "use strict";

  /* ═════════ helpers ═════════ */
  const BONES = window.BONES_DATA || [];
  const TERMS = window.MCAT_TERMS || [];
  const CATS = window.MCAT_CATEGORIES || {};
  const REGIONS = window.BONE_REGIONS || {};
  const TYPES = ["long", "short", "flat", "irregular", "sesamoid"];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const sum = (arr) => arr.reduce((n, b) => n + b.count, 0);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const pick = (arr, n) => shuffle(arr).slice(0, n);
  const isTyping = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);

  // One lookup table for everything the drill can ask about.
  // Keys are prefixed so a bone and a term can never clash: "b:femur", "t:sarcomere".
  const ITEMS = new Map();
  BONES.forEach((b) => ITEMS.set("b:" + b.id, Object.assign({ kind: "bone", key: "b:" + b.id }, b)));
  TERMS.forEach((t) => ITEMS.set("t:" + t.id, Object.assign({ kind: "term", key: "t:" + t.id }, t)));

  const TOTAL = sum(BONES);
  const AXIAL = sum(BONES.filter((b) => b.division === "axial"));
  const APPEND = sum(BONES.filter((b) => b.division === "appendicular"));

  /* ═════════ saved progress (localStorage) ═════════
     mastery[key] = { c: times right, w: times wrong, s: current right-in-a-row }
     An item counts as "mastered" once s >= 2. */
  const STORE_KEY = "osteodex.v1";
  const fresh = () => ({ mastery: {}, missed: [], best: 0, sessions: 0 });
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return fresh();
      const d = JSON.parse(raw);
      return {
        mastery: d && typeof d.mastery === "object" && d.mastery ? d.mastery : {},
        missed: Array.isArray(d.missed) ? d.missed.filter((k) => ITEMS.has(k)) : [],
        best: Number(d.best) || 0,
        sessions: Number(d.sessions) || 0,
      };
    } catch (e) {
      return fresh();
    }
  }
  let store = loadStore();
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* private mode: keep going */ }
  }
  const isMastered = (key) => ((store.mastery[key] && store.mastery[key].s) || 0) >= 2;
  function record(key, ok) {
    const m = store.mastery[key] || (store.mastery[key] = { c: 0, w: 0, s: 0 });
    const idx = store.missed.indexOf(key);
    if (ok) {
      m.c++; m.s++;
      if (idx >= 0) store.missed.splice(idx, 1);
    } else {
      m.w++; m.s = 0;
      if (idx < 0) store.missed.push(key);
    }
    saveStore();
    updateStatus();
  }

  /* ═════════ header status ═════════ */
  function updateStatus() {
    let mastered = 0;
    ITEMS.forEach((_, k) => { if (isMastered(k)) mastered++; });
    $("#statBones").textContent = `${TOTAL}/206`;
    $("#statTerms").textContent = TERMS.length;
    $("#statMastered").textContent = `${mastered}/${ITEMS.size}`;
    $("#statMissed").textContent = store.missed.length;
    $("#heroBones").textContent = TOTAL;
    $("#heroTerms").textContent = TERMS.length;
    $("#metaSession").textContent = "#" + (store.sessions + 1);
    $("#metaBest").textContent = store.best;
  }

  /* ═════════ modes ═════════ */
  let mode = "atlas";
  const MODES = ["atlas", "lexicon", "drill"];
  function setMode(next, scroll) {
    if (!MODES.includes(next)) next = "atlas";
    mode = next;
    $$(".view").forEach((v) => { v.hidden = v.dataset.view !== next; });
    $$(".mode-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === next)));
    if (next === "atlas") renderAtlas();
    if (next === "lexicon") renderLexicon();
    if (next === "drill") renderDeckPills();
    try { history.replaceState(null, "", "#" + next); } catch (e) { /* file:// in some setups */ }
    if (scroll) scrollToMain();
  }
  function scrollToMain() {
    const header = $(".hud-bar").offsetHeight;
    const top = $("#main").getBoundingClientRect().top + window.scrollY - header - 4;
    window.scrollTo({ top, behavior: "smooth" });
  }

  /* ═════════ global search ═════════ */
  const searchInput = $("#globalSearch");
  const searchList = $("#searchResults");
  let searchHits = [];
  let searchSel = -1;

  function scoreText(text, q) {
    const t = text.toLowerCase();
    if (t === q) return 100;
    if (t.startsWith(q)) return 60;
    if (t.split(/[\s(\-/]+/).some((w) => w.startsWith(q))) return 40;
    if (t.includes(q)) return 20;
    return 0;
  }
  function runSearch() {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { closeSearch(); return; }
    const hits = [];
    ITEMS.forEach((it) => {
      let s;
      if (it.kind === "bone") {
        s = Math.max(scoreText(it.name, q), scoreText(it.common, q) * 0.9, scoreText(it.group, q) * 0.5);
      } else {
        const rootText = it.roots.map((r) => r[0] + " " + r[1]).join(" ");
        s = Math.max(scoreText(it.term, q), scoreText(rootText, q) * 0.7, scoreText(it.def, q) * 0.4);
      }
      if (s > 0) hits.push({ it, s });
    });
    hits.sort((a, b) => b.s - a.s);
    searchHits = hits.slice(0, 9).map((h) => h.it);
    searchSel = searchHits.length ? 0 : -1;
    drawSearch();
  }
  function drawSearch() {
    searchList.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
    if (!searchHits.length) {
      searchList.innerHTML = `<li class="r-empty">NO MATCH IN BONES OR TERMS</li>`;
      return;
    }
    searchList.innerHTML = searchHits.map((it, i) => {
      const name = it.kind === "bone" ? it.name : it.term;
      const tag = it.kind === "bone" ? `BONE · ×${it.count} · ${it.group}` : `TERM · ${CATS[it.cat] || it.cat}`;
      return `<li><button type="button" role="option" data-key="${esc(it.key)}" aria-selected="${i === searchSel}">
        <span class="r-name">${esc(name)}</span><span class="r-tag">${esc(tag.toUpperCase())}</span></button></li>`;
    }).join("");
  }
  function closeSearch() {
    searchList.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
    searchHits = [];
    searchSel = -1;
  }
  searchInput.addEventListener("input", runSearch);
  searchInput.addEventListener("focus", () => { if (searchInput.value.trim()) runSearch(); });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!searchHits.length) return;
      e.preventDefault();
      searchSel = (searchSel + (e.key === "ArrowDown" ? 1 : -1) + searchHits.length) % searchHits.length;
      drawSearch();
    } else if (e.key === "Enter" && searchSel >= 0) {
      e.preventDefault();
      jumpTo(searchHits[searchSel].key);
    } else if (e.key === "Escape") {
      closeSearch();
      searchInput.blur();
    }
  });
  searchList.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus so click registers
  searchList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-key]");
    if (btn) jumpTo(btn.dataset.key);
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search")) closeSearch(); });

  // Jump to a card: switch mode, clear filters, open the card and flash it.
  function jumpTo(key) {
    const it = ITEMS.get(key);
    if (!it) return;
    closeSearch();
    searchInput.blur();
    let el;
    if (it.kind === "bone") {
      Object.assign(atlas, { division: "all", region: null, type: null, q: "" });
      $("#boneSearch").value = "";
      setMode("atlas", false);
      el = document.getElementById("bone-" + it.id);
      if (el) toggleCard(el, true);
    } else {
      Object.assign(lex, { cat: "all", q: "" });
      $("#termSearch").value = "";
      setMode("lexicon", false);
      el = document.getElementById("term-" + it.id);
    }
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("ping");
    setTimeout(() => el.classList.remove("ping"), 1800);
  }

  /* ═════════ ATLAS ═════════ */
  const atlas = { division: "all", region: null, type: null, q: "" };

  function regionDivision(region) {
    const b = BONES.find((x) => x.region === region);
    return b ? b.division : "all";
  }
  function bonesMatching(opts) {
    const q = (opts.q || "").trim().toLowerCase();
    return BONES.filter((b) =>
      (opts.division === "all" || b.division === opts.division) &&
      (!opts.region || b.region === opts.region) &&
      (!opts.type || b.type === opts.type) &&
      (!q || [b.name, b.common, b.group, b.type, b.pearl].join(" ").toLowerCase().includes(q))
    );
  }

  function renderAtlasPills() {
    const divs = [["all", "ALL", TOTAL], ["axial", "AXIAL", AXIAL], ["appendicular", "APPENDICULAR", APPEND]];
    $("#divisionPills").innerHTML = divs.map(([id, label, n]) =>
      `<button class="pill" data-division="${id}" aria-pressed="${atlas.division === id}">${label} <span class="num">[${n}]</span></button>`
    ).join("");

    const regionIds = Object.keys(REGIONS).filter((r) => atlas.division === "all" || regionDivision(r) === atlas.division);
    $("#regionPills").innerHTML =
      `<button class="pill" data-region="" aria-pressed="${!atlas.region}">ALL REGIONS</button>` +
      regionIds.map((r) =>
        `<button class="pill" data-region="${r}" aria-pressed="${atlas.region === r}">${REGIONS[r].toUpperCase()} <span class="num">[${sum(BONES.filter((b) => b.region === r))}]</span></button>`
      ).join("");

    const base = { division: atlas.division, region: atlas.region, type: null, q: "" };
    $("#typePills").innerHTML =
      `<button class="pill" data-type="" aria-pressed="${!atlas.type}">ALL TYPES</button>` +
      TYPES.map((t) => {
        const n = sum(bonesMatching(Object.assign({}, base, { type: t })));
        return `<button class="pill" data-type="${t}" aria-pressed="${atlas.type === t}" ${n ? "" : "disabled"}>${t.toUpperCase()} <span class="num">[${n}]</span></button>`;
      }).join("");
  }

  function boneCard(b) {
    const key = "b:" + b.id;
    return `<article class="card" id="bone-${b.id}" data-key="${key}">
      <button class="card__btn" type="button" aria-expanded="false" aria-controls="bone-${b.id}-body">
        <span class="card__name">${esc(b.name)}</span>
        <span class="card__count num">×${b.count}<small>IN BODY</small></span>
        <span class="card__common">${esc(b.common)}</span>
        <span class="card__tags">
          <span class="t t--cyan">${b.division}</span>
          <span class="t">${b.type}</span>
          <span class="t">${esc(b.group)}</span>
          ${isMastered(key) ? '<span class="t t--ok">✓ mastered</span>' : ""}
        </span>
      </button>
      <div class="card__body" id="bone-${b.id}-body" hidden>
        <span class="pearl">▲ HIGH-YIELD PEARL</span>
        <p>${esc(b.pearl)}</p>
      </div>
      <span class="card__chev" aria-hidden="true">▾</span>
    </article>`;
  }

  function renderAtlas() {
    renderAtlasPills();
    const list = bonesMatching(atlas);
    const n = sum(list);
    $("#boneTotal").textContent = n;
    $("#boneEntries").textContent = list.length;
    $("#boneAxial").textContent = sum(list.filter((b) => b.division === "axial"));
    $("#boneApp").textContent = sum(list.filter((b) => b.division === "appendicular"));
    $("#boneMastered").textContent = list.filter((b) => isMastered("b:" + b.id)).length + "/" + list.length;
    $("#boneMeter").style.transform = `scaleX(${TOTAL ? n / TOTAL : 0})`;
    $("#skelRegion").textContent = atlas.region ? REGIONS[atlas.region].toUpperCase() : atlas.division.toUpperCase();

    if (!list.length) {
      $("#boneList").innerHTML = `<p class="empty">NO BONES MATCH THESE FILTERS</p>`;
    } else {
      // group headers ("CARPALS · 16") keep the long list scannable
      let html = "", group = null;
      list.forEach((b) => {
        if (b.group !== group) {
          group = b.group;
          const gTotal = sum(list.filter((x) => x.group === group));
          html += `<div class="group-h mono">${esc(group.toUpperCase())} <b class="num">${gTotal}</b></div>`;
        }
        html += boneCard(b);
      });
      $("#boneList").innerHTML = html;
    }
    highlightSkeleton();
  }

  function toggleCard(card, force) {
    const btn = $(".card__btn", card);
    const body = $(".card__body", card);
    const open = force !== undefined ? force : btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    body.hidden = !open;
    card.dataset.open = String(open);
  }

  $("#divisionPills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-division]");
    if (!b) return;
    atlas.division = b.dataset.division;
    if (atlas.region && atlas.division !== "all" && regionDivision(atlas.region) !== atlas.division) atlas.region = null;
    atlas.type = null;
    renderAtlas();
  });
  $("#regionPills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-region]");
    if (!b) return;
    atlas.region = b.dataset.region || null;
    atlas.type = null;
    renderAtlas();
  });
  $("#typePills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-type]");
    if (!b) return;
    atlas.type = b.dataset.type || null;
    renderAtlas();
  });
  $("#boneSearch").addEventListener("input", (e) => { atlas.q = e.target.value; renderAtlas(); });
  $("#boneList").addEventListener("click", (e) => {
    const btn = e.target.closest(".card__btn");
    if (btn) toggleCard(btn.closest(".card"));
  });

  /* ═════════ SVG skeleton (built in code so left/right sides mirror exactly) ═════════ */
  function buildSkeleton() {
    const svg = $("#skeleton");
    // Each shape is drawn twice: visible + a wide invisible "hit" copy that makes thin bones easy to click.
    const P = (d, fill) => `<path d="${d}"${fill ? ' class="fill"' : ""}/><path class="hit" d="${d}"/>`;
    const C = (cx, cy, r) => `<circle class="fill" cx="${cx}" cy="${cy}" r="${r}"/><circle class="hit" cx="${cx}" cy="${cy}" r="${r + 3}"/>`;
    const mirror = (inner) => inner + `<g transform="translate(200 0) scale(-1 1)">${inner}</g>`;

    let ribs = "";
    for (let i = 0; i < 12; i++) {
      const y = 106 + i * 7.5;
      const reach = i < 10 ? 70 - Math.min(i, 6) * 0.6 : 74; // floating ribs stop short
      ribs += P(i < 10
        ? `M97 ${y} C 72 ${y - 2}, ${reach - 8} ${y + 8}, ${reach} ${y + 22}`
        : `M97 ${y} C 84 ${y}, 78 ${y + 4}, ${reach} ${y + 10}`);
    }
    let spine = "";
    for (let y = 80; y <= 230; y += 7.5) spine += P(`M97 ${y}h6v4.5h-6z`, true);
    let hand = P("M36 240h12v8H36z", true);
    [34, 38, 42, 46].forEach((x, i) => { hand += P(`M${x} 250 L${x - 1 + i * 0.3} 266`) + P(`M${x - 1} 269 L${x - 1.5} 284`); });
    hand += P("M49 246 L55 258") + P("M56 261 L59 272");
    let foot = P("M80 428h14v8H80z", true);
    [[82, 78], [86, 85], [90, 92], [94, 99]].forEach(([x, x2]) => { foot += P(`M${x} 438 L${x2} 452`) + P(`M${x2} 455 L${x2 + (x2 - x) * 0.3} 462`); });

    const regions = {
      spine: spine + P("M92 238 L108 238 L100 262 Z", true) + P("M99 264h2v6h-2z", true),
      pectoral: mirror(P("M96 100 L62 94") + P("M64 98 L80 102 L72 130 Z", true)),
      thorax: mirror(ribs) + P("M96 102 h8 v72 l-4 8 l-4 -8 z", true),
      upper: mirror(P("M58 100 L48 172") + P("M50 176 L46 236") + P("M44 176 L38 236") + hand),
      pelvic: mirror(P("M98 236 Q72 226 64 246 Q68 266 90 276 L96 262 Z", true)),
      lower: mirror(P("M80 278 L86 350") + C(87, 357, 4) + P("M89 364 L91 424") + P("M81 366 L83 422") + foot),
      hyoid: P("M92 86 Q100 92 108 86"),
      cranial: P("M76 40 C76 10 124 10 124 40 L124 46 L76 46 Z", true),
      facial: P("M78 46 L122 46 L120 58 Q116 72 100 77 Q84 72 80 58 Z", true) + P("M85 50h10v6H85z") + P("M105 50h10v6h-10z") + P("M98 60h4v5h-4z"),
      ossicles: C(71, 52, 3) + C(129, 52, 3),
    };
    svg.innerHTML = Object.entries(regions).map(([r, inner]) => {
      const n = sum(BONES.filter((b) => b.region === r));
      return `<g class="reg" data-region="${r}" tabindex="0" role="button" aria-pressed="false" aria-label="${REGIONS[r]}: ${n} bones"><title>${REGIONS[r]} · ${n}</title>${inner}</g>`;
    }).join("");

    const choose = (g) => {
      const r = g.dataset.region;
      atlas.region = atlas.region === r ? null : r;
      if (atlas.region && atlas.division !== "all" && regionDivision(r) !== atlas.division) atlas.division = "all";
      atlas.type = null;
      renderAtlas();
    };
    svg.addEventListener("click", (e) => { const g = e.target.closest(".reg"); if (g) choose(g); });
    svg.addEventListener("keydown", (e) => {
      const g = e.target.closest(".reg");
      if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choose(g); }
    });
  }
  function highlightSkeleton() {
    $$("#skeleton .reg").forEach((g) => {
      const r = g.dataset.region;
      const on = atlas.region ? r === atlas.region : (atlas.division === "all" ? false : regionDivision(r) === atlas.division);
      g.classList.toggle("on", on);
      g.setAttribute("aria-pressed", String(atlas.region === r));
    });
  }

  /* ═════════ LEXICON ═════════ */
  const lex = { cat: "all", q: "" };

  function termMatches(t, q) {
    if (!q) return true;
    const hay = [t.term, t.def, t.mcat, t.aamc, ...t.roots.flat()].join(" ").toLowerCase();
    return hay.includes(q);
  }
  function rootsHTML(roots) {
    return roots.map((r) => `<span class="root">${esc(r[0].toUpperCase())} <i>[${esc(r[1])}]</i></span>`).join('<span class="plus">+</span>');
  }
  function renderLexicon() {
    const counts = { all: TERMS.length };
    TERMS.forEach((t) => { counts[t.cat] = (counts[t.cat] || 0) + 1; });
    $("#catPills").innerHTML = [["all", "ALL"]].concat(Object.entries(CATS)).map(([id, label]) =>
      `<button class="pill" data-cat="${id}" aria-pressed="${lex.cat === id}">${esc(label.toUpperCase())} <span class="num">[${counts[id] || 0}]</span></button>`
    ).join("");

    const q = lex.q.trim().toLowerCase();
    const list = TERMS.filter((t) => (lex.cat === "all" || t.cat === lex.cat) && termMatches(t, q));
    $("#termCount").textContent = `${list.length} / ${TERMS.length}`;
    $("#termList").innerHTML = list.length ? list.map((t) => `
      <article class="card card--term" id="term-${t.id}">
        <div class="card__tags">
          <span class="t t--cyan">AAMC ${esc(t.aamc)}</span>
          <span class="t">${esc(CATS[t.cat] || t.cat)}</span>
          ${isMastered("t:" + t.id) ? '<span class="t t--ok">✓ mastered</span>' : ""}
        </div>
        <h3>${esc(t.term)}</h3>
        <div class="roots">${rootsHTML(t.roots)}</div>
        <p class="term__def">${esc(t.def)}</p>
        <div class="term__link"><b>▲ MCAT CONNECTION</b>${esc(t.mcat)}</div>
      </article>`).join("") : `<p class="empty">NO TERMS MATCH — TRY A ROOT LIKE “OSTEO” OR “LYSIS”</p>`;
  }
  $("#catPills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    lex.cat = b.dataset.cat;
    renderLexicon();
  });
  $("#termSearch").addEventListener("input", (e) => { lex.q = e.target.value; renderLexicon(); });

  /* ═════════ DRILL TERMINAL ═════════ */
  const boneKeys = (fn) => BONES.filter(fn || (() => true)).map((b) => "b:" + b.id);
  const termKeys = () => TERMS.map((t) => "t:" + t.id);
  const DECKS = [
    { id: "bones", label: "ALL 206 BONES", keys: () => boneKeys(), info: () => `${BONES.length} bone cards covering all ${TOTAL} bones` },
    { id: "axial", label: "AXIAL ONLY", keys: () => boneKeys((b) => b.division === "axial"), info: () => `${boneKeys((b) => b.division === "axial").length} cards · ${AXIAL} axial bones` },
    { id: "appendicular", label: "APPENDICULAR ONLY", keys: () => boneKeys((b) => b.division === "appendicular"), info: () => `${boneKeys((b) => b.division === "appendicular").length} cards · ${APPEND} appendicular bones` },
    { id: "systems", label: "MCAT SYSTEMS", keys: termKeys, info: () => `${TERMS.length} MCAT terms across ${Object.keys(CATS).length} categories` },
    { id: "mixed", label: "MIXED EXAM SIM", keys: () => boneKeys().concat(termKeys()), info: () => `${ITEMS.size} cards · bones + terms shuffled together` },
    { id: "missed", label: "MISSED REVIEW", keys: () => store.missed.slice(), info: () => store.missed.length ? `${store.missed.length} cards you got wrong — clear them by answering right` : "Queue is empty. Miss something in a session and it lands here." },
  ];
  const drill = { deck: "bones", mode: "flash", qlen: 10 };
  let S = null; // the running session
  let timerId = null, rafId = null;

  function renderDeckPills() {
    $("#deckPills").innerHTML = DECKS.map((d) => {
      const n = d.keys().length;
      return `<button class="pill" data-deck="${d.id}" aria-pressed="${drill.deck === d.id}">${d.label} <span class="num">[${n}]</span></button>`;
    }).join("");
    const deck = DECKS.find((d) => d.id === drill.deck);
    const keys = deck.keys();
    const mastered = keys.filter(isMastered).length;
    $("#deckInfo").textContent = `${deck.info()} · ${mastered} mastered`;
    $("#lenField").hidden = drill.mode !== "quiz";
    if (!S) setStats(null, keys);
  }
  function setStats(sess, keys) {
    const k = sess ? sess.deckKeys : keys;
    $("#dAcc").textContent = sess && sess.answered ? Math.round((sess.correct / sess.answered) * 100) + "%" : "—";
    $("#dStreak").textContent = sess ? sess.streak : 0;
    $("#dProg").textContent = sess ? `${Math.min(sess.i + (sess.done ? 0 : 1), sess.queue.length)}/${sess.queue.length}` : "0/0";
    $("#dMastered").textContent = `${k.filter(isMastered).length}/${k.length}`;
  }

  $("#deckPills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-deck]");
    if (!b) return;
    drill.deck = b.dataset.deck;
    renderDeckPills();
  });
  $$("[data-dmode]").forEach((b) => b.addEventListener("click", () => {
    drill.mode = b.dataset.dmode;
    $$("[data-dmode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderDeckPills();
  }));
  $$("[data-qlen]").forEach((b) => b.addEventListener("click", () => {
    drill.qlen = Number(b.dataset.qlen);
    $$("[data-qlen]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));
  $("#drillStart").addEventListener("click", startSession);
  $("#resetProgress").addEventListener("click", () => {
    if (!window.confirm("Erase all saved mastery, missed queue and best streak on this browser?")) return;
    store = fresh();
    saveStore();
    S = null;
    stopTimer();
    updateStatus();
    renderDeckPills();
    showIdle();
  });

  function showIdle(msg) {
    $("#drillScreen").innerHTML = `<div class="idle">
      <svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="idle__icon" aria-hidden="true"><path fill="currentColor" d="M2 3h3v2h1v1h4V5h1V3h3v3h-1v1h-1v2h1v1h1v3h-3v-2h-1v-1H6v1H5v2H2v-3h1V9h1V7H3V6H2z"/></svg>
      <p class="mono">${esc(msg || "PICK A DECK AND PRESS START")}</p>
      <p class="idle__keys mono"><kbd>Space</kbd> flip · <kbd>1</kbd>–<kbd>4</kbd> answer · <kbd>Enter</kbd> next · <kbd>/</kbd> search</p></div>`;
  }

  function startSession() {
    stopTimer();
    const deck = DECKS.find((d) => d.id === drill.deck);
    const deckKeys = deck.keys();
    if (!deckKeys.length) { S = null; showIdle("THIS DECK IS EMPTY — TRY ANOTHER"); return; }
    // Unmastered cards first, each half shuffled, so practice goes where it is needed.
    const ordered = shuffle(deckKeys.filter((k) => !isMastered(k))).concat(shuffle(deckKeys.filter(isMastered)));
    const queue = drill.mode === "quiz" ? ordered.slice(0, Math.min(drill.qlen, ordered.length)) : ordered;
    S = { mode: drill.mode, deckKeys, queue, i: 0, correct: 0, answered: 0, streak: 0, bestThis: 0, missed: [], flipped: false, locked: false, q: null, done: false };
    store.sessions++;
    saveStore();
    updateStatus();
    showCard();
    $("#drillScreen").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function answer(ok) {
    const key = S.queue[S.i];
    S.answered++;
    if (ok) {
      S.correct++; S.streak++;
      S.bestThis = Math.max(S.bestThis, S.streak);
      if (S.streak > store.best) store.best = S.streak;
    } else {
      S.streak = 0;
      if (!S.missed.includes(key)) S.missed.push(key);
    }
    record(key, ok);
    setStats(S);
  }
  function next() {
    stopTimer();
    S.i++;
    if (S.i >= S.queue.length) return showSummary();
    showCard();
  }
  function showCard() {
    S.flipped = false; S.locked = false;
    setStats(S);
    if (S.mode === "flash") renderFlash(); else renderQuiz();
  }

  /* — flashcards — */
  function frontHTML(it) {
    if (it.kind === "bone") {
      return `<span class="face__kicker">BONE · ${it.division.toUpperCase()} · ${esc(it.group.toUpperCase())}</span>
        <div class="face__big">${esc(it.name)}</div>
        <span class="face__hint">Recall: common name · count · bone type · one exam fact</span>`;
    }
    return `<span class="face__kicker">TERM · ${esc((CATS[it.cat] || "").toUpperCase())} · AAMC ${esc(it.aamc)}</span>
      <div class="face__big">${esc(it.term)}</div>
      <span class="face__hint">Recall: break it into roots · define it · link it to the MCAT</span>`;
  }
  function backHTML(it) {
    if (it.kind === "bone") {
      return `<span class="face__kicker">ANSWER · ${esc(it.name.toUpperCase())}</span>
        <div class="face__big">${esc(it.common)}</div>
        <div class="facts"><span class="t t--cyan">×${it.count} in body</span><span class="t">${it.type}</span><span class="t">${it.division}</span><span class="t">${esc(it.group)}</span></div>
        <span class="pearl">▲ HIGH-YIELD PEARL</span><p>${esc(it.pearl)}</p>`;
    }
    return `<span class="face__kicker">ANSWER</span>
      <div class="face__big" style="margin:0;font-size:24px">${esc(it.term)}</div>
      <div class="roots">${rootsHTML(it.roots)}</div>
      <p class="term__def">${esc(it.def)}</p>
      <div class="term__link"><b>▲ MCAT CONNECTION</b>${esc(it.mcat)}</div>`;
  }
  function renderFlash() {
    const it = ITEMS.get(S.queue[S.i]);
    $("#drillScreen").innerHTML = `
      <div class="flash">
        <button class="flashcard" type="button" id="flashcard" aria-label="Flashcard, press Space to flip">
          <div class="flashcard__inner">
            <div class="face face--front">${frontHTML(it)}</div>
            <div class="face face--back" aria-hidden="true">${backHTML(it)}</div>
          </div>
        </button>
      </div>
      <div class="actions" id="flashActions">
        <button class="act" type="button" data-act="flip"><kbd>Space</kbd>FLIP CARD</button>
      </div>`;
    $("#flashcard").addEventListener("click", flip);
    $("#flashActions").addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      if (b.dataset.act === "flip") flip();
      if (b.dataset.act === "miss") gradeFlash(false);
      if (b.dataset.act === "got") gradeFlash(true);
    });
  }
  function flip() {
    if (!S || S.mode !== "flash" || S.done) return;
    S.flipped = !S.flipped;
    const card = $("#flashcard");
    card.classList.toggle("is-flipped", S.flipped);
    $(".face--front", card).setAttribute("aria-hidden", String(S.flipped));
    $(".face--back", card).setAttribute("aria-hidden", String(!S.flipped));
    if (S.flipped) {
      $("#flashActions").innerHTML = `
        <button class="act act--bad" type="button" data-act="miss"><kbd>1</kbd>MISSED IT</button>
        <button class="act act--ok" type="button" data-act="got"><kbd>2</kbd>GOT IT</button>`;
    }
  }
  function gradeFlash(ok) {
    if (!S.flipped || S.locked) return;
    S.locked = true;
    answer(ok);
    next();
  }

  /* — timed multiple choice — */
  function makeQuestion(it) {
    const others = (pool) => pool.filter((x) => x.key !== it.key);
    if (it.kind === "bone") {
      const bones = Array.from(ITEMS.values()).filter((x) => x.kind === "bone");
      const variants = ["common", "type", "group", "count"];
      const v = variants[Math.floor(Math.random() * variants.length)];
      if (v === "common") {
        const pool = others(bones).filter((x) => x.common !== it.common);
        const same = pool.filter((x) => x.division === it.division);
        const wrong = pick(same.length >= 3 ? same : pool, 3).map((x) => x.name);
        return { prompt: `Which bone is commonly called the <em>“${esc(it.common)}”</em>?`, right: it.name, opts: shuffle([it.name, ...wrong]) };
      }
      if (v === "type") {
        const wrong = pick(TYPES.filter((t) => t !== it.type), 3);
        return { prompt: `What bone type (by shape) is the <em>${esc(it.name)}</em>?`, right: cap(it.type), opts: shuffle([it.type, ...wrong]).map(cap) };
      }
      if (v === "group") {
        const groups = Array.from(new Set(BONES.map((b) => b.group))).filter((g) => g !== it.group);
        const wrong = pick(groups, 3);
        return { prompt: `Which skeletal group does the <em>${esc(it.name)}</em> belong to?`, right: it.group, opts: shuffle([it.group, ...wrong]) };
      }
      const pool = [1, 2, 4, 5, 6, 8, 10, 12, 14].filter((n) => n !== it.count);
      const wrong = pick(pool, 3).map(String);
      return { prompt: `How many <em>${esc(it.name)}</em> does an adult skeleton have in total?`, right: String(it.count), opts: shuffle([String(it.count), ...wrong]) };
    }
    const terms = Array.from(ITEMS.values()).filter((x) => x.kind === "term");
    const same = others(terms).filter((x) => x.cat === it.cat);
    const pool = same.length >= 3 ? same : others(terms);
    if (Math.random() < 0.5) {
      const wrong = pick(pool, 3).map((x) => x.term);
      return { prompt: `Which term matches: <em>${esc(it.def)}</em>`, right: it.term, opts: shuffle([it.term, ...wrong]) };
    }
    const wrong = pick(pool, 3).map((x) => x.def);
    return { prompt: `What does <em>${esc(it.term)}</em> mean?`, right: it.def, opts: shuffle([it.def, ...wrong]) };
  }
  function renderQuiz() {
    const it = ITEMS.get(S.queue[S.i]);
    S.q = makeQuestion(it);
    const kind = it.kind === "bone" ? `BONE · ${it.division.toUpperCase()}` : `TERM · ${(CATS[it.cat] || "").toUpperCase()}`;
    $("#drillScreen").innerHTML = `
      <span class="q__kicker">Q${S.i + 1} · ${esc(kind)}</span>
      <p class="q__prompt">${S.q.prompt}</p>
      <div class="opts" id="opts">
        ${S.q.opts.map((o, i) => `<button class="opt" type="button" data-i="${i}"><span class="k">${i + 1}</span><span>${esc(o)}</span></button>`).join("")}
      </div>
      <div id="qFeedback"></div>`;
    $("#opts").addEventListener("click", (e) => {
      const b = e.target.closest(".opt");
      if (b) chooseOpt(Number(b.dataset.i));
    });
    startTimer(25);
  }
  function chooseOpt(i) {
    if (!S || S.mode !== "quiz" || S.locked) return;
    S.locked = true;
    stopTimer();
    const it = ITEMS.get(S.queue[S.i]);
    const timedOut = i < 0;
    const ok = !timedOut && S.q.opts[i] === S.q.right;
    $$("#opts .opt").forEach((b, j) => {
      b.disabled = true;
      if (S.q.opts[j] === S.q.right) b.classList.add("right");
      else if (j === i) b.classList.add("wrong");
    });
    answer(ok);
    const why = it.kind === "bone" ? `${it.name} = ${it.common} · ×${it.count} · ${it.type}. ${it.pearl}` : `${it.term}: ${it.def} ${it.mcat}`;
    $("#qFeedback").innerHTML = `
      <div class="feedback ${ok ? "ok" : "bad"}"><b>${ok ? "✓ CORRECT" : timedOut ? "⏱ TIME UP" : "✗ NOT QUITE"}</b><br>${esc(why)}</div>
      <div class="actions"><button class="act" type="button" id="qNext"><kbd>Enter</kbd>${S.i + 1 >= S.queue.length ? "SEE RESULTS" : "NEXT QUESTION"}</button></div>`;
    $("#qNext").addEventListener("click", next);
    $("#qNext").focus({ preventScroll: true });
  }
  function startTimer(seconds) {
    stopTimer();
    const wrap = $("#dTimerWrap"), bar = $("#timerBar"), fill = $("#timerBar span");
    wrap.hidden = false; bar.hidden = false;
    const end = performance.now() + seconds * 1000;
    const tick = (now) => {
      const left = Math.max(0, end - now);
      fill.style.transform = `scaleX(${left / (seconds * 1000)})`;
      $("#dTimer").textContent = Math.ceil(left / 1000);
      bar.classList.toggle("low", left < 6000);
      if (left <= 0) { chooseOpt(-1); return; }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }
  function stopTimer() {
    if (rafId) cancelAnimationFrame(rafId);
    if (timerId) clearInterval(timerId);
    rafId = timerId = null;
    const wrap = $("#dTimerWrap"), bar = $("#timerBar");
    if (wrap) wrap.hidden = true;
    if (bar) bar.hidden = true;
  }

  /* — summary — */
  function showSummary() {
    S.done = true;
    stopTimer();
    setStats(S);
    const acc = S.answered ? Math.round((S.correct / S.answered) * 100) : 0;
    const missedHTML = S.missed.length ? `<p class="mono" style="font-size:11px;letter-spacing:.16em;color:var(--muted);margin:18px 0 0">MISSED THIS SESSION → ADDED TO REVIEW QUEUE</p>
      <ul class="sum__list">${S.missed.map((k) => {
        const it = ITEMS.get(k);
        return it.kind === "bone"
          ? `<li><strong>${esc(it.name)}</strong><span>${esc(it.common)} · ×${it.count} · ${it.type}</span></li>`
          : `<li><strong>${esc(it.term)}</strong><span>${esc(it.def)}</span></li>`;
      }).join("")}</ul>` : `<p class="mono" style="color:var(--ok);margin-top:16px">CLEAN RUN — NOTHING MISSED.</p>`;
    $("#drillScreen").innerHTML = `
      <span class="q__kicker">SESSION COMPLETE · ${S.mode === "quiz" ? "TIMED QUIZ" : "FLASHCARDS"}</span>
      <div class="sum__big">
        <div><span class="num">${acc}%</span><span>ACCURACY</span></div>
        <div><span class="num">${S.correct}/${S.answered}</span><span>CORRECT</span></div>
        <div><span class="num">${S.bestThis}</span><span>BEST STREAK</span></div>
        <div><span class="num">${S.deckKeys.filter(isMastered).length}/${S.deckKeys.length}</span><span>DECK MASTERED</span></div>
      </div>
      ${missedHTML}
      <div class="actions">
        <button class="act" type="button" id="sumAgain"><kbd>Enter</kbd>NEW SESSION</button>
        ${store.missed.length ? `<button class="act act--bad" type="button" id="sumMissed">REVIEW MISSED [${store.missed.length}]</button>` : ""}
      </div>`;
    $("#sumAgain").addEventListener("click", startSession);
    const m = $("#sumMissed");
    if (m) m.addEventListener("click", () => { drill.deck = "missed"; renderDeckPills(); startSession(); });
    renderDeckPills();
  }

  /* ═════════ keyboard shortcuts ═════════ */
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "/" && !isTyping(document.activeElement)) {
      e.preventDefault();
      searchInput.focus();
      return;
    }
    if (isTyping(document.activeElement) || mode !== "drill" || !S) return;
    if (S.done) {
      if (e.key === "Enter") { e.preventDefault(); startSession(); }
      return;
    }
    if (S.mode === "flash") {
      if (e.key === " " || e.code === "Space") { e.preventDefault(); flip(); }
      else if (e.key === "1") gradeFlash(false);
      else if (e.key === "2") gradeFlash(true);
    } else {
      if (!S.locked && /^[1-4]$/.test(e.key)) { e.preventDefault(); chooseOpt(Number(e.key) - 1); }
      else if (S.locked && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); }
    }
  });

  /* ═════════ wire up the rest ═════════ */
  $$(".mode-btn").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode, true)));
  $$("[data-mode-link]").forEach((el) => el.addEventListener("click", (e) => {
    e.preventDefault();
    if (el.dataset.deck) drill.deck = el.dataset.deck;
    setMode(el.dataset.modeLink, el.tagName !== "A");
  }));
  $("#ctaDrill").addEventListener("click", () => setMode("drill", true));

  // Data self-check shown in the footer (and the console) so a missing bone is impossible to miss.
  const okData = TOTAL === 206 && AXIAL === 80 && APPEND === 126;
  const check = $("#footCheck");
  check.textContent = okData ? `206/206 VERIFIED · AXIAL ${AXIAL} · APPENDICULAR ${APPEND}` : `COUNT MISMATCH: ${TOTAL} (axial ${AXIAL}, appendicular ${APPEND})`;
  check.className = okData ? "ok" : "bad";
  if (!okData) console.warn("OSTEODEX bone count mismatch", { TOTAL, AXIAL, APPEND });

  buildSkeleton();
  updateStatus();
  setMode((location.hash || "").slice(1) || "atlas", false);
})();
