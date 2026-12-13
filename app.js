// BINGO27 Card Maker — v1, client-side only, no accounts, no network calls.
"use strict";

const ALL_TILES = Object.values(TILE_LIBRARY).flat();
const FREE = "MAIN CHARACTER";
let card = new Array(25).fill("");
let selectedCell = -1;
let pickerCategory = "All";
let playerArchetype = null;
const quizAnswers = new Array(QUIZ.length).fill(-1);

const $ = s => document.querySelector(s);
const gridEl = $("#grid");

function uniqueRandomTiles(n, pool) {
  const copy = [...new Set(pool || ALL_TILES)];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
function setCard(tiles24) {
  card = [];
  let k = 0;
  for (let i = 0; i < 25; i++) card.push(i === 12 ? FREE : tiles24[k++]);
  renderCard();
}
function renderCard() {
  gridEl.innerHTML = "";
  card.forEach((t, i) => {
    const d = document.createElement("div");
    d.className = "cell" + (i === 12 ? " free" : "") + (i === selectedCell ? " sel" : "");
    d.textContent = t;
    if (i !== 12) d.addEventListener("click", () => openPicker(i));
    gridEl.appendChild(d);
  });
  $("#cardMeta").textContent = playerArchetype ? "Player: " + ARCHETYPES[playerArchetype].tag : "Tap any tile to swap it";
}

/* ---------- Picker modal ---------- */
function openPicker(i) {
  selectedCell = i; renderCard(); renderPicker();
  $("#modal").classList.add("open");
}
function closePicker() { $("#modal").classList.remove("open"); selectedCell = -1; renderCard(); }
function renderPicker() {
  const cats = $("#catChips"); cats.innerHTML = "";
  ["All", ...CATEGORIES].forEach(c => {
    const b = document.createElement("button");
    b.className = "chip" + (pickerCategory === c ? " on" : "");
    b.textContent = c;
    b.addEventListener("click", () => { pickerCategory = c; renderPicker(); });
    cats.appendChild(b);
  });
  const q = ($("#search").value || "").toLowerCase();
  let pool = pickerCategory === "All" ? ALL_TILES : TILE_LIBRARY[pickerCategory];
  if (q) pool = ALL_TILES.filter(t => t.toLowerCase().includes(q));
  const list = $("#tileList"); list.innerHTML = "";
  pool.slice(0, 80).forEach(t => {
    const b = document.createElement("button");
    b.className = "tilePick"; b.textContent = t;
    b.addEventListener("click", () => { card[selectedCell] = t; closePicker(); });
    list.appendChild(b);
  });
  if (!pool.length) list.innerHTML = "<p style='color:var(--muted)'>No tiles match — write your own below.</p>";
  else if (pool.length > 80) {
    const note = document.createElement("p");
    note.style.color = "var(--muted)";
    note.textContent = "Showing the first 80 tiles — search above to find the rest.";
    list.appendChild(note);
  }
}

/* ---------- Quiz ---------- */
function renderQuiz() {
  const wrap = $("#quizQs"); wrap.innerHTML = "";
  QUIZ.forEach((item, qi) => {
    const div = document.createElement("div"); div.className = "q";
    div.innerHTML = "<h3>" + (qi + 1) + ". " + item.q + "</h3>";
    item.options.forEach((op, oi) => {
      const b = document.createElement("button");
      b.className = "opt" + (quizAnswers[qi] === oi ? " on" : "");
      b.textContent = op.t;
      b.addEventListener("click", () => { quizAnswers[qi] = oi; renderQuiz(); });
      div.appendChild(b);
    });
    wrap.appendChild(div);
  });
}
function revealPlayer() {
  if (quizAnswers.includes(-1)) { alert("Answer all 3 questions first — your Player is shy."); return; }
  const scores = {}; Object.keys(ARCHETYPES).forEach(a => scores[a] = 0);
  quizAnswers.forEach((ai, qi) => {
    const sc = QUIZ[qi].options[ai].scores;
    Object.entries(sc).forEach(([a, v]) => scores[a] += v);
  });
  playerArchetype = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
  const A = ARCHETYPES[playerArchetype];
  $("#pIcon").textContent = A.icon; $("#pTag").textContent = A.tag;
  $("#pLine").textContent = A.line; $("#pTrait").textContent = A.trait;
  $("#playerCard").style.display = "block";
  renderCard();
  $("#playerCard").scrollIntoView({behavior: "smooth", block: "center"});
}

/* ---------- Export: native canvas, 1080 x 1350 PNG ---------- */
function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(" "); const lines = []; let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  const use = lines.slice(0, maxLines);
  if (lines.length > maxLines && use.length) use[maxLines - 1] = use[maxLines - 1].replace(/…?$/, "…");
  const startY = y - ((use.length - 1) * lineH) / 2;
  use.forEach((l, i) => ctx.fillText(l, x, startY + i * lineH));
  return use.length;
}
function exportPNG() {
  const W = 1080, H = 1350;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#221a55"); bg.addColorStop(.6, "#171233"); bg.addColorStop(1, "#2b1040");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  // Header
  const hg = ctx.createLinearGradient(240, 0, 840, 0);
  hg.addColorStop(0, "#ffd23f"); hg.addColorStop(.55, "#ff5d8f"); hg.addColorStop(1, "#3ee6c4");
  ctx.fillStyle = hg; ctx.font = "900 92px system-ui, sans-serif";
  ctx.fillText("BINGO27", W / 2, 92);
  ctx.fillStyle = "#a79fe0"; ctx.font = "700 30px system-ui, sans-serif";
  ctx.fillText(playerArchetype ? "MY 2027 CARD · " + ARCHETYPES[playerArchetype].tag : "MY 2027 BINGO CARD", W / 2, 152);
  // Grid
  const gx = 54, gy = 196, gap = 12, cell = (W - gx * 2 - gap * 4) / 5, cellH = 196;
  card.forEach((t, i) => {
    const cx = gx + (i % 5) * (cell + gap), cy = gy + Math.floor(i / 5) * (cellH + gap);
    const free = i === 12;
    const g = ctx.createLinearGradient(cx, cy, cx + cell, cy + cellH);
    if (free) { g.addColorStop(0, "#ff5d8f"); g.addColorStop(1, "#b83a6e"); }
    else { g.addColorStop(0, "#2b2260"); g.addColorStop(1, "#241d52"); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(cx, cy, cell, cellH, 18); ctx.fill();
    ctx.strokeStyle = free ? "#ff8fb3" : "#463b96"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = (free ? "900 27px" : "600 21px") + " system-ui, sans-serif";
    wrapText(ctx, t, cx + cell / 2, cy + cellH / 2, cell - 18, 26, 6);
  });
  // Footer / branding — real hosted tool URL (short display form).
  ctx.fillStyle = "#ffd23f"; ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillText("cade99johnson-stack.github.io/bingo27", W / 2, 1288);
  ctx.fillStyle = "#a79fe0"; ctx.font = "600 22px system-ui, sans-serif";
  ctx.fillText("Make your own 2027 card — free at the link above", W / 2, 1324 - 6);
  const a = document.createElement("a");
  a.download = "bingo27-my-2027-card.png";
  a.href = cv.toDataURL("image/png");
  a.click();
}

/* ---------- Wire up ---------- */
function init() {
  setCard(uniqueRandomTiles(24));
  renderQuiz();
  $("#shuffle").addEventListener("click", () => setCard(uniqueRandomTiles(24)));
  $("#export").addEventListener("click", exportPNG);
  $("#export2").addEventListener("click", exportPNG);
  $("#reveal").addEventListener("click", revealPlayer);
  $("#closeModal").addEventListener("click", closePicker);
  $("#modal").addEventListener("click", e => { if (e.target.id === "modal") closePicker(); });
  $("#search").addEventListener("input", renderPicker);
  $("#customBtn").addEventListener("click", () => {
    const v = $("#customTile").value.trim();
    if (!v || selectedCell < 0) return;
    card[selectedCell] = v; $("#customTile").value = ""; closePicker();
  });
  const presets = $("#presets");
  Object.entries(PRESETS).forEach(([name, tiles]) => {
    const b = document.createElement("button");
    b.className = "preset";
    b.innerHTML = name + " Bingo <span>One tap · 24 tiles made for you</span>";
    b.addEventListener("click", () => { setCard([...tiles]); window.scrollTo({top: 0, behavior: "smooth"}); });
    presets.appendChild(b);
  });
  $("#groupBtn").addEventListener("click", () => {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    $("#groupOut").textContent = "Room code: " + code + " — share it with your group chat. Everyone opens BINGO27, builds a card from the same decks, and exports their PNG to the chat. (Live shared group page lands in v2 — the code + PNG loop works today.)";
  });
}
document.addEventListener("DOMContentLoaded", init);
