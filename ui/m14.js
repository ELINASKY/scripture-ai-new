
/* ---------- output screens: choose which display the projector and program outputs use ---------- */
let OUT = { presentation: { target: "secondary", custom: { x: 0, y: 0, w: 1920, h: 1080 }, on: false }, program: { target: "window", custom: { x: 0, y: 0, w: 1920, h: 1080 }, on: false } };
try { const o = JSON.parse(localStorage.getItem("sai-out")); if (o) for (const k of ["presentation", "program"]) if (o[k]) OUT[k] = Object.assign(OUT[k], o[k], { on: false }); } catch (e) {}
const saveOut = () => { try { localStorage.setItem("sai-out", JSON.stringify(OUT)); } catch (e) {} };
let DISPS = [];
const OUT_NAME = { presentation: "Projector (verses, lyrics and slides)", program: "Program (the mixed video)" };
const OUT_ID = { presentation: "outP", program: "outG" };
function targetOptions(sel) {
  return `<option value="primary">Main display</option><option value="secondary">Second display (if connected)</option>${DISPS.map((d) => `<option value="d:${d.id}">${esc(d.name)} · ${d.width}×${d.height}</option>`).join("")}<option value="custom">Custom area…</option><option value="window">Normal window</option>`;
}
function renderDisplays() {
  $("#dispCount").textContent = DESK && window.sai && window.sai.displays ? `${DISPS.length} display${DISPS.length === 1 ? "" : "s"} detected` : "Display choice needs the desktop app";
  $("#dispList").innerHTML = DISPS.map((d) => `<div class="disp${d.primary ? " main" : ""}"><div class="dmon" style="aspect-ratio:${d.bounds.width}/${d.bounds.height}">${esc(d.name.replace(/\D+/g, "") || "1")}</div><div><b>${esc(d.name)}</b><div class="note">${d.width} × ${d.height} pixels${d.scale !== 1 ? ` · scaled ${Math.round(d.scale * 100)}%` : ""}${d.hz ? ` · ${d.hz} Hz` : ""}</div></div></div>`).join("");
  for (const k of ["presentation", "program"]) { const sel = $("#" + OUT_ID[k] + "T"), cur = OUT[k].target; sel.innerHTML = targetOptions(); sel.value = [...sel.options].some((o) => o.value === cur) ? cur : "primary"; OUT[k].target = sel.value; $("#" + OUT_ID[k] + "C").hidden = sel.value !== "custom"; }
  outStatus();
}
function outStatus() {
  for (const k of ["presentation", "program"]) { const id = OUT_ID[k]; $("#" + id + "S").textContent = OUT[k].on ? "● Showing now" : "Not showing"; $("#" + id + "S").className = OUT[k].on ? "live" : "note"; $("#" + id + "Go").textContent = OUT[k].on ? "Close this output" : "Show on this screen"; }
}
async function refreshDisplays() { if (window.sai && window.sai.displays) { try { DISPS = await window.sai.displays(); } catch (e) {} } renderDisplays(); }
async function openOut(kind) {
  const url = location.href.split("#")[0] + (kind === "program" ? "#program" : "#output"), name = kind === "program" ? "sai-program" : "sai-out";
  if (window.sai && window.sai.placeOutput) { await window.sai.closeOutput(kind); await window.sai.placeOutput({ kind, target: OUT[kind].target, custom: OUT[kind].custom }); }
  const w = window.open(url, name, "popup,width=1280,height=720"); if (!w) return toast("The output window could not be opened.", 6000);
  OUT[kind].on = true; saveOut(); outStatus();
}
async function closeOut(kind) { if (window.sai && window.sai.closeOutput) await window.sai.closeOutput(kind); else { try { window.open("", kind === "program" ? "sai-program" : "sai-out").close(); } catch (e) {} } OUT[kind].on = false; outStatus(); }
const toggleOut = (kind) => (OUT[kind].on ? closeOut(kind) : openOut(kind));
for (const k of ["presentation", "program"]) {
  const id = OUT_ID[k];
  $("#" + id + "T").onchange = (e) => { OUT[k].target = e.target.value; $("#" + id + "C").hidden = e.target.value !== "custom"; saveOut(); if (OUT[k].on) openOut(k); };
  for (const f of ["x", "y", "w", "h"]) $("#" + id + "C [data-f=" + f + "]").onchange = (e) => { OUT[k].custom[f] = +e.target.value || 0; saveOut(); if (OUT[k].on && OUT[k].target === "custom") openOut(k); };
  $("#" + id + "Go").onclick = () => toggleOut(k);
}
$("#dispRefresh").onclick = refreshDisplays;
if (window.sai && window.sai.onDisplays) { window.sai.onDisplays((d) => { DISPS = d; renderDisplays(); toast("A change in the connected screens was detected.", 4000); }); window.sai.onOutputClosed((k) => { OUT[k].on = false; outStatus(); }); }
function fillOut() { $("#outNote").hidden = !!(window.sai && window.sai.displays); for (const k of ["presentation", "program"]) for (const f of ["x", "y", "w", "h"]) $("#" + OUT_ID[k] + "C [data-f=" + f + "]").value = OUT[k].custom[f]; refreshDisplays(); }
$("#openOut").onclick = () => toggleOut("presentation"); $("#mWin").onclick = () => toggleOut("program");
M.out = { OUT, open: openOut, close: closeOut, refresh: refreshDisplays, displays: () => DISPS };
refreshDisplays();
