const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'], cart: [0, 1, 2, 3] });   // corsie 3, 1, 5, 7
  await p.evaluate(() => startShopMode()); await p.waitForTimeout(300);
  ok('in modalità spesa la ricerca è nascosta', await p.evaluate(() => getComputedStyle(document.querySelector('#lP .sbox-wrap')).display === 'none'));
  const first = await p.evaluate(() => document.querySelector('#shopBar .sb-n').textContent);
  ok('la barra ha "Non c\'è" e "Preso"', await p.evaluate(() => !!document.querySelector('.sb-skip') && !!document.querySelector('.sb-take')));
  await p.tap('.sb-skip'); await p.waitForTimeout(300);
  const s1 = await p.evaluate(() => ({ next: document.querySelector('#shopBar .sb-n').textContent, t: document.querySelector('#shopBar .sb-t').textContent, lastGroup: [...document.querySelectorAll('#lC .ah')].pop().textContent, lastRow: [...document.querySelectorAll('#lC .lnm')].pop().textContent, cart: Object.keys(cart).length, done: shop.done }));
  ok('"Non c\'è": si passa al prodotto dopo, niente acquisto registrato', s1.next !== first && s1.done === 0 && s1.cart === 4, s1);
  ok('il prodotto rimandato va in fondo, nel gruppo "Non trovati"', s1.lastGroup.includes('Non trovati') && s1.lastRow === first && s1.t.includes('1 non trovato'), s1);
  ok('il rimandato esce dal percorso sulla Mappa', await p.evaluate(first => { goToTab('map'); const t = [...document.querySelectorAll('.map-step')].map(e => e.textContent).join('|'); goToTab('list'); return !t.includes(first); }, first));
  await p.tap('.toast-act'); await p.waitForTimeout(300);
  ok('Annulla lo rimette al suo posto', await p.evaluate(first => document.querySelector('#shopBar .sb-n').textContent === first && ![...document.querySelectorAll('#lC .ah')].pop().textContent.includes('Non trovati') && shop.skip.length === 0, first));
  // rimando dal menu della riga, poi finisco il giro
  await p.evaluate(() => { const id = document.querySelector('#lC .li').dataset.id; showRowMenu(id); }); await p.waitForTimeout(200);
  ok('il menu della riga offre "Non c\'è" in modalità spesa', await p.evaluate(() => getComputedStyle(rowSkip).display === 'block'));
  await p.tap('#rowSkip'); await p.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(600);
  ok('i rimandati restano tali dopo la ricarica', await p.evaluate(() => shop.skip.length === 1 && [...document.querySelectorAll('#lC .ah')].pop().textContent.includes('Non trovati')));
  for (let i = 0; i < 3; i++) { await p.tap('.sb-take'); await p.waitForTimeout(650); }
  const s2 = await p.evaluate(() => ({ bar: shopBar.textContent, shown: getComputedStyle(shopBar).display, rows: document.querySelectorAll('#lC .li').length, skipBtn: !!document.querySelector('.sb-skip') }));
  ok('giro finito con un rimandato: la barra lo dice e propone di terminare', s2.shown === 'block' && s2.bar.includes('Giro finito') && s2.bar.includes('1 prodotto non trovato') && s2.rows === 1 && !s2.skipBtn, s2);
  // lo trovo all'ultimo: toccarlo lo prende
  await p.tap('#lC .li .lnm'); await p.waitForTimeout(700);
  ok('toccare un rimandato lo prende comunque', await p.evaluate(() => shop.done === 4 && Object.keys(cart).length === 0 && document.querySelector('#lC .et').textContent === 'Spesa completata!'));
  // terminare con un rimandato lo lascia in Lista
  await p.evaluate(() => { endShopMode(); cart.p0 = { qty: 1 }; cart.p1 = { qty: 1 }; saveLocal(); render(); startShopMode(); shopSkip('p0'); shopTake('p1'); }); await p.waitForTimeout(800);
  await p.tap('#shopBar .sb-take'); await p.waitForTimeout(300);
  ok('"Termina spesa": il non trovato resta in Lista per la prossima volta', await p.evaluate(() => !shop.on && !!cart.p0 && Object.keys(cart).length === 1 && !document.querySelector('#lC .ah').textContent.includes('Non trovati')));
  await done();
})();
