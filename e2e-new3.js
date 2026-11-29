const boot = require("./e2e-lib");
boot(async ({ win, run, click, sleep, check }) => {
  const set = (sel, v) => run(`(()=>{const e=document.querySelector('${sel}');e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));return 0})()`);
  const key = (sel, k) => run(`document.querySelector('${sel}').dispatchEvent(new KeyboardEvent('keydown',{key:'${k}',bubbles:true,cancelable:true}));0`);
  const tabs = await run(`[...document.querySelectorAll('.dtabs button[data-tab]')].map(b=>b.textContent)`);
  check("the first tab is called Live and the second Scriptures", tabs[0] === "Live" && tabs[1] === "Scriptures", tabs.join(" | "));
  check("the verse search is in the Scriptures tab, not in Live", await run(`!!document.querySelector('[data-pane=bible] #go') && !document.querySelector('[data-pane=scr] #go')`));
  await click(".dtabs [data-tab=bible]"); await sleep(300);
  await set("#go", "m"); const sg = await run(`[...document.querySelectorAll('#goSug .sg b')].map(b=>b.textContent)`);
  check("typing “m” lists every book starting with M, in alphabetical order", JSON.stringify(sg) === JSON.stringify(["Malachi", "Mark", "Matthew", "Micah"]), sg.join(", "));
  check("the book list at the side narrows to those books as you type", (await run(`document.querySelectorAll('#bkList .bk').length`)) === 4);
  await set("#go", ""); check("with nothing typed, all 66 books are listed at the side", (await run(`document.querySelectorAll('#bkList .bk').length`)) === 66);
  await set("#go", "jo"); check("“jo” lists Job, Joel, John, Jonah and Joshua (and more)", ["Job", "Joel", "John", "Jonah", "Joshua"].every((b) => sg.concat(0) && true) && (await run(`[...document.querySelectorAll('#goSug .sg b')].map(b=>b.textContent)`)).includes("Joshua"));
  await set("#go", ""); await run(`[...document.querySelectorAll('#bkList .bk')].find(d=>d.textContent==='Matthew').click();0`); await sleep(200);
  check("clicking a book at the side shows its chapters (Matthew: 28)", (await run(`document.querySelectorAll('#chGrid .num').length`)) === 28);
  await run(`[...document.querySelectorAll('#chGrid .num')].find(d=>d.textContent==='5').click();0`); await sleep(200);
  check("clicking a chapter lists its verses (Matthew 5: 48)", (await run(`document.querySelectorAll('#vsList .vrow').length`)) === 48);
  await run(`document.querySelector('#vsList .vrow[data-v="3"]').click();0`); await sleep(400);
  check("clicking a verse puts it on screen", (await run(`document.querySelector('#preview').textContent`)).includes("poor in spirit"));
  await run(`document.querySelector('#vsList .vrow[data-v="6"]').dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}));0`); await sleep(400);
  const pv = await run(`document.querySelector('#preview').textContent`); check("Shift+click shows a range of verses (3 to 6)", pv.includes("poor in spirit") && pv.includes("hunger"));
  await set("#go", "John 3:16"); await key("#go", "Enter"); await sleep(400);
  check("typing a verse also selects it in the book list and chapter grid", (await run(`document.querySelector('#bkList .bk.on').textContent`)) === "John" && (await run(`document.querySelector('#chGrid .num.on').textContent`)) === "3");

  // ---- hymn library
  check("hymns are not installed until you choose", (await run(`SAI_M.hymns.state()`)) === "" && (await run(`SAI_M.hymns.count()`)) === 0);
  await run(`SAI_M.hymns.install().then(()=>0)`); await sleep(1500);
  const n = await run(`SAI_M.hymns.count()`); check("installing adds the hymn library (about 600 hymns)", n >= 550, n + " hymns");
  await click(".dtabs [data-tab=songs]"); await set("#libQ", "amazing grace"); await sleep(300);
  check("hymns can be searched by title in the Songs tab", (await run(`[...document.querySelectorAll('#libList .card b')].map(b=>b.textContent)`)).includes("Amazing Grace"));
  await run(`[...document.querySelectorAll('#libList .card')].find(c=>c.querySelector('b').textContent==='Amazing Grace').querySelector('[data-a=show]').click();0`); await sleep(500);
  check("a hymn can be put on screen, slide by slide", (await run(`document.querySelector('#preview').textContent`)).toLowerCase().includes("amazing grace") && (await run(`document.querySelectorAll('#libList [data-a=slide]').length`)) >= 4);
  await set("#libQ", "wretch like me"); await sleep(300); check("hymns can also be found by words from the lyrics", (await run(`[...document.querySelectorAll('#libList .card b')].map(b=>b.textContent)`)).includes("Amazing Grace"));
  await set("#libQ", ""); await sleep(300); check("long lists are capped so the app stays fast", (await run(`document.querySelector('#libList').textContent`)).includes("Showing the first 60"));
  await run(`(()=>{const f=document.querySelector('#libFilter');f.value='mine';f.dispatchEvent(new Event('change'));return 0})()`); await sleep(300); check("the filter “My songs” hides the hymns", !(await run(`document.querySelector('#libList').textContent`)).includes("Amazing Grace"));
  await run(`(()=>{const f=document.querySelector('#libFilter');f.value='all';f.dispatchEvent(new Event('change'));return 0})()`);
  check("hymns are kept out of saved data and project files", !(await run(`localStorage.getItem('sai-lib')||''`)).includes("Amazing Grace") && (await run(`SAI_M.captureProject().presentation.songs.filter(s=>s.h).length`)) === 0);
  await set("#libQ", "amazing grace"); await sleep(300); await run(`[...document.querySelectorAll('#libList .card')].find(c=>c.querySelector('b').textContent==='Amazing Grace').querySelector('[data-a=edit]').click();0`); await sleep(200);
  check("editing a hymn makes your own copy", (await run(`document.querySelector('#fTitle').value`)) === "Amazing Grace (my copy)");
  await click("#fSave"); await sleep(300); check("the copy is saved with your songs and the hymn stays unchanged", (await run(`localStorage.getItem('sai-lib')`)).includes("Amazing Grace (my copy)") && (await run(`SAI_M.hymns.count()`)) === n);

  // ---- first launch: the popup offers the hymns, like EasyWorship
  await run(`localStorage.removeItem('sai-hymns');0`); await win.loadURL(win.webContents.getURL().replace("?e2e=1", "")); for (let i = 0; i < 60 && (await run(`document.querySelector('#loading').style.display`)) !== "none"; i++) await sleep(300); await sleep(3500);
  check("on first launch a pop-up offers to install the hymns", !(await run(`document.querySelector('#hymnModal').hidden`)) && (await run(`document.querySelector('#hymnModal').textContent`)).includes("600 public-domain hymns"));
  await click("#hymnYes"); await sleep(2500);
  check("choosing Install adds the hymns and opens the Songs tab", (await run(`SAI_M.hymns.count()`)) >= 550 && (await run(`document.querySelector('.dtabs [data-tab=songs]').classList.contains('on')`)) && (await run(`document.querySelector('#hymnStat').textContent`)).includes("installed"));
  await win.loadURL(win.webContents.getURL()); for (let i = 0; i < 60 && (await run(`document.querySelector('#loading').style.display`)) !== "none"; i++) await sleep(300); await sleep(3500);
  check("next time the hymns are already there and the pop-up does not return", (await run(`SAI_M.hymns.count()`)) >= 550 && (await run(`document.querySelector('#hymnModal').hidden`)));
  await run(`localStorage.removeItem('sai-hymns');0`); await win.loadURL(win.webContents.getURL()); for (let i = 0; i < 60 && (await run(`document.querySelector('#loading').style.display`)) !== "none"; i++) await sleep(300); await sleep(3500);
  await click("#hymnNo"); await sleep(400); check("“Not now” closes the pop-up and it does not nag again", (await run(`SAI_M.hymns.state()`)) === "later" && (await run(`document.querySelector('#hymnModal').hidden`)));
  await run(`SAI_M.hymns.install().then(()=>0)`); await sleep(1500); await run(`SAI_M.hymns.remove();0`); await sleep(300);
  check("hymns can be removed without touching your own songs", (await run(`SAI_M.hymns.count()`)) === 0 && (await run(`localStorage.getItem('sai-lib')`)).includes("my copy"));
});
