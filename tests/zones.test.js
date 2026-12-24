const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'], cart: [0, 1] });
  // creo le arance dal form, scrivendo "F&V" come farebbe l'utente
  await p.evaluate(() => { showProductForm(); fN.value = 'Arance'; fA.value = 'F&V'; fC.value = 'Frutta'; fP.value = '2'; saveProduct(); });
  await p.waitForTimeout(200);
  const ar = await p.evaluate(() => { const x = products.find(q => q.n === 'Arance'); cart[x.id] = { qty: 1 }; saveLocal(); render(); return x; });
  ok('"F&V" viene salvata come zona FV', ar.a === 'FV' && await p.evaluate(() => isZoneCode('FV') && !isZoneCode('5') && !isZoneCode('5A') && !isZoneCode('')), ar.a);
  // Lista
  const heads = await p.evaluate(() => [...document.querySelectorAll('#lC .ah')].map(e => e.textContent.trim()));
  ok('Lista: gruppo "Frutta e Verdura", dopo le corsie', heads[heads.length - 1].includes('Frutta e Verdura') && heads.length === 3, heads);
  ok('ordinamento definito (niente NaN)', await p.evaluate(() => ['FV', 'BF', 'BP', 'GASTRO', '', '3'].every(a => !isNaN(aisleOrder(a))) && aisleOrder('3') < aisleOrder('BF') && aisleOrder('BF') < aisleOrder('FV') && aisleOrder('FV') < aisleOrder('GASTRO')));
  // Mappa in griglia
  await p.evaluate(() => goToTab('map')); await p.waitForTimeout(400);
  const g = await p.evaluate(() => ({ steps: [...document.querySelectorAll('.map-step')].map(e => e.textContent), svg: document.querySelector('#maC svg').innerHTML.includes('🥬'), off: document.querySelector('#maC .amap-legend').textContent.includes('non in piantina') }));
  ok('griglia: la zona FV è disegnata sulla Mappa', g.svg);
  ok('griglia: è una tappa del percorso, con le arance', g.steps.some(t => t.includes('Frutta e Verdura') && t.includes('Arance')) && !g.off, g.steps);
  // Disposizione libera: la zona è tra quelle da posizionare
  await p.evaluate(() => { enterFreeEdit(); }); await p.waitForTimeout(300);
  const pal = await p.evaluate(() => [...document.querySelectorAll('.aed-palette .aed-cell')].map(e => e.getAttribute('title')));
  ok('editor: "Frutta e Verdura" tra le forme da posizionare', pal.includes('Frutta e Verdura') && pal.includes('Banco Frigo'), pal);
  await p.evaluate(() => { freeAddShape('FV'); const s = freeShapes[freeShapes.length - 1]; s.x = 8; s.y = 100; s.w = 20; s.h = 60; saveFreeLayout(); closeModal('aisleM'); goToTab('map'); }); await p.waitForTimeout(500);
  const f = await p.evaluate(() => { const r = getFreeRoute(); const st = r.order.find(o => o.key === 'FV'); const sh = aisleFreeLayout.shapes.find(s => s.n === 'FV'); const w = freeWorld(aisleFreeLayout.shapes); return { st, sh, blockedInside: w.blocked[Math.floor((sh.y + 30) / 4) * 90 + Math.floor((sh.x + 10) / 4)], keys: r.order.map(o => o.key) }; });
  ok('libera: FV posizionata, piena, raggiunta dal bordo', f.st && f.blockedInside === 1 && !(f.st.p[0] > f.sh.x && f.st.p[0] < f.sh.x + f.sh.w && f.st.p[1] > f.sh.y && f.st.p[1] < f.sh.y + f.sh.h), f);
  await p.evaluate(() => goToTab('list')); await p.waitForTimeout(200);
  ok('libera: la Lista segue l\'ordine del percorso, zona compresa', await p.evaluate(() => { const r = getFreeRoute(); const want = [...new Set(r.order.map(o => o.key))]; const got = [...document.querySelectorAll('#lC .ahb')].map(e => e.textContent); return JSON.stringify(want) === JSON.stringify(got); }));
  // zona con sigla sconosciuta
  await p.evaluate(() => { showProductForm(); fN.value = 'Prosciutto'; fA.value = 'gastro'; fC.value = 'Salumi'; saveProduct(); }); await p.waitForTimeout(200);
  ok('sigla libera: "Zona GASTRO", posizionabile', await p.evaluate(() => { const x = products.find(q => q.n === 'Prosciutto'); enterFreeEdit(); const t = [...document.querySelectorAll('.aed-palette .aed-cell')].map(e => e.getAttribute('title')); exitFreeEdit(); return x.a === 'GASTRO' && aisleLabel('GASTRO') === '🏷️ Zona GASTRO' && t.includes('Zona GASTRO'); }));
  ok('i banchi di prima funzionano come sempre', await p.evaluate(() => aisleLabel('BF') === '🧊 Banco Frigo' && aisleLabel('BP') === '🐟 Banco Pesce' && aisleLabel('7') === '🛒 Corsia 7'));
  await done();
})();
