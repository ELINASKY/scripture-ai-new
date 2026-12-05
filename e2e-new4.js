const boot = require("./e2e-lib"); const { BrowserWindow } = require("electron");
boot(async ({ win, run, click, sleep, check }) => {
  const child = (frag) => BrowserWindow.getAllWindows().find((w) => w !== win && w.webContents.getURL().includes(frag));
  const lum = (css) => { const m = css.match(/\d+(\.\d+)?/g).map(Number); return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; };
  await click("#addInput"); await sleep(1200); await run(`(()=>{document.querySelector('#audSel').selectedIndex=1;return 0})()`); await click("#camAdd"); await sleep(2200);
  // ===== 6. lyrics panel =====
  await run(`SAI_M.hymns.install().then(()=>0)`); await sleep(1500);
  check("no lyrics panel while nothing is showing", await run(`document.querySelector('#lyrics').hidden`));
  await run(`(()=>{const q=document.querySelector('#libQ');q.value='abide with me';q.dispatchEvent(new Event('input'));return 0})()`); await sleep(300);
  await run(`[...document.querySelectorAll('#libList .card')][0].querySelector('[data-a=show]').click();0`); await sleep(400);
  await run(`document.querySelector('.dtabs [data-tab=scr]').click();0`); await sleep(200);
  const n = await run(`document.querySelectorAll('#lyrList .lyr').length`); check("showing a song lists all its verses in the Live tab", !(await run(`document.querySelector('#lyrics').hidden`)) && n >= 4, n + " verses");
  check("the verse on screen is highlighted", (await run(`document.querySelector('#lyrList .lyr.on').dataset.i`)) === "0");
  const third = await run(`document.querySelectorAll('#lyrList .lyr')[2].querySelector('.t').textContent`);
  await run(`document.querySelectorAll('#lyrList .lyr')[2].click();0`); await sleep(400);
  check("clicking a verse puts it live", (await run(`document.querySelector('#lyrList .lyr.on').dataset.i`)) === "2" && (await run(`document.querySelector('#preview').textContent`)).replace(/\s+/g, " ").includes(third.replace(/\s+/g, " ").slice(0, 25)));
  await run(`document.querySelector('#lyrList').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));0`); await sleep(300); check("the down arrow moves to the next verse", (await run(`document.querySelector('#lyrList .lyr.on').dataset.i`)) === "3");
  await click("#blank"); await sleep(300); check("Blank clears the highlight", (await run(`document.querySelectorAll('#lyrList .lyr.on').length`)) === 0);
  // ===== 4. themes =====
  const bg = async () => run(`getComputedStyle(document.body).backgroundColor`), pan = async () => run(`getComputedStyle(document.querySelector('.dtabs')).backgroundColor`);
  await run(`SAI_M.theme.apply('dark');0`); const dBg = lum(await pan());
  await run(`SAI_M.theme.apply('light');0`); await sleep(200); const lBg = lum(await pan());
  check("Bright theme makes the panels light", lBg > 0.7 && dBg < 0.3, `dark ${dBg.toFixed(2)} | bright ${lBg.toFixed(2)}`);
  const tabTxt = lum(await run(`getComputedStyle(document.querySelector('.dtabs button.on')).color`)), tabBg = lum(await run(`getComputedStyle(document.querySelector('.dtabs button.on')).backgroundColor`));
  check("the selected tab is readable in the Bright theme", Math.abs(tabTxt - tabBg) > 0.35, `text ${tabTxt.toFixed(2)} on ${tabBg.toFixed(2)}`);
  const txtL = lum(await run(`getComputedStyle(document.querySelector('.dtabs button:not(.on)')).color`)); check("normal text turns dark on the Bright theme", txtL < 0.5, txtL.toFixed(2));
  await run(`SAI_M.theme.apply('classic');0`); await sleep(200); const cBg = lum(await pan()); check("Classic is a mid-gray look, between dark and bright", cBg > dBg + 0.08 && cBg < 0.5, cBg.toFixed(2));
  await run(`SAI_M.theme.apply('system');0`); check("System follows the computer's light or dark setting", ["dark", "light"].includes(await run(`document.documentElement.dataset.theme`)) && (await run(`document.documentElement.dataset.themePref`)) === "system");
  await run(`SAI_M.theme.apply('light');0`); await win.loadURL(win.webContents.getURL()); for (let i = 0; i < 60 && (await run(`document.querySelector('#loading').style.display`)) !== "none"; i++) await sleep(300);
  check("the chosen theme is remembered after a restart", (await run(`document.documentElement.dataset.theme`)) === "light" && (await run(`SAI_M.theme.get()`)) === "light");
  await run(`SAI_M.theme.apply('dark');0`);
  await click("#mSettings"); await click("#setTabs [data-st=look]"); await sleep(300); check("Settings has an Appearance page with the four themes", (await run(`document.querySelectorAll('#themeBox [data-t]').length`)) === 4); await run(`document.querySelectorAll('#setModal [data-close]')[0].click();0`);
  // ===== 5. window stays smooth / on top =====
  const fl = require("fs").readFileSync(__dirname + "/main.js", "utf8"); check("background throttling and window-covered slowdown are switched off", /disable-renderer-backgrounding/.test(fl) && /CalculateNativeWinOcclusion/.test(fl) && /backgroundThrottling: false/.test(fl) && /prevent-app-suspension/.test(fl));
  await run(`SAI_M.win.apply(true).then(()=>0)`); await sleep(300); check("“Keep on top” puts the window above other programs", win.isAlwaysOnTop()); await run(`SAI_M.win.apply(false).then(()=>0)`); await sleep(300); check("…and turns off again", !win.isAlwaysOnTop());
  // ===== 2. output screens =====
  const ds = await run(`window.sai.displays()`); check("the app detects the computer's screens (name, pixels)", ds.length >= 1 && ds[0].width > 0 && ds[0].height > 0 && ds[0].primary, JSON.stringify(ds.map((d) => `${d.name} ${d.width}x${d.height}`)));
  await click("#mSettings"); await click("#setTabs [data-st=out]"); await sleep(500); check("Settings › Output screens lists the displays and both outputs", (await run(`document.querySelectorAll('#dispList .disp').length`)) === ds.length && (await run(`!!document.querySelector('#outPT')`)) && (await run(`[...document.querySelector('#outPT').options].map(o=>o.value)`)).includes("custom"));
  await run(`document.querySelectorAll('#setModal [data-close]')[0].click();0`);
  await run(`(()=>{const s=document.querySelector('#outPT');s.value='window';s.dispatchEvent(new Event('change'));return 0})()`);
  await run(`SAI_M.out.open('presentation').then(()=>0)`); await sleep(2500); let w = child("#output");
  check("the Projector output opens as its own window", !!w && w.getBounds().width === 1280 && w.getBounds().height === 720, w ? JSON.stringify(w.getBounds()) : "none");
  await run(`document.querySelector('.dtabs [data-tab=bible]').click();0`); await run(`(()=>{const g=document.querySelector('#go');g.value='John 3:16';g.dispatchEvent(new Event('input',{bubbles:true}));g.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return 0})()`); await sleep(1200);
  check("the projector window shows the verse", w && (await w.webContents.executeJavaScript(`document.querySelector('#out').textContent`)).includes("loved the world"));
  await w.webContents.executeJavaScript(`0`); w.webContents.sendInputEvent({ type: "keyDown", keyCode: "Escape" }); w.webContents.sendInputEvent({ type: "keyUp", keyCode: "Escape" }); await sleep(800);
  check("Esc closes the output window", !child("#output")); await sleep(300); check("the app knows the output is closed", !(await run(`SAI_M.out.OUT.presentation.on`)));
  await run(`(()=>{const s=document.querySelector('#outPT');s.value='primary';s.dispatchEvent(new Event('change'));return 0})()`); await run(`SAI_M.out.open('presentation').then(()=>0)`); await sleep(2500); w = child("#output");
  const b = w && w.getBounds(); check("choosing the main display fills that whole display", !!w && b.x === ds[0].bounds.x && b.y === ds[0].bounds.y && b.width === ds[0].bounds.width && b.height === ds[0].bounds.height, b ? JSON.stringify(b) : "none");
  await run(`SAI_M.out.close('presentation').then(()=>0)`); await sleep(800);
  await run(`(()=>{const s=document.querySelector('#outPT');s.value='custom';s.dispatchEvent(new Event('change'));for(const [f,v] of [['x',120],['y',60],['w',800],['h',450]]){const i=document.querySelector('#outPC [data-f='+f+']');i.value=v;i.dispatchEvent(new Event('change'))}return 0})()`);
  await run(`SAI_M.out.open('presentation').then(()=>0)`); await sleep(2500); w = child("#output"); const cb = w && w.getBounds(); check("a custom area is placed exactly where you ask", !!w && cb.x === 120 && cb.y === 60 && cb.width === 800 && cb.height === 450, cb ? JSON.stringify(cb) : "none");
  await run(`SAI_M.out.close('presentation').then(()=>0)`); await sleep(800);
  await run(`(()=>{const s=document.querySelector('#outGT');s.value='window';s.dispatchEvent(new Event('change'));return 0})()`); await run(`SAI_M.out.open('program').then(()=>0)`); await sleep(3000); w = child("#program");
  const vw = w ? await w.webContents.executeJavaScript(`document.querySelector('video').videoWidth`) : 0, pw = await run(`document.querySelector('#pgmCanvas').width`);
  check("the Program output shows the live mix at the mixer's resolution", !!w && vw === pw, `video ${vw} px, mix ${pw} px`);
  await run(`SAI_M.out.close('program').then(()=>0)`); await sleep(600);
  check("higher resolutions are offered for big screens", (await run(`[...document.querySelector('#mRes').options].map(o=>o.value)`)).includes("3840x2160") && (await run(`[...document.querySelector('#mRes').options].map(o=>o.value)`)).includes("2560x1440"));
  await run(`(()=>{const s=document.querySelector('#mRes');s.value='1920x1080';s.dispatchEvent(new Event('change'));return 0})()`); await sleep(300); check("choosing 1080p changes the mix to 1920×1080", (await run(`document.querySelector('#pgmCanvas').width`)) === 1920);
});
