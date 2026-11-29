// Stability measurement: stream the app to a local RTMP server, read it back like a viewer, and report any stalls second by second.
const boot = require("./e2e-lib"); const { spawn } = require("child_process"); const FF = require("ffmpeg-static");
const SECS = +process.env.SECS || 60, LOAD = process.env.LOAD === "1", DISRUPT = process.env.DISRUPT === "1";
boot(async ({ run, click, sleep, check, fs }) => {
  const startMtx = () => spawn("/tmp/mtx/mediamtx", ["/tmp/mtx/mediamtx.yml"], { cwd: "/tmp/mtx", stdio: "ignore" }); let mtx = startMtx(); await sleep(1500);
  await click("#addInput"); await sleep(1200); await run(`(()=>{document.querySelector('#audSel').selectedIndex=1;return 0})()`); await click("#camAdd"); await sleep(2500);
  if (LOAD) await run(`(()=>{window.__burn=setInterval(()=>{const t=performance.now();while(performance.now()-t<12){Math.sqrt(Math.random())}},33);return 0})()`);
  await click("#mStreamCfg");
  await run(`(()=>{const q=(f)=>document.querySelector('#dests [data-i="0"][data-f="'+f+'"]');const pl=q('plat');pl.value='Custom RTMP';pl.dispatchEvent(new Event('change',{bubbles:true}));const u=q('url');u.value='rtmp://127.0.0.1:1935/live';u.dispatchEvent(new Event('change',{bubbles:true}));const k=q('key');k.value='test';k.dispatchEvent(new Event('change',{bubbles:true}));const o=q('on');o.checked=true;o.dispatchEvent(new Event('change',{bubbles:true}));return 0})()`);
  await click("#strGo"); await sleep(9000);
  const samples = []; let buf = ""; let rx = null;
  const startRx = () => { rx = spawn(FF, ["-hide_banner", "-loglevel", "error", "-rtsp_transport", "tcp", "-i", "rtsp://127.0.0.1:8554/live/test", "-c", "copy", "-f", "null", "-", "-progress", "pipe:1", "-stats_period", "1"]); buf = ""; rx.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("progress=")) >= 0) { const e = buf.indexOf("\n", i); if (e < 0) break; const blk = buf.slice(0, e); buf = buf.slice(e + 1); const m = /out_time_us=(-?\d+)/.exec(blk); if (m) samples.push({ t: Date.now(), media: +m[1] / 1e6 }); } }); };
  startRx(); const states = [];
  for (let i = 0; i < SECS; i++) {
    await sleep(1000); const j = await run(`fetch('/stream/status').then(r=>r.json())`); states.push((j.dests && j.dests[0] ? j.dests[0].state : "none") + (j.dests && j.dests[0] && j.dests[0].reconnects ? "#" + j.dests[0].reconnects : ""));
    if (DISRUPT && i === 15) { mtx.kill(); rx && rx.kill(); } if (DISRUPT && i === 22) { mtx = startMtx(); } if (DISRUPT && i === 30) { await sleep(500); startRx(); }
  }
  const fin = await run(`fetch('/stream/status').then(r=>r.json())`); rx && rx.kill(); await click("#mStream"); await sleep(800); mtx.kill();
  const rows = []; for (let i = 1; i < samples.length; i++) { const dt = (samples[i].t - samples[i - 1].t) / 1000; if (dt > 0.3) rows.push((samples[i].media - samples[i - 1].media) / dt); }
  const stalls = rows.filter((r) => r < 0.5).length, bursts = rows.filter((r) => r > 1.6).length;
  console.log(`MEASURE viewer-seconds=${rows.length} stalled=${stalls} bursts=${bursts} dest-states: ${[...new Set(states)].join(" > ")}`);
  console.log("STATUS", JSON.stringify({ running: fin.running, error: fin.error, dests: fin.dests, last: (fin.last || "").slice(0, 130) })); console.log("per-second advance:", rows.map((r) => r.toFixed(1)).join(" "));
  if (DISRUPT) { check("the sender reconnected by itself after the destination came back", fin.running && fin.dests[0].reconnects >= 1 && fin.dests[0].state === "live", JSON.stringify(fin.dests)); }
  else check("viewer sees continuous video (no stalled seconds)", rows.length > SECS * 0.6 && stalls === 0);
});
