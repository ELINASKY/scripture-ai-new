import re, colorsys, shutil
P="/home/claude/desktop/app/index.html"; s=open(P,encoding="utf-8").read(); fails=[]
def rep(a,b,cnt=1,label=""):
    global s
    if a not in s: fails.append(label or a[:60]); return
    s=s.replace(a,b,cnt)
# ---- lyrics panel in the Live tab
rep('''<label><input id="auto" type="checkbox" checked> Auto-display confident matches</label>
      </div>''','''<label><input id="auto" type="checkbox" checked> Auto-display confident matches</label>
      </div>
      <div id="lyrics" class="lyrics" hidden><div class="lyrh"><b id="lyrTitle"></b><span class="note">Click a verse or chorus to put it live. Up and down arrows also work here.</span></div><div id="lyrList" tabindex="0"></div></div>''',1,"lyrics html")
# ---- Appearance tab
rep('<button data-st="lang">Languages</button>','<button data-st="look">Appearance</button><button data-st="lang">Languages</button>',1,"settings tab")
rep('    <div data-sp="lang" hidden>','''    <div data-sp="look" hidden>
      <h3 style="margin:0 0 8px">Appearance</h3>
      <div id="themeBox" class="themes">
        <button data-t="dark"><span class="sw sw-dark"></span>Dark</button><button data-t="classic"><span class="sw sw-classic"></span>Classic</button><button data-t="light"><span class="sw sw-light"></span>Bright</button><button data-t="system"><span class="sw sw-system"></span>System</button>
      </div>
      <p class="note">System follows the light or dark setting of Windows.</p>
      <h3 style="margin:16px 0 6px">Window</h3>
      <label class="chk"><input type="checkbox" id="winTop"> Keep this window on top of other programs</label>
      <p id="winNote" class="note" hidden>This switch works in the desktop app.</p>
      <p class="note">Streaming, recording and the mixer keep running at full speed even when another program is in front or this window is covered, so you can work in other programs during a live event. “Keep on top” is only for when you want to see this window above everything else.</p>
    </div>
    <div data-sp="lang" hidden>''',1,"look pane")
rep('if (t === "ndi") fillNdi();','if (t === "look") fillAppearance(); if (t === "ndi") fillNdi();',1,"settings hook")
# ---- early theme, no flash
rep("<style>",'<script>try{var _t=localStorage.getItem("sai-theme")||"dark";if(_t==="system")_t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=_t}catch(e){}</script>\n<style>',1,"early theme")
# ---- theme CSS: neutral colours become variables that each theme can override
css0=s.index("<style>")+7; css1=s.index("</style>"); css=s[css0:css1]
rootm=re.search(r":root\{[^}]*\}",css); root=rootm.group(0)
def hsl(h):
    h=h.lstrip("#"); h=h*2 if len(h)==3 and False else h
    if len(h)==3: h="".join(c*2 for c in h)
    r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]; hh,l,sv=colorsys.rgb_to_hls(r,g,b); return hh,l,sv
def tohex(hh,l,sv):
    r,g,b=colorsys.hls_to_rgb(hh,max(0,min(1,l)),max(0,min(1,sv))); return "#%02x%02x%02x"%(round(r*255),round(g*255),round(b*255))
def neutral(h):
    if h.lower() in ("#000","#000000","#fff","#ffffff"): return False
    hh,l,sv=hsl(h); return sv<0.5 and not (0.35<l<0.65 and sv>0.3)
def light(h):
    hh,l,sv=hsl(h); return tohex(hh,1-l,sv*0.85)
def classic(h):
    hh,l,sv=hsl(h)
    if l<0.55: return tohex(hh,0.17+l*0.75,sv*0.22)
    return tohex(hh,0.84+0.1*(l-0.55),sv*0.5)
vars_={}
def sub(m):
    h=m.group(0); 
    if not neutral(h): return h
    k=h.lower().lstrip("#"); k=k if len(k)==6 else "".join(c*2 for c in k); vars_[k]="#"+k; return f"var(--x{k})"
rest=css.replace(root,"@@ROOT@@")
rest=re.sub(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b",sub,rest)
# the base variables of the root are themed too
for nm in re.findall(r"--(?:bg|p1|p2|p3|line|txt|mute):(#[0-9a-fA-F]{6})",root): vars_.setdefault(nm.lstrip("#").lower(),nm.lower())
dark_defs="".join(f"--x{k}:{v};" for k,v in vars_.items())
root2=root[:-1]+dark_defs+"}"
def block(name,fn,extra):
    defs="".join(f"--x{k}:{fn(v)};" for k,v in vars_.items()); return f'html[data-theme="{name}"]{{{defs}{extra}}}'
def basemap(fn):
    out=""
    for nm in ("bg","p1","p2","p3","line","txt","mute"):
        v=re.search(rf"--{nm}:(#[0-9a-fA-F]{{6}})",root).group(1); out+=f"--{nm}:{fn(v)};"
    return out
themes=block("light",light,basemap(light)+"color-scheme:light;--blue:#1f6fe0;--mute:#566274;")+"\n"+block("classic",classic,basemap(classic)+"color-scheme:dark;")+"\n"+'html[data-theme="dark"]{color-scheme:dark}\n'
themes+='''.themes{display:flex;gap:10px;flex-wrap:wrap}.themes button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 10px;min-width:92px}.themes button.on{border-color:var(--blue);box-shadow:0 0 0 2px var(--blue)}.sw{display:block;width:72px;height:42px;border-radius:5px;border:1px solid #888}.sw-dark{background:linear-gradient(90deg,#101319 0 35%,#1e232d 35% 100%)}.sw-classic{background:linear-gradient(90deg,#3a3d42 0 35%,#4f5359 35% 100%)}.sw-light{background:linear-gradient(90deg,#e9edf3 0 35%,#ffffff 35% 100%)}.sw-system{background:linear-gradient(90deg,#101319 0 50%,#f4f6fa 50% 100%)}.chk{display:flex;gap:8px;align-items:center}
.lyrics{margin-top:10px;border:1px solid var(--line);border-radius:6px;background:var(--p1)}.lyrh{display:flex;gap:10px;align-items:baseline;justify-content:space-between;padding:6px 10px;border-bottom:1px solid var(--line)}#lyrList{max-height:320px;overflow:auto;outline:none}.lyr{display:flex;gap:10px;padding:8px 10px;border-bottom:1px solid var(--line);cursor:pointer;white-space:pre-wrap;line-height:1.35}.lyr:hover{background:var(--p3)}.lyr.on{background:#1f4a8a;color:#fff}.lyr .n{color:var(--mute);min-width:22px;font-weight:600}.lyr.on .n{color:#cfe1ff}
'''
css2=rest.replace("@@ROOT@@",root2)+"\n"+themes
s=s[:css0]+css2+s[css1:]
# ---- module
MARK="/* ---------- online / offline indicator ---------- */"
if s.count(MARK)!=1: fails.append("marker")
else: s=s.replace(MARK,open("/home/claude/desktop/ui/m13.js",encoding="utf-8").read()+"\n"+MARK,1)
open(P,"w",encoding="utf-8").write(s); print("neutral colours themed:",len(vars_),"| FAILED ANCHORS:",fails or "none")
js=re.findall(r'<script>(.*?)</script>',s,re.S)[-1]; open("/tmp/app_new.js","w").write(js)
