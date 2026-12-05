import re
P="/home/claude/desktop/app/index.html"; s=open(P,encoding="utf-8").read(); fails=[]
def rep(a,b,cnt=1,label=""):
    global s
    if a not in s: fails.append(label or a[:60]); return
    s=s.replace(a,b,cnt)
rep('<button data-st="look">Appearance</button>','<button data-st="out">Output screens</button><button data-st="look">Appearance</button>',1,"tab")
def card(kind,title,note):
    i={"presentation":"outP","program":"outG"}[kind]
    return f'''      <div class="fxsec"><h3>{title}</h3>
        <div class="row" style="margin-top:4px"><label>Show on <select id="{i}T"></select></label><span id="{i}C" class="row" hidden style="margin:0"><label>X <input type="number" data-f="x" style="width:70px"></label><label>Y <input type="number" data-f="y" style="width:70px"></label><label>Width <input type="number" data-f="w" style="width:80px"></label><label>Height <input type="number" data-f="h" style="width:80px"></label></span></div>
        <div class="row"><button id="{i}Go" class="primary">Show on this screen</button><span id="{i}S" class="note">Not showing</span></div><p class="note" style="margin:6px 0 0">{note}</p></div>
'''
rep('    <div data-sp="look" hidden>','''    <div data-sp="out" hidden>
      <h3 style="margin:0 0 6px">Screens and projectors</h3>
      <p id="outNote" class="note" hidden>Choosing a display works in the desktop app. Here the outputs open as normal windows.</p>
      <div class="row" style="margin-top:0"><b id="dispCount"></b><button id="dispRefresh">↻ Refresh</button><span class="note">Screens you plug in or unplug are noticed automatically.</span></div>
      <div id="dispList" class="dlist"></div>
'''+card("presentation","Projector: verses, lyrics and slides","Fills the whole screen with sharp text at the screen's own resolution. Press Esc on that screen, or use the button, to close it.")+card("program","Program: the mixed video","Shows the live mix full screen. Its sharpness follows the Output resolution (Settings › Video): choose 1080p or higher for a large projector.")+'''    </div>
    <div data-sp="look" hidden>''',1,"pane")
rep('if (t === "look") fillAppearance();','if (t === "look") fillAppearance(); if (t === "out") fillOut();',1,"hook")
rep('<option value="1920x1080">1920 × 1080 (1080p)</option></select></label><p class="note" style="margin-top:10px">720p is recommended for most computers and internet connections.</p>','<option value="1920x1080">1920 × 1080 (1080p)</option><option value="2560x1440">2560 × 1440 (1440p, powerful computers)</option><option value="3840x2160">3840 × 2160 (4K, very powerful computers, for a screen or projector only)</option></select></label><p class="note" style="margin-top:10px">720p is recommended for most computers and internet connections. Streaming and recording at 1440p or 4K needs a very powerful computer.</p>',1,"res")
rep('<button id="openOut" title="Verse and lyrics screen for the projector (no video)">Projector</button><button id="mWin" title="Mixed program in its own window">Output window</button>','<button id="openOut" title="Verse and lyrics on the screen you chose in Settings › Output screens">Projector</button><button id="mWin" title="The mixed program on the screen you chose in Settings › Output screens">Program screen</button>',1,"buttons")
# Esc closes an output; no mouse pointer on a full screen output
rep('if (location.hash === "#program") {\n  document.body.classList.add("output");','if (location.hash === "#program") {\n  document.body.classList.add("output"); addEventListener("keydown", (e) => { if (e.key === "Escape") window.close(); });',1,"esc program")
rep('if (isOutput) {\n  document.body.classList.add("output");','if (isOutput) {\n  document.body.classList.add("output"); addEventListener("keydown", (e) => { if (e.key === "Escape") window.close(); });',1,"esc output")
CSS='''.dlist{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}.disp{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:6px;padding:8px 10px;background:var(--p1)}.disp.main{border-color:var(--blue)}.dmon{width:64px;max-height:44px;border:2px solid var(--mute);border-radius:3px;display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--mute)}
body.output{cursor:none}
</style>'''
assert s.count("</style>")==1; s=s.replace("</style>",CSS,1)
MARK="/* ---------- online / offline indicator ---------- */"
if s.count(MARK)!=1: fails.append("marker")
else: s=s.replace(MARK,open("/home/claude/desktop/ui/m14.js",encoding="utf-8").read()+"\n"+MARK,1)
open(P,"w",encoding="utf-8").write(s); print("FAILED ANCHORS:",fails or "none")
open("/tmp/app_new.js","w").write(re.findall(r'<script>(.*?)</script>',s,re.S)[-1])
h=s; ids=set(re.findall(r'id="([^"]+)"',h)); js=open("/tmp/app_new.js").read(); print("ids missing:",sorted(set(re.findall(r'\$\("#([A-Za-z0-9_-]+)"\)',js))-ids))
