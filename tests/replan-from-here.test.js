// Spesa in corso: prendendo un prodotto che non è la prossima tappa, il resto
// del giro si ricalcola partendo da dove ci si trova.
const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [] });
  await p.evaluate(() => {
    // corsie 1, 3, 5, 7, 9 in fila da Est (ingresso) a Ovest
    localStorage.setItem('aFree', JSON.stringify({ w: 360, h: 240, shapes: [1, 3, 5, 7, 9].map((n, i) => ({ n, x: 300 - i * 62, y: 60, w: 28, h: 120 })) }));
    localStorage.setItem('aMode', 'free'); loadAisleLayout();
    products = [1, 3, 5, 7, 9].map(n => ({ id: 'a' + n, n: 'Prodotto ' + n, a: String(n), a0: String(n), c: 'Varie', pr: 1, no: '', se: 'C', se0: 'C' }));
    cart = {}; products.forEach(x => { cart[x.id] = { qty: 1 }; });
    saveLocal(); clearFreeTourPin(); mapTab = true; applyMapTab(); goToTab('list'); startShopMode();
  });
  await p.waitForTimeout(350);
  const order = () => p.evaluate(() => getFreeRoute().order.map(o => o.key).join(''));
  const rows = () => p.evaluate(() => [...document.querySelectorAll('#lC .li')].map(r => r.dataset.id.slice(1)).join(''));
  const take = id => p.evaluate(id => completeItem(id, null), id).then(() => p.waitForTimeout(500));
  ok('giro iniziale dall\'ingresso: 1, 3, 5, 7, 9', await order() === '13579' && await rows() === '13579', [await order(), await rows()]);

  // in ordine: prendo la prossima tappa → nessun ricalcolo
  await take('a1');
  ok('prodotto in testa: il resto resta com\'era, nessun avviso di ricalcolo', await order() === '3579' && await p.evaluate(() => !tt.textContent.includes('ricalcolato')), await order());

  // fuori ordine: prendo quello in fondo (corsia 9) mentre la prossima sarebbe la 3
  await take('a9');
  const o2 = await order();
  ok('prodotto fuori ordine: il giro riparte dalla corsia 9 → 7, 5, 3 (verso l\'uscita)', o2 === '753', o2);
  ok('la Lista segue subito il nuovo ordine e il "prossimo" è il più vicino', await rows() === '753' && await p.evaluate(() => shopBar.textContent.includes('Prodotto 7')), await rows());
  ok('l\'avviso dice che il percorso è stato ricalcolato da qui, e resta "Annulla"', await p.evaluate(() => tt.textContent.includes('ricalcolato da qui') && !!tt.querySelector('button')));
  const r = await p.evaluate(() => { const q = getFreeRoute(); return { here: q.here, first: q.polyPts[0], fromHere: q.fromHere }; });
  ok('il tracciato parte dal "sei qui" nella corsia 9', r.here && Math.abs(r.first[0] - (300 - 4 * 62 + 14)) <= 4, r);

  // da qui in poi l'ordine è di nuovo stabile
  await take('a7');
  ok('proseguendo in ordine non si rimescola più', await order() === '53' && await p.evaluate(() => !tt.textContent.includes('ricalcolato')), await order());
  // dalla Mappa vale lo stesso
  await p.evaluate(() => goToTab('map')); await p.waitForTimeout(300);
  await p.evaluate(() => { const b = document.querySelector('#maP .ms-item[data-id="a3"] .ms-take'); mapTake('a3', b); }); await p.waitForTimeout(500);
  ok('anche spuntando dalla Mappa un prodotto fuori ordine il giro riparte da lì', await order() === '5' && await p.evaluate(() => shop.at.key === '3'));

  // fuori dalla modalità spesa l'ordine resta fermo come prima
  await p.evaluate(() => { endShopMode(); cart = {}; products.forEach(x => { cart[x.id] = { qty: 1 }; }); saveLocal(); clearFreeTourPin(); goToTab('list'); }); await p.waitForTimeout(300);
  await take('a9');
  ok('senza "Spesa in corso" spuntare un prodotto non riordina la Lista', await order() === '1357' && await rows() === '1357', await order());
  await done();
})();
