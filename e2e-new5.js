const boot = require("./e2e-lib");
boot(async ({ win, run, click, sleep, check, fs }) => {
  const near = (a, b, t = 55) => a.every((v, i) => Math.abs(v - b[i]) <= t), RED = [220, 30, 30], BLUE = [30, 60, 230], GREEN = [30, 190, 60], YEL = [240, 210, 30], BLACK = [0, 0, 0];
  const px = (xp, yp, sel = "#pgmCanvas") => run(`(()=>{const c=document.querySelector('${sel}'),d=c.getContext('2d').getImageData(Math.floor(c.width*${xp}/100),Math.floor(c.height*${yp}/100),1,1).data;return [d[0],d[1],d[2]]})()`);
  const L = () => run(`JSON.stringify(SAI_M.layout.state.s.layers)`).then(JSON.parse);
  const ev = (type, xp, yp, extra = "") => run(`(()=>{const c=document.querySelector('#lyCanvas'),r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('${type}',{clientX:r.left+r.width*${xp}/100,clientY:r.top+r.height*${yp}/100,pointerId:1,bubbles:true${extra}}));return 0})()`);
  const drag = async (x0, y0, x1, y1, extra = "") => { await ev("pointerdown", x0, y0, extra); await ev("pointermove", (x0 + x1) / 2, (y0 + y1) / 2, extra); await ev("pointermove", x1, y1, extra); await ev("pointerup", x1, y1, extra); await sleep(120); };
  for (const c of ["red", "blue", "green", "yellow"]) await run(`SAI_M.addImagePath('/tmp/ly-${c}.png').then(()=>0)`); await sleep(1500);
  check("four test inputs are in the mixer", (await run(`SAI_M.src.length`)) === 4);
  await click("#addInput"); await run(`document.querySelector('#addList [data-t=layout]').click();0`); await sleep(300);
  check("Add Input has a Layout (picture in picture) page with presets", (await run(`document.querySelector('#lyNewPreset').options.length`)) === 5);
  await run(`(()=>{document.querySelector('#lyNewPreset').value='pip';document.querySelector('#lyCreate').click();return 0})()`); await sleep(600);
  check("Create opens the layout editor with the inputs placed", !(await run(`document.querySelector('#lyModal').hidden`)) && (await L()).length === 2);
  await run(`SAI_M.pgm=SAI_M.src.find(s=>s.kind==='layout');0`); await sleep(500);
  check("picture in picture: the first input fills the screen", near(await px(15, 15), RED));
  check("…and the second sits small in the bottom-right corner", near(await px(82, 80), BLUE) && near(await px(30, 80), RED));
  check("the preview in the editor shows the same picture", near(await px(15, 15, "#lyCanvas"), RED) && near(await px(82, 80, "#lyCanvas"), BLUE));
  // move with the mouse (preview coordinates: the small box is at x 68-96, y 64-95)
  await drag(82, 80, 40, 30); let l = (await L())[1];
  check("dragging a box with the mouse moves it", Math.abs(l.x - 26) < 3 && Math.abs(l.y - 14) < 3, `x ${l.x.toFixed(1)}, y ${l.y.toFixed(1)}`);
  await sleep(300); check("…and the live output follows at once", near(await px(40, 30), BLUE) && near(await px(82, 80), RED));
  // resize with the corner handle
  l = (await L())[1]; const w0 = l.w, h0 = l.h; await drag(l.x + l.w, l.y + l.h, l.x + l.w + 12, l.y + l.h + 8); l = (await L())[1];
  check("dragging a corner square resizes the box", l.w > w0 + 8 && l.h > h0 + 5, `${w0.toFixed(0)}→${l.w.toFixed(0)} wide, ${h0.toFixed(0)}→${l.h.toFixed(0)} high`);
  // crop mode: the left edge inward
  await run(`document.querySelector('#lyCropMode').click();0`); l = (await L())[1]; const x0 = l.x, cw0 = l.w; await drag(l.x, l.y + l.h / 2, l.x + 8, l.y + l.h / 2); l = (await L())[1];
  check("Crop mode: dragging an edge inward crops the picture instead of squashing it", l.cl > 5 && l.x > x0 + 4 && l.w < cw0 - 4 && l.zoom === 100, `crop left ${l.cl.toFixed(1)}%, box ${x0.toFixed(0)}→${l.x.toFixed(0)}`);
  await run(`document.querySelector('#lyCropMode').click();0`);
  // numeric fields
  await run(`(()=>{const e=document.querySelector('#ly_x');e.value=60;e.dispatchEvent(new Event('input'));const w=document.querySelector('#ly_w');w.value=30;w.dispatchEvent(new Event('input'));const y=document.querySelector('#ly_y');y.value=50;y.dispatchEvent(new Event('input'));const h=document.querySelector('#ly_h');h.value=40;h.dispatchEvent(new Event('input'));return 0})()`); await sleep(300);
  l = (await L())[1]; check("the number boxes set position and size exactly", l.x === 60 && l.y === 50 && l.w === 30 && l.h === 40);
  await run(`(()=>{for(const [k,v] of [['ly_cl',0],['ly_zoom',200]]){const e=document.querySelector('#'+k);e.value=v;e.dispatchEvent(new Event('input'))}return 0})()`); await sleep(200); check("zoom is applied inside the box", (await L())[1].zoom === 200);
  await run(`(()=>{const e=document.querySelector('#ly_zoom');e.value=100;e.dispatchEvent(new Event('input'));return 0})()`);
  // order, hide, add, delete
  await run(`document.querySelector('#lyList [data-i="1"] [data-a=down]').click();0`); await sleep(300);
  check("moving a box backward puts it behind the other one", near(await px(75, 65), RED), (await px(75, 65)).join(","));
  await run(`document.querySelector('#lyList [data-i="0"] [data-a=up]').click();0`); await sleep(200); check("moving it forward again brings it back on top", near(await px(75, 65), BLUE));
  await run(`document.querySelector('#lyList [data-i="1"] [data-a=eye]').click();0`); await sleep(300); check("the eye button hides a box", near(await px(75, 65), RED)); await run(`document.querySelector('#lyList [data-i="1"] [data-a=eye]').click();0`);
  await run(`(()=>{const s=document.querySelector('#lyAddSel');s.value=String(SAI_M.src.find(x=>x.name==='ly-green.png').id);document.querySelector('#lyAdd').click();return 0})()`); await sleep(300); check("＋ Add puts another input in the layout", (await L()).length === 3);
  await run(`document.querySelector('#lyModal').dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',bubbles:true}));0`); await sleep(200); check("the Delete key removes the selected box", (await L()).length === 2);
  l = (await L())[1]; await ev("pointerdown", l.x + l.w / 2, l.y + l.h / 2); await ev("pointerup", l.x + l.w / 2, l.y + l.h / 2); const x1 = (await L())[1].x; await run(`document.querySelector('#lyModal').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));0`); await sleep(100);
  check("arrow keys nudge the selected box", Math.abs((await L())[1].x - (x1 + 0.5)) < 0.01);
  // presets
  await run(`(()=>{document.querySelector('#lyPreset').value='side';document.querySelector('#lyPresetGo').click();return 0})()`); await sleep(500);
  check("preset Side by side: first input left, second right", near(await px(25, 50), RED) && near(await px(75, 50), BLUE));
  await run(`(()=>{document.querySelector('#lyPreset').value='grid';document.querySelector('#lyPresetGo').click();return 0})()`); await sleep(500);
  check("preset Four squares uses all four inputs", near(await px(25, 25), RED) && near(await px(75, 25), BLUE) && near(await px(25, 75), GREEN) && near(await px(75, 75), YEL));
  await run(`(()=>{document.querySelector('#lyBg').value='#ff00ff';document.querySelector('#lyBg').dispatchEvent(new Event('input'));const L=SAI_M.layout.state.s.layers;L[3].show=false;return 0})()`); await sleep(400); check("the background colour shows where no input is", near(await px(75, 75), [255, 0, 255]));
  await run(`(()=>{document.querySelector('#lyBg').value='#000000';document.querySelector('#lyBg').dispatchEvent(new Event('input'));SAI_M.layout.state.s.layers[3].show=true;document.querySelector('#lyPreset').value='pip';document.querySelector('#lyPresetGo').click();return 0})()`);
  await run(`(()=>{const e=document.querySelector('#lyName');e.value='Interview';e.dispatchEvent(new Event('input'));return 0})()`); await click("#lyDone"); await sleep(300);
  check("Done closes the editor and the layout keeps its name", (await run(`document.querySelector('#lyModal').hidden`)) && (await run(`SAI_M.src.find(s=>s.kind==='layout').name`)) === "Interview");
  // double-click on the input tile reopens the layout editor; project round trip
  await run(`SAI_M.openEditor(SAI_M.src.find(s=>s.kind==='layout'));0`); await sleep(300); check("opening the input again reopens the layout editor (not the camera editor)", !(await run(`document.querySelector('#lyModal').hidden`))); await click("#lyDone");
  const before = JSON.stringify((await run(`SAI_M.src.find(s=>s.kind==='layout').layers.map(l=>[l.x,l.y,l.w,l.h,l.bw,l.round])`)));
  const proj = await run(`JSON.stringify(SAI_M.captureProject())`); fs.writeFileSync("/tmp/ly.sai", proj); await run(`SAI_M.newProject();0`); await sleep(400);
  const r = await run(`SAI_M.loadProjectFrom ? 0 : 0`); await run(`(()=>{const p=JSON.parse(${JSON.stringify(proj)});return SAI_M.loadProject(p,{name:'ly'}).then(r=>0)})()`); await sleep(1500);
  const after = JSON.stringify(await run(`SAI_M.src.find(s=>s.kind==='layout').layers.map(l=>[l.x,l.y,l.w,l.h,l.bw,l.round])`));
  check("a saved project brings the layout back exactly", before === after && (await run(`SAI_M.src.find(s=>s.kind==='layout').layers.every(l=>l.src>0)`)), after.slice(0, 60));
  await run(`SAI_M.pgm=SAI_M.src.find(s=>s.kind==='layout');0`); await sleep(600); check("…and it draws correctly after loading", near(await px(15, 15), RED) && near(await px(82, 80), BLUE));
  await run(`SAI_M.src.find(s=>s.name==='ly-blue.png') && document.querySelector('#srcList [data-a=rm][data-id="'+SAI_M.src.find(s=>s.name==='ly-blue.png').id+'"]').click();0`); await sleep(500);
  check("removing an input a layout uses does not break the layout", near(await px(15, 15), RED) && near(await px(82, 80), RED));
});
