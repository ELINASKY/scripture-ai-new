
/* ---------- layouts (picture in picture): arrange several inputs on one screen with the mouse ---------- */
const LY_PRESETS = {
  pip: { name: "Picture in picture", boxes: [[0, 0, 100, 100], [68, 64, 28, 31]] },
  side: { name: "Side by side", boxes: [[0, 0, 50, 100], [50, 0, 50, 100]] },
  stack: { name: "Top and bottom", boxes: [[0, 0, 100, 50], [0, 50, 100, 50]] },
  grid: { name: "Four squares", boxes: [[0, 0, 50, 50], [50, 0, 50, 50], [0, 50, 50, 50], [50, 50, 50, 50]] },
  strip: { name: "Main picture and a side strip", boxes: [[0, 0, 75, 100], [76, 1, 23, 31], [76, 34, 23, 31], [76, 67, 23, 31]] },
};
const newLayer = (src, b) => ({ src: src || 0, x: b[0], y: b[1], w: b[2], h: b[3], fit: "fill", cl: 0, ct: 0, cr: 0, cb: 0, zoom: 100, px: 0, py: 0, bw: 0, bc: "#ffffff", round: 0, op: 100, show: true });
const lyPool = () => M.src.filter((x) => x.kind !== "layout");
function drawLayer(ctx, L, W, H) {
  const s = M.src.find((x) => x.id === L.src); if (!s || !L.show || s.kind === "layout") return; const t = s.tx; let el = s.el;
  if (t.key && t.key.on) { if (s._kf !== M.frames) { s._kf = M.frames; s._kc = keyed(s.el, t.key, s); } el = s._kc; }
  const [iw, ih] = dimsOf(el); if (!iw || !ih) return;
  let sx = (iw * t.cl) / 100, sy = (ih * t.ct) / 100, sw = iw * (1 - (t.cl + t.cr) / 100), sh = ih * (1 - (t.ct + t.cb) / 100);
  sx += (sw * L.cl) / 100; sy += (sh * L.ct) / 100; sw *= 1 - (L.cl + L.cr) / 100; sh *= 1 - (L.ct + L.cb) / 100; if (sw <= 1 || sh <= 1) return;
  const bx = (W * L.x) / 100, by = (H * L.y) / 100, bw = (W * L.w) / 100, bh = (H * L.h) / 100; if (bw < 2 || bh < 2) return;
  let dx = bx, dy = by, dw = bw, dh = bh;
  if (L.fit === "fit") { const k = Math.min(bw / sw, bh / sh); dw = sw * k; dh = sh * k; dx = bx + (bw - dw) / 2; dy = by + (bh - dh) / 2; }
  else if (L.fit === "fill") { const k = Math.max(bw / sw, bh / sh), nw = bw / k, nh = bh / k; sx += (sw - nw) / 2; sy += (sh - nh) / 2; sw = nw; sh = nh; }
  if (L.zoom !== 100 || L.px || L.py) { const z = L.zoom / 100, nw = sw / z, nh = sh / z; sx += (sw - nw) / 2 - (sw * L.px) / 100 / z; sy += (sh - nh) / 2 - (sh * L.py) / 100 / z; sw = nw; sh = nh; }
  sx = Math.max(0, Math.min(iw - 1, sx)); sy = Math.max(0, Math.min(ih - 1, sy)); sw = Math.min(sw, iw - sx); sh = Math.min(sh, ih - sy);
  ctx.save(); ctx.globalAlpha = L.op / 100;
  const rad = (Math.min(dw, dh) * L.round) / 100; ctx.beginPath(); if (rad > 0 && ctx.roundRect) ctx.roundRect(dx, dy, dw, dh, rad); else ctx.rect(dx, dy, dw, dh); ctx.clip();
  const f = []; if (t.bri !== 100) f.push(`brightness(${t.bri}%)`); if (t.con !== 100) f.push(`contrast(${t.con}%)`); if (t.sat !== 100) f.push(`saturate(${t.sat}%)`); if (t.hue) f.push(`hue-rotate(${t.hue}deg)`); if (f.length) ctx.filter = f.join(" ");
  if (t.flip) { ctx.translate(dx + dw / 2, 0); ctx.scale(-1, 1); ctx.drawImage(el, sx, sy, sw, sh, -dw / 2, dy, dw, dh); } else ctx.drawImage(el, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
  if (L.bw > 0) { ctx.save(); ctx.globalAlpha = L.op / 100; ctx.strokeStyle = L.bc; ctx.lineWidth = Math.max(1, (L.bw * W) / 1280); ctx.beginPath(); if (rad > 0 && ctx.roundRect) ctx.roundRect(dx, dy, dw, dh, rad); else ctx.rect(dx, dy, dw, dh); ctx.stroke(); ctx.restore(); }
}
function drawLayout(ctx, s, W, H) { ctx.fillStyle = s.bgc || "#000000"; ctx.fillRect(0, 0, W, H); for (const L of s.layers) drawLayer(ctx, L, W, H); }
function makeLayout(name, preset) {
  const cv = document.createElement("canvas"); cv.width = pgmC.width || 1280; cv.height = pgmC.height || 720;
  const s = addSource(name || "Layout", cv, null, "layout", { layers: [], bgc: "#000000" });
  s.update = () => { if (cv.width !== pgmC.width || cv.height !== pgmC.height) { cv.width = pgmC.width; cv.height = pgmC.height; } drawLayout(cv.getContext("2d"), s, cv.width, cv.height); };
  if (preset) applyPreset(s, preset); return s;
}
function applyPreset(s, key) { const P = LY_PRESETS[key]; if (!P) return; const pool = lyPool(); s.layers = P.boxes.map((b, i) => { const L = newLayer(pool[i] ? pool[i].id : 0, b); if (key === "pip" && i === 1) { L.bw = 3; L.round = 6; } return L; }); }
/* ----- the editor ----- */
const LY = { s: null, sel: -1, drag: null, crop: false, snap: true };
const lyCv = $("#lyCanvas"), lyCtx = lyCv.getContext("2d");
const LYH = { nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5] };
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
function lyOpen(s) { LY.s = s; LY.sel = s.layers.length ? s.layers.length - 1 : -1; LY.drag = null; $("#lyName").value = s.name; $("#lyBg").value = s.bgc || "#000000"; lyFill(); openModal("#lyModal"); }
function lyLayer() { return LY.s && LY.s.layers[LY.sel]; }
function lyFillList() {
  $("#lyList").innerHTML = LY.s.layers.map((L, i) => { const src = M.src.find((x) => x.id === L.src); return `<div class="lyr2${i === LY.sel ? " on" : ""}" data-i="${i}"><button data-a="eye" title="Show or hide">${L.show ? "👁" : "—"}</button><span class="nm">${i + 1}. ${src ? esc(src.name) : '<i>(no input)</i>'}</span><button data-a="up" title="Bring forward">▲</button><button data-a="down" title="Send backward">▼</button><button data-a="del" title="Remove">✕</button></div>`; }).join("") || '<div class="note" style="padding:8px">No inputs in this layout yet. Add one below.</div>';
  $("#lyAddSel").innerHTML = lyPool().map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("") || "<option value=''>No inputs yet</option>";
}
const LYF = { x: "x", y: "y", w: "w", h: "h", cl: "cl", ct: "ct", cr: "cr", cb: "cb", zoom: "zoom", px: "px", py: "py", bw: "bw", round: "round", op: "op" };
function lyFillProps() {
  const L = lyLayer(), box = $("#lyProps"); box.classList.toggle("off", !L); if (!L) return;
  const r = (v) => Math.round(v * 10) / 10;
  $("#lySrc").innerHTML = lyPool().map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("") + '<option value="0">(none)</option>'; $("#lySrc").value = String(L.src);
  $("#lyFit").value = L.fit; $("#lyBc").value = L.bc;
  for (const k in LYF) { const el = $("#ly_" + k); if (el && document.activeElement !== el) el.value = r(L[LYF[k]]); }
  $("#lyCropMode").classList.toggle("on", LY.crop);
}
function lyFill() { lyFillList(); lyFillProps(); }
function lyEdit(k, v) { const L = lyLayer(); if (!L) return; L[k] = v; if (k === "w") L.w = clampN(L.w, 2, 200); if (k === "h") L.h = clampN(L.h, 2, 200); }
for (const k in LYF) $("#ly_" + k).oninput = (e) => { lyEdit(LYF[k], +e.target.value || 0); };
$("#lySrc").onchange = (e) => { const L = lyLayer(); if (L) { L.src = +e.target.value; lyFillList(); } };
$("#lyFit").onchange = (e) => lyEdit("fit", e.target.value); $("#lyBc").oninput = (e) => lyEdit("bc", e.target.value);
$("#lyName").oninput = (e) => { if (LY.s) { LY.s.name = e.target.value || "Layout"; renderSrc(); } };
$("#lyBg").oninput = (e) => { if (LY.s) LY.s.bgc = e.target.value; };
$("#lySnap").onchange = (e) => (LY.snap = e.target.checked); $("#lyCropMode").onclick = () => { LY.crop = !LY.crop; lyFillProps(); };
$("#lyAdd").onclick = () => { const id = +$("#lyAddSel").value; if (!LY.s || !id) return toast("Add an input to the mixer first."); const n = LY.s.layers.length; LY.s.layers.push(newLayer(id, [10 + n * 4, 10 + n * 4, 40, 40])); LY.sel = LY.s.layers.length - 1; lyFill(); };
$("#lyPresetGo").onclick = () => { if (!LY.s) return; if (LY.s.layers.length && !confirm("Replace the current arrangement with this preset?")) return; applyPreset(LY.s, $("#lyPreset").value); LY.sel = LY.s.layers.length - 1; lyFill(); };
$("#lyList").addEventListener("click", (e) => {
  const row = e.target.closest(".lyr2"); if (!row) return; const i = +row.dataset.i, a = e.target.closest("button") && e.target.closest("button").dataset.a, ls = LY.s.layers;
  if (a === "eye") ls[i].show = !ls[i].show; else if (a === "up" && i < ls.length - 1) { [ls[i], ls[i + 1]] = [ls[i + 1], ls[i]]; LY.sel = i + 1; } else if (a === "down" && i > 0) { [ls[i], ls[i - 1]] = [ls[i - 1], ls[i]]; LY.sel = i - 1; }
  else if (a === "del") { ls.splice(i, 1); LY.sel = Math.min(LY.sel, ls.length - 1); } else LY.sel = i;
  lyFill();
});
// ----- mouse: move, resize and crop on the preview -----
const lyPos = (e) => { const r = lyCv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, px: r.width / 100 }; };
function lyHandleAt(L, p) { const tol = 9 / p.px; for (const [k, [fx, fy]] of Object.entries(LYH)) { if (Math.abs(p.x - (L.x + L.w * fx)) <= tol && Math.abs(p.y - (L.y + L.h * fy)) <= tol) return k; } return null; }
function lySnapV(v, axis, skip) { if (!LY.snap) return v; const T = 1.2, c = [0, 50, 100]; LY.s.layers.forEach((o, i) => { if (i === skip || !o.show) return; if (axis === "x") c.push(o.x, o.x + o.w); else c.push(o.y, o.y + o.h); }); let best = v, d = T; for (const x of c) if (Math.abs(x - v) < d) { d = Math.abs(x - v); best = x; } return best; }
lyCv.addEventListener("pointerdown", (e) => {
  if (!LY.s) return; const p = lyPos(e), ls = LY.s.layers; try { lyCv.setPointerCapture(e.pointerId); } catch (err) {} let hit = -1, handle = null;
  const sel = lyLayer(); if (sel) { handle = lyHandleAt(sel, p); if (handle) hit = LY.sel; }
  if (hit < 0) for (let i = ls.length - 1; i >= 0; i--) { const L = ls[i]; if (L.show && p.x >= L.x && p.x <= L.x + L.w && p.y >= L.y && p.y <= L.y + L.h) { hit = i; break; } }
  if (hit < 0) { LY.sel = -1; lyFill(); return; }
  LY.sel = hit; const L = ls[hit]; LY.drag = { mode: handle ? "h" : "move", handle, sx: p.x, sy: p.y, o: { ...L } }; lyFill();
});
lyCv.addEventListener("pointermove", (e) => {
  const p = lyPos(e), d = LY.drag, L = lyLayer();
  if (!d || !L) { const sel = lyLayer(), h = sel && lyHandleAt(sel, p); lyCv.style.cursor = h ? (h === "n" || h === "s" ? "ns-resize" : h === "e" || h === "w" ? "ew-resize" : h === "nw" || h === "se" ? "nwse-resize" : "nesw-resize") : "move"; return; }
  const dx = p.x - d.sx, dy = p.y - d.sy, o = d.o;
  if (d.mode === "move") {
    const nx = o.x + dx, ny = o.y + dy, sl = lySnapV(nx, "x", LY.sel), sr = lySnapV(nx + o.w, "x", LY.sel), st = lySnapV(ny, "y", LY.sel), sb = lySnapV(ny + o.h, "y", LY.sel);
    L.x = Math.abs(sl - nx) <= Math.abs(sr - (nx + o.w)) && sl !== nx ? sl : sr !== nx + o.w ? sr - o.w : nx;
    L.y = Math.abs(st - ny) <= Math.abs(sb - (ny + o.h)) && st !== ny ? st : sb !== ny + o.h ? sb - o.h : ny;
  }
  else {
    const hd = d.handle; let x = o.x, y = o.y, w = o.w, h = o.h, cl = o.cl, cr = o.cr, ct = o.ct, cb = o.cb; const vis = (a, b) => 100 - a - b;
    if (hd.includes("w")) { let nx = lySnapV(o.x + dx, "x", LY.sel); if (LY.crop) { const f = ((nx - o.x) / o.w) * vis(o.cl, o.cr); cl = clampN(o.cl + f, 0, 95 - o.cr); nx = o.x + ((cl - o.cl) / vis(o.cl, o.cr)) * o.w; } x = nx; w = o.w - (nx - o.x); }
    if (hd.includes("e")) { let ne = lySnapV(o.x + o.w + dx, "x", LY.sel); if (LY.crop) { const f = ((o.x + o.w - ne) / o.w) * vis(o.cl, o.cr); cr = clampN(o.cr + f, 0, 95 - o.cl); ne = o.x + o.w - ((cr - o.cr) / vis(o.cl, o.cr)) * o.w; } w = ne - o.x; }
    if (hd.includes("n")) { let ny = lySnapV(o.y + dy, "y", LY.sel); if (LY.crop) { const f = ((ny - o.y) / o.h) * vis(o.ct, o.cb); ct = clampN(o.ct + f, 0, 95 - o.cb); ny = o.y + ((ct - o.ct) / vis(o.ct, o.cb)) * o.h; } y = ny; h = o.h - (ny - o.y); }
    if (hd.includes("s")) { let ns = lySnapV(o.y + o.h + dy, "y", LY.sel); if (LY.crop) { const f = ((o.y + o.h - ns) / o.h) * vis(o.ct, o.cb); cb = clampN(o.cb + f, 0, 95 - o.ct); ns = o.y + o.h - ((cb - o.cb) / vis(o.ct, o.cb)) * o.h; } h = ns - o.y; }
    if (e.shiftKey && !LY.crop && o.w && o.h) { const ar = o.w / o.h; if (hd.length === 2 || hd === "e" || hd === "w") { h = w / ar; if (hd.includes("n")) y = o.y + o.h - h; } else w = h * ar; }
    if (w >= 2 && h >= 2) Object.assign(L, { x, y, w, h, cl, cr, ct, cb });
  }
  lyFillProps();
});
const lyUp = () => { LY.drag = null; }; lyCv.addEventListener("pointerup", lyUp); lyCv.addEventListener("pointercancel", lyUp);
$("#lyModal").addEventListener("keydown", (e) => {
  const L = lyLayer(); if (!L || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const st = e.shiftKey ? 5 : 0.5;
  if (e.key === "ArrowLeft") L.x -= st; else if (e.key === "ArrowRight") L.x += st; else if (e.key === "ArrowUp") L.y -= st; else if (e.key === "ArrowDown") L.y += st;
  else if (e.key === "Delete") { LY.s.layers.splice(LY.sel, 1); LY.sel = Math.min(LY.sel, LY.s.layers.length - 1); lyFill(); } else return; e.preventDefault(); lyFillProps();
});
$("#lyModal").setAttribute("tabindex", "0");
setInterval(() => { // the preview is the real picture, with the boxes drawn on top
  if (!LY.s || $("#lyModal").hidden) return; const W = lyCv.width, H = lyCv.height; drawLayout(lyCtx, LY.s, W, H);
  LY.s.layers.forEach((L, i) => { const sel = i === LY.sel, x = (W * L.x) / 100, y = (H * L.y) / 100, w = (W * L.w) / 100, h = (H * L.h) / 100; lyCtx.save(); lyCtx.lineWidth = sel ? 2 : 1; lyCtx.strokeStyle = sel ? "#ff9f1a" : "rgba(255,255,255,.55)"; lyCtx.setLineDash(sel ? [] : [5, 4]); lyCtx.strokeRect(x, y, w, h);
    if (sel) { lyCtx.fillStyle = LY.crop ? "#ff4d5a" : "#ff9f1a"; for (const [fx, fy] of Object.values(LYH)) lyCtx.fillRect(x + w * fx - 5, y + h * fy - 5, 10, 10); } lyCtx.restore(); lyCtx.fillStyle = "rgba(0,0,0,.6)"; lyCtx.fillRect(x + 4, y + 4, 22, 18); lyCtx.fillStyle = "#fff"; lyCtx.font = "13px sans-serif"; lyCtx.fillText(String(i + 1), x + 11, y + 18); });
}, 33);
$("#lyDone").onclick = () => { closeModals(); LY.s = null; renderSrc(); };
// ----- Add Input page and entry points -----
$("#lyCreate").onclick = () => { const s = makeLayout($("#lyNew").value.trim() || "Layout", $("#lyNewPreset").value); closeModals(); lyOpen(s); };
function layoutPane() { $("#lyNew").value = "Layout " + (M.src.filter((x) => x.kind === "layout").length + 1); $("#lyNewPreset").innerHTML = Object.entries(LY_PRESETS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join(""); $("#lyPreset").innerHTML = $("#lyNewPreset").innerHTML; }
layoutPane();
M.layout = { create: makeLayout, open: lyOpen, draw: drawLayout, newLayer, presets: LY_PRESETS, state: LY, apply: applyPreset };
