const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'], cart: [0, 1, 2, 3, 5, 6, 7] });
  // --- griglia ---
  await p.evaluate(() => goToTab('map')); await p.waitForTimeout(400);
  const g = await p.evaluate(() => ({ steps: [...document.querySelectorAll('.map-step .ms-t')].map(e => e.textContent), list: (goToTab('list'), [...document.querySelectorAll('#lC .ahb')].map(e => e.textContent)), svg: !!document.querySelector('#maC svg polyline') }));
  ok('griglia: mappa con percorso ed elenco tappe', g.svg && g.steps.length >= 5, g.steps);
  const norm = t => t.includes('Banco') ? null : t.match(/Corsia (\d+)/)[1];
  const stepAisles = [...new Set(g.steps.map(norm).filter(Boolean))], listAisles = g.list.filter(x => /^\d+$/.test(x));
  ok('griglia: le tappe seguono lo stesso ordine della Lista', JSON.stringify(stepAisles) === JSON.stringify(listAisles), [stepAisles, listAisles]);
  await p.evaluate(() => goToTab('map')); await p.waitForTimeout(300);
  // --- libera ---
  await p.evaluate(() => { enterFreeEdit(); freeAddShape('BF'); saveFreeLayout(); closeModal('aisleM'); goToTab('map'); }); await p.waitForTimeout(500);
  const f = await p.evaluate(() => { const r = getFreeRoute(); goToTab('list'); const list = [...document.querySelectorAll('#lC .ahb')].map(e => e.textContent); goToTab('map'); return { steps: [...document.querySelectorAll('.map-step .ms-t')].map(e => e.textContent), names: [...document.querySelectorAll('.map-step .ms-item span')].map(e => e.textContent), keys: r.order.map(o => o.key), list, here: r.here }; });
  ok('libera: elenco tappe con prodotti e quantità', f.steps.length === f.keys.length && f.names.some(n => n.includes('Birra Moretti ×6')), f.names);
  ok('libera: la prima tappa è marcata "prossima"', f.steps[0].includes('prossima'));
  ok('libera: la Lista segue l\'ordine delle tappe', JSON.stringify([...new Set(f.keys)]) === JSON.stringify(f.list.filter(x => x !== '—')), [f.keys, f.list]);
  ok('fuori dalla modalità spesa si parte dall\'ingresso', f.here === null);
  // --- modalità spesa: "sei qui" ---
  await p.evaluate(() => { goToTab('list'); startShopMode(); }); await p.waitForTimeout(300);
  await p.tap('.sb-take'); await p.waitForTimeout(700); await p.tap('.sb-take'); await p.waitForTimeout(700);
  await p.evaluate(() => goToTab('map')); await p.waitForTimeout(400);
  const sm = await p.evaluate(() => { const r = getFreeRoute(); return { here: r.here, at: shop.at, n: r.order.length, first: r.polyPts[0], key: !!document.querySelector('.map-key span:last-child')?.textContent.includes('sei qui'), sub: document.querySelector('#maC .sug-sub').textContent }; });
  ok('modalità spesa: il percorso riparte dall\'ultimo prodotto preso', sm.here && sm.at && sm.first[0] === sm.here[0] && sm.first[1] === sm.here[1] && sm.n === f.keys.length - 2 && sm.key, sm);
  ok('distanza indicata come "ancora da fare"', sm.sub.includes('ancora da fare'), sm.sub);
  // anteprima nelle impostazioni
  await p.evaluate(() => { showSettings(); showAisleMap(); }); await p.waitForTimeout(400);
  ok('anteprima della disposizione con il nuovo disegno', await p.evaluate(() => document.querySelectorAll('#aisleMapBody svg rect[fill="#8D8D8D"]').length > 4));
  await p.evaluate(() => { if (shop.on) { shop.on = false; shop.at = null; saveShop(); } mapTab = true; applyMapTab(); goToTab('map'); }); await p.waitForTimeout(400);
  ok('la Mappa riporta anche quante svolte ha il giro', await p.evaluate(() => /andata e ritorno · \d+ svolte/.test(maP.textContent)));
  // tracciato in gradiente: rosso alla partenza, verde all'arrivo
  const hueOf = c => parseInt((String(c).match(/hsl\((\d+)/) || [])[1]);
  const gr = await p.evaluate(() => { const L = [...document.querySelectorAll('#maP svg .map-route line')].map(l => l.getAttribute('stroke')); const pins = [...document.querySelectorAll('#maP svg .map-pin')].map(c => c.getAttribute('fill')); const badges = [...document.querySelectorAll('#maP .map-step > b')].map(b => b.style.background); return { n: L.length, first: L[0], last: L[L.length - 1], all: L, pins, badges, key: document.querySelector('#maP .map-key').textContent, grad: [...document.querySelectorAll('#maP .map-key i')].some(i => i.style.background.includes('gradient')), fr: getFreeRoute() ? getFreeRoute().order.map(o => o.f) : null }; });
  const hues = gr.all.map(hueOf);
  ok('il tracciato è fatto di tanti trattini colorati', gr.n >= 20, gr.n);
  ok('parte rosso e arriva verde, senza mai tornare indietro di colore', hueOf(gr.first) <= 8 && hueOf(gr.last) >= 115 && hues.every((h, i) => i === 0 || h >= hues[i - 1]), [gr.first, gr.last]);
  ok('le tappe sulla piantina e i numeri nell\'elenco hanno il colore del loro punto del percorso', gr.pins.length >= 2 && hueOf(gr.pins[0]) < hueOf(gr.pins[gr.pins.length - 1]) && hueOf(gr.pins[gr.pins.length - 1]) >= 115 && gr.badges.length === gr.pins.length && gr.badges.every(b => /hsl|rgb/.test(b)), [gr.pins, gr.badges]);
  ok('la legenda mostra il gradiente e ne spiega il verso', gr.grad && gr.key.includes('dall\'inizio alla fine'), gr.key);
  await done();
})();
