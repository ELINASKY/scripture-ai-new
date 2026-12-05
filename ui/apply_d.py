import re
P="/home/claude/desktop/app/index.html"; s=open(P,encoding="utf-8").read(); fails=[]
def rep(a,b,cnt=1,label=""):
    global s
    if a not in s: fails.append(label or a[:60]); return
    s=s.replace(a,b,cnt)
# --- Add Input: Layout page
rep('<button data-t="mic">🎤 Microphone / audio input</button>','<button data-t="layout">▦ Layout (picture in picture)</button><button data-t="mic">🎤 Microphone / audio input</button>',1,"tab")
rep('      <div data-p="mic" hidden>','''      <div data-p="layout" hidden><p style="margin-top:0">A layout puts several inputs on one screen, for example a speaker with the slides beside them. Arrange them with the mouse, crop them, and put the layout on air like any other input.</p>
        <label class="fld">Name<input id="lyNew" type="text"></label><label class="fld">Start from<select id="lyNewPreset"></select></label>
        <div class="row"><span class="flex"></span><button id="lyCreate" class="primary">Create and arrange</button></div></div>
      <div data-p="mic" hidden>''',1,"pane")
# --- the layout editor window
rep('<div class="modal" id="inModal" hidden>','''<div class="modal" id="lyModal" hidden><div class="dlg" style="width:min(1240px,98vw)"><div class="dh"><span>Layout: arrange the inputs</span><button data-close id="lyX">✕</button></div>
  <div class="lybody">
    <div class="lyleft"><canvas id="lyCanvas" width="960" height="540"></canvas>
      <div class="row" style="margin:8px 0 0"><label class="chk"><input type="checkbox" id="lySnap" checked> Snap to edges</label><button id="lyCropMode" title="When on, dragging an edge crops the picture instead of resizing it">✂ Crop mode</button><span class="note">Drag a box to move it. Drag its orange squares to resize (Shift keeps the shape). Arrow keys nudge.</span></div>
      <div class="row"><label>Name <input id="lyName" type="text" style="width:160px"></label><label>Background <input id="lyBg" type="color" value="#000000"></label><label>Preset <select id="lyPreset"></select></label><button id="lyPresetGo">Apply preset</button></div></div>
    <div class="lyright">
      <h3 style="margin:0 0 6px">Inputs in this layout</h3><div id="lyList"></div>
      <div class="row"><select id="lyAddSel" style="flex:1"></select><button id="lyAdd">＋ Add</button></div>
      <div id="lyProps" class="off"><h3 style="margin:12px 0 6px">Selected input</h3>
        <label class="fld">Input<select id="lySrc"></select></label>
        <div class="grid4"><label>X %<input type="number" id="ly_x" step="0.5"></label><label>Y %<input type="number" id="ly_y" step="0.5"></label><label>Width %<input type="number" id="ly_w" step="0.5"></label><label>Height %<input type="number" id="ly_h" step="0.5"></label></div>
        <label class="fld">Picture<select id="lyFit"><option value="fill">Fill the box (crops the edges)</option><option value="fit">Fit (show everything)</option><option value="stretch">Stretch</option></select></label>
        <div class="grid4"><label>Crop left %<input type="number" id="ly_cl" min="0" max="95" step="0.5"></label><label>Crop top %<input type="number" id="ly_ct" min="0" max="95" step="0.5"></label><label>Crop right %<input type="number" id="ly_cr" min="0" max="95" step="0.5"></label><label>Crop bottom %<input type="number" id="ly_cb" min="0" max="95" step="0.5"></label></div>
        <div class="grid4"><label>Zoom %<input type="number" id="ly_zoom" min="100" max="500" step="5"></label><label>Move left/right<input type="number" id="ly_px" step="1"></label><label>Move up/down<input type="number" id="ly_py" step="1"></label><label>Opacity %<input type="number" id="ly_op" min="0" max="100"></label></div>
        <div class="grid4"><label>Border<input type="number" id="ly_bw" min="0" max="40"></label><label>Border colour<input type="color" id="lyBc" value="#ffffff"></label><label>Round corners %<input type="number" id="ly_round" min="0" max="50"></label></div>
      </div></div></div>
  <div class="df"><span class="note" style="margin-right:auto">The preview is the real picture. If this layout is on air, you see your changes live.</span><button id="lyDone" class="primary">Done</button></div></div></div>
<div class="modal" id="inModal" hidden>''',1,"modal")
rep('if (t === "cam") loadDevices();','if (t === "layout") layoutPane(); if (t === "cam") loadDevices();',1,"selectAddTab")
rep("function openEditor(s) {","function openEditor(s) {\n  if (s && s.kind === \"layout\") return lyOpen(s);",1,"openEditor")
rep('    else if (s.kind === "deck") Object.assign(o, {','    else if (s.kind === "layout") Object.assign(o, { bgc: s.bgc, layers: s.layers.map((l) => ({ ...l, src: 0, srcIdx: idx(M.src.find((x) => x.id === l.src)) })) });\n    else if (s.kind === "deck") Object.assign(o, {',1,"capture")
rep('  if (o.kind === "deck") {','  if (o.kind === "layout") { const s = makeLayout(o.name); s.bgc = o.bgc || "#000000"; s._pending = (o.layers || []).map((l) => ({ ...l })); return s; }\n  if (o.kind === "deck") {',1,"restore")
rep('  M.pgm = made[p.pgm] || M.src[0] || null;','  for (const s of M.src) if (s._pending) { s.layers = s._pending.map((l) => ({ ...l, src: l.srcIdx >= 0 && made[l.srcIdx] ? made[l.srcIdx].id : 0 })); delete s._pending; } // layouts point at inputs by position; now they all exist\n  M.pgm = made[p.pgm] || M.src[0] || null;',1,"resolve")
CSS='''.lybody{display:flex;gap:14px;padding:12px 14px;max-height:78vh;overflow:auto}.lyleft{flex:1 1 640px;min-width:0}#lyCanvas{width:100%;aspect-ratio:16/9;background:#000;border:1px solid var(--line);display:block;touch-action:none;cursor:move}.lyright{width:340px;flex:none}#lyList{max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:6px;margin-bottom:6px}.lyr2{display:flex;align-items:center;gap:4px;padding:3px 6px;border-bottom:1px solid var(--line);cursor:pointer}.lyr2.on{background:#1f4a8a;color:#fff}.lyr2 .nm{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.lyr2 button{padding:1px 6px;min-width:0}#lyProps.off{opacity:.45;pointer-events:none}.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0}.grid4 label{display:flex;flex-direction:column;font-size:11px;color:var(--mute)}.grid4 input{width:100%;min-width:0}#lyCropMode.on{background:#d02a38;border-color:#ff5d69;color:#fff}
</style>'''
assert s.count("</style>")==1; s=s.replace("</style>",CSS,1)
MARK="/* ---------- online / offline indicator ---------- */"
if s.count(MARK)!=1: fails.append("marker")
else: s=s.replace(MARK,open("/home/claude/desktop/ui/m15.js",encoding="utf-8").read()+"\n"+MARK,1)
open(P,"w",encoding="utf-8").write(s); print("FAILED ANCHORS:",fails or "none")
js=re.findall(r'<script>(.*?)</script>',s,re.S)[-1]; open("/tmp/app_new.js","w").write(js)
ids=set(re.findall(r'id="([^"]+)"',s)); print("ids missing:",sorted(set(re.findall(r'\$\("#([A-Za-z0-9_-]+)"\)',js))-ids))
