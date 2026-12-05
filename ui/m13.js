
/* ---------- lyrics of the song on screen: click a verse or chorus to change what is live ---------- */
let lyrKey = "";
function renderLyrics() {
  const box = $("#lyrics"), d = S.deck; if (!d || !d.slides) { box.hidden = true; lyrKey = ""; return; }
  box.hidden = false; const key = d.id + "|" + d.slides.length;
  if (key !== lyrKey) { lyrKey = key; $("#lyrTitle").textContent = d.title; $("#lyrList").innerHTML = d.slides.map((t, i) => `<div class="lyr" data-i="${i}"><span class="n">${i + 1}</span><span class="t">${esc(t)}</span></div>`).join(""); }
  $("#lyrList").querySelectorAll(".lyr").forEach((el) => el.classList.toggle("on", +el.dataset.i === d.i && !S.blank));
  const on = $("#lyrList .lyr.on"); if (on) on.scrollIntoView({ block: "nearest" });
}
$("#lyrList").addEventListener("click", (e) => { const el = e.target.closest(".lyr"); if (!el || !S.deck) return; S.deck.i = +el.dataset.i; S.blank = false; publish(); renderLib(); });
$("#lyrList").addEventListener("keydown", (e) => { if (!S.deck) return; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const i = Math.max(0, Math.min(S.deck.slides.length - 1, S.deck.i + (e.key === "ArrowDown" ? 1 : -1))); S.deck.i = i; S.blank = false; publish(); renderLib(); } });
{ const _send = send; send = function (st) { const r = _send(st); try { renderLyrics(); } catch (e) {} return r; }; }
renderLyrics();

/* ---------- window behaviour: keep on top, keep running smoothly in the background ---------- */
let WIN = { top: false }; try { WIN = Object.assign(WIN, JSON.parse(localStorage.getItem("sai-win"))); } catch (e) {}
async function applyOnTop(on, quiet) { WIN.top = !!on; try { localStorage.setItem("sai-win", JSON.stringify(WIN)); } catch (e) {} if (window.sai && window.sai.alwaysOnTop) { const r = await window.sai.alwaysOnTop(!!on); if (!quiet) toast(r ? "This window now stays on top of other programs." : "This window no longer stays on top."); } }
$("#winTop").onchange = (e) => applyOnTop(e.target.checked);
function fillAppearance() { $("#winTop").checked = !!WIN.top; $("#winTop").disabled = !(window.sai && window.sai.alwaysOnTop); $("#winNote").hidden = !!(window.sai && window.sai.alwaysOnTop); }
if (WIN.top && window.sai && window.sai.alwaysOnTop) applyOnTop(true, true);
M.win = { apply: applyOnTop, get: () => WIN };

/* ---------- themes: dark, classic, bright, system ---------- */
let THEME = "dark"; try { THEME = localStorage.getItem("sai-theme") || "dark"; } catch (e) {}
const themeMq = window.matchMedia("(prefers-color-scheme: light)");
function applyTheme(t) {
  THEME = t; try { localStorage.setItem("sai-theme", t); } catch (e) {}
  document.documentElement.dataset.theme = t === "system" ? (themeMq.matches ? "light" : "dark") : t; document.documentElement.dataset.themePref = t;
  document.querySelectorAll("#themeBox [data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
}
themeMq.addEventListener("change", () => { if (THEME === "system") applyTheme("system"); });
$("#themeBox").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) applyTheme(b.dataset.t); });
applyTheme(THEME); M.theme = { apply: applyTheme, get: () => THEME };
