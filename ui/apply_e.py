import re
P="/home/claude/desktop/app/index.html"; s=open(P,encoding="utf-8").read(); fails=[]
def rep(a,b,cnt=1,label=""):
    global s
    if a not in s: fails.append(label or a[:60]); return
    s=s.replace(a,b,cnt)
rep('<button data-t="layout">▦ Layout (picture in picture)</button>','<button data-t="zoom">🎥 Zoom meeting</button><button data-t="layout">▦ Layout (picture in picture)</button>',1,"tab")
rep('      <div data-p="layout" hidden>','''      <div data-p="zoom" hidden><div id="zoomDesk"><p style="margin-top:0">Sign in to Zoom and join a meeting inside this software, then bring the meeting into the mixer as an input. You stay signed in next time.</p>
        <label class="fld">Meeting link or ID (optional)<input id="zoomLink" type="text" placeholder="https://zoom.us/j/123456789?pwd=…  or  123 456 7890"></label>
        <label class="fld">Passcode (only if the link does not include it)<input id="zoomPwd" type="text"></label>
        <div class="row"><button id="zoomOpen" class="primary">Open Zoom (sign in / join)</button><label>Window size <select id="zoomSz"><option value="1280x720">1280 × 720</option><option value="1920x1080">1920 × 1080</option></select></label><button id="zoomOff">Close Zoom</button></div>
        <label class="chk" style="margin-top:8px"><input type="checkbox" id="zoomAud" checked> Also bring the meeting's sound into the mixer (the computer's sound, Windows)</label>
        <p class="note">Keep the Zoom window open while you use it, and do not minimise it. The computer's sound includes everything you hear, so turn off “Monitor” in the audio mixer or use headphones to avoid an echo. Zoom's own toolbars show in the picture: crop them away in the input settings or in a layout.</p>
        <div class="row"><span class="flex"></span><button id="zoomAdd" class="primary">Use the Zoom window as an input</button></div></div>
        <p id="zoomWeb" hidden>Zoom needs the desktop app.</p></div>
      <div data-p="layout" hidden>''',1,"pane")
rep('phone: "PHONE", ndi: "NDI", mic: "MICROPHONE",','phone: "PHONE", ndi: "NDI", mic: "MICROPHONE", zoom: "ZOOM", layout: "LAYOUT",',1,"KIND")
rep('    else if (s.kind === "layout") Object.assign(o, {','    else if (s.kind === "zoom") Object.assign(o, { aud: !!s.zoomAud });\n    else if (s.kind === "layout") Object.assign(o, {',1,"capture")
rep('  if (o.kind === "layout") {','  if (o.kind === "zoom") { if (!DESK) throw new Error("Zoom needs the desktop app"); const r = await window.sai.zoomOpen({ show: false }); await sleepMs(700); return addZoom(r.id, o.aud, o.name); }\n  if (o.kind === "layout") {',1,"restore")
MARK="/* ---------- online / offline indicator ---------- */"
if s.count(MARK)!=1: fails.append("marker")
else: s=s.replace(MARK,open("/home/claude/desktop/ui/m16.js",encoding="utf-8").read()+"\n"+MARK,1)
open(P,"w",encoding="utf-8").write(s); print("FAILED ANCHORS:",fails or "none")
js=re.findall(r'<script>(.*?)</script>',s,re.S)[-1]; open("/tmp/app_new.js","w").write(js)
ids=set(re.findall(r'id="([^"]+)"',s)); print("ids missing:",sorted(set(re.findall(r'\$\("#([A-Za-z0-9_-]+)"\)',js))-ids))
