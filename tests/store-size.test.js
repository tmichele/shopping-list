const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'], cart: [0, 1, 2, 3] });
  await p.evaluate(() => { showSettings(); showAisleMap(); enterFreeEdit(); }); await p.waitForTimeout(300);
  const st = () => p.evaluate(() => ({ w: FREE_W, h: FREE_H, label: fedSizeV.textContent, ratio: +(fedCv.getBoundingClientRect().width / fedCv.getBoundingClientRect().height).toFixed(2), shapes: freeShapes.map(s => [s.n, s.x, s.y]) }));
  const tapSide = (side, dir) => p.tap('.fed-side.' + side + ' .fed-btn:nth-of-type(' + (dir > 0 ? 2 : 1) + ')');
  const s0 = await st();
  ok('di base il negozio è 36 × 24 m', s0.w === 360 && s0.h === 240 && s0.label === '36 × 24 m' && s0.ratio === 1.5, s0.label);
  ok('quattro lati, ognuno con − e ＋ da almeno 40 px', await p.evaluate(() => { const b = [...document.querySelectorAll('.fed-side .fed-btn')]; return b.length === 8 && b.every(x => x.getBoundingClientRect().width >= 40 && x.getBoundingClientRect().height >= 40 && x.getAttribute('aria-label')); }));
  ok('tutti i comandi dei lati stanno dentro il pannello', await p.evaluate(() => { const box = document.querySelector('.fed-size').getBoundingClientRect(); return [...document.querySelectorAll('.fed-side .fed-btn')].every(b => { const r = b.getBoundingClientRect(); return r.left >= box.left && r.right <= box.right; }); }));
  // Est e Sud: il negozio cresce, le forme restano dove sono
  await tapSide('e', 1); await p.waitForTimeout(150);
  const s1 = await st();
  ok('＋ Est: 4 m in più in larghezza, forme ferme, tela più larga', s1.w === 400 && s1.h === 240 && s1.label === '40 × 24 m' && JSON.stringify(s1.shapes) === JSON.stringify(s0.shapes) && s1.ratio > 1.6, s1.label);
  await tapSide('s', 1); await p.waitForTimeout(150);
  const s2 = await st();
  ok('＋ Sud: 4 m in più in altezza, forme ferme', s2.w === 400 && s2.h === 280 && JSON.stringify(s2.shapes) === JSON.stringify(s0.shapes), s2.label);
  // Ovest e Nord: le forme si spostano con il bordo
  await tapSide('w', 1); await tapSide('n', 1); await p.waitForTimeout(150);
  const s3 = await st();
  ok('＋ Ovest e ＋ Nord: le forme si spostano di 4 m, restando al loro posto rispetto al negozio', s3.w === 440 && s3.h === 320 && s3.shapes.every((x, i) => x[1] === s0.shapes[i][1] + 40 && x[2] === s0.shapes[i][2] + 40), s3.label);
  // nel nuovo spazio si può mettere una zona
  await p.evaluate(() => { freeAddShape('BF'); const z = freeShapes[freeShapes.length - 1]; z.x = 4; z.y = 4; z.w = 32; z.h = 32; renderFreeEditor(); });
  // restringere un lato occupato è rifiutato
  await tapSide('w', -1); await p.waitForTimeout(150);
  ok('− su un lato occupato: rifiutato con spiegazione', (await st()).w === 440 && await p.evaluate(() => tt.textContent.includes('sposta')), await p.evaluate(() => tt.textContent));
  await tapSide('e', -1); await p.waitForTimeout(150);
  ok('− su un lato libero: il negozio si restringe', (await st()).w === 400);
  // limiti
  await p.evaluate(() => { for (let i = 0; i < 12; i++) freeResizeStore('E', 1); });
  ok('dimensione massima rispettata (72 m)', (await st()).w === 720 && await p.evaluate(() => tt.textContent.includes('massima')));
  await p.evaluate(() => { for (let i = 0; i < 8; i++) freeResizeStore('E', -1); });
  const s4 = await st();
  // salvataggio: la dimensione fa parte della piantina
  await p.evaluate(() => saveFreeLayout()); await p.waitForTimeout(300);
  ok('salvando, la dimensione entra nella piantina', await p.evaluate(s4 => aisleFreeLayout.w === s4.w && aisleFreeLayout.h === s4.h && JSON.parse(localStorage.aFree).w === s4.w, s4), s4.label);
  await p.evaluate(() => { closeModal('aisleM'); hideSettings(); goToTab('map'); }); await p.waitForTimeout(400);
  const m = await p.evaluate(() => { const r = getFreeRoute(); const vb = document.querySelector('#maC svg').getAttribute('viewBox').split(' ').map(Number); const pts = r.polyPts.concat(r.returnPts); return { vb, inside: pts.every(q => q[0] >= 0 && q[0] <= FREE_W && q[1] >= 0 && q[1] <= FREE_H), stops: r.order.length, maxX: Math.max(...pts.map(q => q[0])), door: document.querySelector('#maC svg').innerHTML.includes('x="' + (FREE_W - 18) + '"') }; });
  ok('la Mappa usa la nuova dimensione, con l\'ingresso a Sud-Est', m.vb[2] === s4.w + 32 && m.vb[3] === s4.h + 46 && m.door, m.vb);
  ok('il percorso sta dentro il negozio allargato e raggiunge le tappe', m.inside && m.stops >= 3 && m.maxX > 360, m);
  // ricarica: dimensione conservata; griglia: torna quella di base
  await p.reload(); await p.waitForTimeout(600);
  ok('dopo la ricarica la dimensione è quella salvata', await p.evaluate(s4 => FREE_W === s4.w && FREE_H === s4.h && freeModeActive(), s4));
  await p.evaluate(() => { showSettings(); showAisleMap(); switchToGridMode(); }); await p.waitForTimeout(200);
  ok('tornando alla griglia si usa la dimensione di base', await p.evaluate(() => FREE_W === 360 && FREE_H === 240));
  await p.evaluate(() => { enterFreeEdit(); }); await p.waitForTimeout(200);
  ok('riaprendo l\'editor libero si ritrova la dimensione salvata', await p.evaluate(s4 => FREE_W === s4.w && FREE_H === s4.h, s4));
  await p.evaluate(() => { freeResizeStore('S', 1); exitFreeEdit(); });
  ok('Annulla scarta il ridimensionamento non salvato', await p.evaluate(() => FREE_W === 360 && FREE_H === 240 && JSON.parse(localStorage.aFree).h !== FREE_H + 40));
  // piantine salvate prima di questa versione (senza dimensione) restano 36 × 24
  await p.evaluate(() => { const f = JSON.parse(localStorage.aFree); delete f.w; delete f.h; localStorage.setItem('aFree', JSON.stringify(f)); localStorage.setItem('aMode', 'free'); loadAisleLayout(); });
  ok('piantina senza dimensione salvata: 36 × 24 m come prima', await p.evaluate(() => FREE_W === 360 && FREE_H === 240 && freeModeActive()));
  // tempo di calcolo sul negozio più grande
  const ms = await p.evaluate(() => { setStoreSize(720, 480); const shapes = []; for (let c = 0; c < 10; c++) for (let k = 0; k < 2; k++) shapes.push({ n: c * 2 + k + 1, x: 700 - (c + 1) * 64, y: k ? 40 : 260, w: 24, h: 180 }); const stops = shapes.map(s => ({ key: String(s.n), se: 'C' })); const t = performance.now(); const r = computeFreeRoute(stops, null, shapes); return { ms: Math.round(performance.now() - t), n: r.order.length }; });
  ok('negozio al massimo con 20 tappe: percorso calcolato in tempi accettabili', ms.n === 20 && ms.ms < 2500, ms);
  await done();
})();
