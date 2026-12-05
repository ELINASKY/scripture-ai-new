
/* ---------- Zoom: sign in and join inside the software, and use the meeting as an input ---------- */
function zoomUrl(link, pwd) {
  const t = (link || "").trim(); if (!t) return "https://zoom.us/signin";
  const m = t.match(/zoom(?:gov)?\.(?:us|com)\/(?:j|wc\/join|wc|s)\/(\d{9,11})/i) || t.replace(/[\s-]/g, "").match(/^(\d{9,11})$/);
  if (!m) return /^https:\/\/([\w-]+\.)*(zoom\.us|zoom\.com|zoomgov\.com)\//i.test(t) ? t : "https://zoom.us/signin";
  const pw = (t.match(/[?&]pwd=([^&\s#]+)/) || [])[1] || (pwd || "").trim(); return `https://app.zoom.us/wc/${m[1]}/join${pw ? "?pwd=" + encodeURIComponent(pw) : ""}`;
}
async function addZoom(id, audio, name) {
  const vstream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: id, maxWidth: 1920, maxHeight: 1080, maxFrameRate: 30 } } });
  const tracks = [...vstream.getVideoTracks()]; let sound = false;
  if (audio) { // the computer's sound is captured through a screen source, then its picture is dropped
    try { const scr = (await window.sai.sources()).find((x) => x.id.startsWith("screen")); const a = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: "desktop" } }, video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: scr.id, maxWidth: 160, maxHeight: 90, maxFrameRate: 1 } } }); a.getVideoTracks().forEach((t) => t.stop()); tracks.push(...a.getAudioTracks()); sound = a.getAudioTracks().length > 0; }
    catch (e) { toast("The meeting's sound could not be captured. Computer sound capture works on Windows.", 8000); }
  }
  const el = document.createElement("video"); el.srcObject = vstream; el.muted = true; el.playsInline = true; await el.play();
  const s = addSource(name || "Zoom", el, new MediaStream(tracks), "zoom"); s.zoomAud = !!audio; vstream.getVideoTracks()[0].onended = () => toast("The Zoom window was closed. Open Zoom again and add it as a new input.", 8000); return s;
}
M.addZoom = addZoom; M.zoomUrl = zoomUrl;
if (!DESK) { $("#zoomDesk").hidden = true; $("#zoomWeb").hidden = false; }
$("#zoomOpen").onclick = async () => { try { await window.sai.zoomOpen({ url: zoomUrl($("#zoomLink").value, $("#zoomPwd").value) }); toast("Zoom is open in its own window. Sign in or join there, then press “Use the Zoom window as an input”.", 8000); } catch (e) { toast("Zoom could not be opened: " + (e.message || e), 6000); } };
$("#zoomSz").onchange = async (e) => { const [w, h] = e.target.value.split("x").map(Number); await window.sai.zoomSize(w, h); };
$("#zoomAdd").onclick = async () => { try { const r = await window.sai.zoomOpen({ show: false }); await sleepMs(600); const [w, h] = $("#zoomSz").value.split("x").map(Number); await window.sai.zoomSize(w, h); await addZoom(r.id, $("#zoomAud").checked); closeModals(); } catch (e) { toast("Could not capture the Zoom window: " + (e.message || e), 7000); } };
$("#zoomOff").onclick = async () => { await window.sai.zoomClose(); toast("The Zoom window was closed."); };
if (window.sai && window.sai.onZoomClosed) window.sai.onZoomClosed(() => { if (M.src.some((s) => s.kind === "zoom")) toast("The Zoom window was closed. The Zoom input has stopped.", 7000); });
