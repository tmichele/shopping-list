const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  await p.evaluate(() => { showSettings(); showAisleMap(); enterFreeEdit(); }); await p.waitForTimeout(300);
  const geo = () => p.evaluate(() => { const w = fedWrap, c = fedCv; return { canvas: Math.round(c.getBoundingClientRect().width), wrap: w.clientWidth, sw: w.scrollWidth, sl: Math.round(w.scrollLeft), st: Math.round(w.scrollTop), ratio: +(c.getBoundingClientRect().width / c.getBoundingClientRect().height).toFixed(2), ta: getComputedStyle(c).touchAction, shapeTa: getComputedStyle(document.querySelector('.fed-shape')).touchAction, label: fedZoom.textContent }; });
  const g0 = await geo();
  ok('editor normale: tela intera, pulsante "Ingrandisci"', g0.canvas <= g0.wrap + 1 && g0.label.includes('Ingrandisci') && g0.ratio === 1.5, g0);
  // spostamento di riferimento senza zoom: 40 px a schermo
  const dragBy = async (sel, dx, dy) => { const b = await (await p.$(sel)).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200); };
  await p.tap('#fedZoom'); await p.waitForTimeout(300);
  const g1 = await geo();
  ok('"Ingrandisci": tela oltre il doppio, scorrevole nel suo riquadro, proporzioni 3:2', g1.canvas > g0.canvas * 2 && g1.sw > g1.wrap && g1.ratio === 1.5 && g1.label.includes('Riduci'), g1);
  ok('appena ingrandito inquadra l\'ingresso a Sud-Est', g1.sl > 0 && g1.st > 0, { sl: g1.sl, st: g1.st });
  ok('sullo sfondo si scorre, le forme restano trascinabili', g1.ta.includes('pan') && g1.shapeTa === 'none', { tela: g1.ta, forma: g1.shapeTa });
  ok('la pagina non scorre in orizzontale', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  // trascinamento da ingrandito: lo spostamento a schermo corrisponde alla scala della tela
  const vis = await p.evaluate(() => { const w = fedWrap.getBoundingClientRect(); return freeShapes.map((s, i) => ({ i, r: document.getElementById('fedS-' + i).getBoundingClientRect() })).filter(x => x.r.left > w.left + 60 && x.r.right < w.right - 10 && x.r.top > w.top + 40 && x.r.bottom < w.bottom - 10).map(x => x.i)[0]; });
  ok('una forma è visibile nel riquadro ingrandito', vis !== undefined, vis);
  const before = await p.evaluate(i => ({ x: freeShapes[i].x, y: freeShapes[i].y }), vis);
  const scale = g1.canvas / 360;
  await dragBy('#fedS-' + vis, -Math.round(16 * scale), -Math.round(8 * scale));
  const after = await p.evaluate(i => ({ x: freeShapes[i].x, y: freeShapes[i].y }), vis);
  const snap = v => Math.round(v / 4) * 4;
  ok('da ingrandito il trascinamento è preciso (−16, −8 unità, agganciate alla griglia da 4)', after.x === snap(before.x - 16) && after.y === snap(before.y - 8), { before, after });
  const g2 = await geo();
  ok('dopo il trascinamento la vista resta dov\'era', Math.abs(g2.sl - g1.sl) <= 2 && Math.abs(g2.st - g1.st) <= 2 && g2.canvas === g1.canvas, { prima: [g1.sl, g1.st], dopo: [g2.sl, g2.st] });
  ok('gli scaffali seguono la tela ingrandita', await p.evaluate(() => { const i = document.querySelector('#fedShelves i'); return !!i && i.getBoundingClientRect().width > 0 && Math.abs(fedShelves.getBoundingClientRect().width - fedCv.clientWidth) <= 6; }));
  // le altre azioni non perdono lo zoom
  await p.evaluate(() => freeRotate()); await p.waitForTimeout(150);
  ok('ruotare una forma non fa perdere ingrandimento e posizione', await p.evaluate(() => freeZoom) && Math.abs((await geo()).sl - g2.sl) <= 2);
  await p.tap('#fedZoom'); await p.waitForTimeout(200);
  const g3 = await geo();
  ok('"Riduci" torna alla tela intera', g3.canvas === g0.canvas && g3.label.includes('Ingrandisci'), g3);
  await p.evaluate(() => { freeToggleZoom(); exitFreeEdit(); enterFreeEdit(); }); await p.waitForTimeout(200);
  ok('riaprendo l\'editor si riparte dalla vista intera', await p.evaluate(() => !freeZoom && !fedWrap.classList.contains('z')));
  await done();
})();
