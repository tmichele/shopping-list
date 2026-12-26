// Cambiando tab non si eredita lo scorrimento della pagina lasciata:
// da una Lista lunga scorsa fino in fondo, la Mappa si apre dall'inizio.
const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] });
  await p.evaluate(() => {
    // lista lunga: 40 prodotti in più
    for (let i = 0; i < 40; i++) { const id = 'x' + i; products.push({ id, n: 'Prodotto ' + i, a: String(1 + i % 8), a0: String(1 + i % 8), c: 'Varie', pr: 1, no: '', se: '', se0: '' }); cart[id] = { qty: 1 }; }
    saveLocal(); mapTab = true; applyMapTab(); goToTab('list');
  });
  await p.waitForTimeout(300);
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(150);
  const bottom = await p.evaluate(() => window.scrollY);
  ok('la Lista è lunga e si è scorsi fino in fondo', bottom > 1500, bottom);
  await p.tap('#tMa'); await p.waitForTimeout(400);
  const m = await p.evaluate(() => ({ y: window.scrollY, top: document.querySelector('#maP svg').getBoundingClientRect().top, tab: currentTab }));
  ok('aprendo la Mappa si parte dall\'inizio: la piantina è in vista', m.tab === 'map' && m.y === 0 && m.top > 0 && m.top < 400, m);
  await p.tap('#t2'); await p.waitForTimeout(300);
  ok('tornando alla Lista si ritrova il punto in cui si era', Math.abs(await p.evaluate(() => window.scrollY) - bottom) < 5, await p.evaluate(() => window.scrollY));
  await p.evaluate(() => { toggleSuggestTab(true); }); await p.tap('#t4'); await p.waitForTimeout(300);
  ok('anche Suggeriti si apre dall\'inizio', await p.evaluate(() => window.scrollY === 0 && currentTab === 'suggest'));
  await p.tap('#t1'); await p.waitForTimeout(300);
  ok('il Catalogo, mai aperto prima, parte dall\'inizio', await p.evaluate(() => window.scrollY === 0));
  await p.evaluate(() => window.scrollTo(0, 60)); await p.waitForTimeout(100);
  await p.tap('#t2'); await p.waitForTimeout(250); await p.tap('#t1'); await p.waitForTimeout(250);
  ok('ogni elenco ricorda la propria posizione', await p.evaluate(() => Math.abs(window.scrollY - 60) < 5), await p.evaluate(() => [window.scrollY, JSON.stringify(tabScroll), document.documentElement.scrollHeight]));
  // ridisegnare la stessa pagina non sposta lo scorrimento
  await p.tap('#t2'); await p.waitForTimeout(250);
  const y0 = await p.evaluate(() => window.scrollY);
  await p.evaluate(() => { goToTab('list'); }); await p.waitForTimeout(150);
  ok('restando sulla stessa pagina lo scorrimento non cambia', await p.evaluate(y => Math.abs(window.scrollY - y) < 2, y0));
  // dalle Impostazioni a un tab: dall'inizio... della posizione salvata, non di quella delle Impostazioni
  await p.evaluate(() => { showSettings(); window.scrollTo(0, 900); }); await p.waitForTimeout(150);
  await p.tap('#tMa'); await p.waitForTimeout(300);
  ok('dalle Impostazioni scorse alla Mappa: sempre dall\'inizio', await p.evaluate(() => window.scrollY === 0 && currentTab === 'map'));
  await done();
})();
