const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [0, 2] });
  ok('zoom del browser sbloccato', await p.evaluate(() => !document.querySelector('meta[name=viewport]').content.includes('user-scalable')));
  ok('tema chiaro di default con sistema chiaro', await p.evaluate(() => document.documentElement.dataset.scheme === 'light'));
  await p.evaluate(() => goToTab('catalog')); await p.waitForTimeout(200);
  // Catalogo
  const rows = await p.evaluate(() => [...document.querySelectorAll('#pL .pc')].map(r => ({ n: r.querySelector('.pn').textContent, minus: !!r.querySelector('.qb.r'), qv: r.querySelector('.qv')?.textContent || '' })));
  const birra = rows.find(r => r.n === 'Birra Moretti'), bisc = rows.find(r => r.n === 'Biscotti');
  ok('Catalogo: prodotto in lista mostra "6 in lista"', birra.minus && birra.qv === '6in lista', birra);
  ok('Catalogo: prodotto non in lista mostra solo +', !bisc.minus && bisc.qv === '', bisc);
  await p.tap('#pL .pc:nth-of-type(2) .qb.a'); await p.waitForTimeout(200);
  ok('+ dal Catalogo aggiunge e mostra la quantità', await p.evaluate(() => document.querySelector('#pL .pc:nth-of-type(2) .qv')?.textContent === '1in lista'));
  const eb = await p.evaluate(() => { const e = document.querySelector('.eb'), r = e.getBoundingClientRect(); return { w: Math.round(r.width), op: getComputedStyle(e).opacity, label: e.getAttribute('aria-label') }; });
  ok('matita visibile, 36 px, con etichetta', eb.w >= 36 && eb.op === '1' && /^Modifica /.test(eb.label), eb);
  // etichette
  const un = await p.evaluate(() => { goToTab('list'); return [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.textContent.trim().match(/[A-Za-zÀ-ú]{2,}/) && !b.getAttribute('aria-label')).map(b => b.className + ':' + b.textContent.trim()); });
  ok('nessun pulsante solo-icona senza etichetta (Lista)', un.length === 0, un);
  ok('pannelli marcati come dialoghi, toast annunciato', await p.evaluate(() => document.querySelectorAll('.mo[role=dialog]').length >= 8 && tt.getAttribute('aria-live') === 'polite'));
  // Aspetto
  await p.evaluate(() => showSettings()); await p.waitForTimeout(200);
  await p.tap('#schemeSeg [data-v=dark]');
  ok('tema scuro scelto a mano', await p.evaluate(() => document.documentElement.dataset.scheme === 'dark' && localStorage.scheme === 'dark'));
  await p.tap('#textSeg [data-v="1.3"]'); await p.waitForTimeout(200);
  ok('testo molto grande', await p.evaluate(() => document.documentElement.style.zoom === '1.3' && localStorage.txt === '1.3'));
  await p.reload(); await p.waitForTimeout(600);
  ok('preferenze conservate dopo la ricarica', await p.evaluate(() => document.documentElement.dataset.scheme === 'dark' && document.documentElement.style.zoom === '1.3'));
  await p.evaluate(() => goToTab('list')); await p.waitForTimeout(400);
  const fit = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, tabBottom: Math.round(document.querySelector('.tab-bar').getBoundingClientRect().bottom), ih: innerHeight }));
  ok('testo grande: nessuno scorrimento orizzontale', fit.sw <= fit.cw + 1, fit);
  await p.evaluate(() => startShopMode()); await p.waitForTimeout(400);
  await done();
})();
