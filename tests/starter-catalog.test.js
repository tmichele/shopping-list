// Una lista nuova non parte più con centinaia di prodotti personali:
// si sceglie tra un catalogo di esempio breve e uno vuoto.
const { open } = require('./lib');
(async () => {
  let { p, ok, done } = await open({ fresh: true });
  await p.waitForTimeout(300);
  const a = await p.evaluate(() => ({ vis: getComputedStyle(aCatBox).display !== 'none', on: [...document.querySelectorAll('#aCat button.on')].map(b => b.dataset.v), hint: aCatH.textContent, n: DF.length, aisles: DF.filter(x => x.a).length, fits: aB.getBoundingClientRect().bottom <= innerHeight }));
  ok('creazione: si sceglie il catalogo di partenza, di default quello di esempio', a.vis && a.on.join() === 'sample' && a.hint.includes(String(a.n)) && a.fits, a);
  ok('il catalogo di esempio è breve e senza corsie di un negozio specifico', a.n >= 15 && a.n <= 40 && a.aisles === 0, a);
  await p.fill('#aN', 'Anna'); await p.fill('#aP', 'prova1'); await p.tap('#aB'); await p.waitForTimeout(500);
  ok('con "Di esempio" la lista nasce con i prodotti di esempio', await p.evaluate(() => products.length === DF.length && products.some(x => x.n === 'Latte') && !products.some(x => /Michele|Tassoni/.test(x.n))));
  await done();

  ({ p, ok, done } = await open({ fresh: true }));
  await p.waitForTimeout(300);
  await p.tap('#aCat button[data-v="empty"]');
  ok('scegliendo "Vuoto" la spiegazione cambia', await p.evaluate(() => aCatH.textContent.includes('Nessun prodotto') && document.querySelector('#aCat button.on').dataset.v === 'empty'));
  await p.fill('#aN', 'Anna'); await p.fill('#aP', 'prova1'); await p.tap('#aB'); await p.waitForTimeout(500);
  ok('con "Vuoto" la lista nasce senza prodotti', await p.evaluate(() => products.length === 0 && localStorage.getItem('lPr') === '{}'));
  await p.evaluate(() => { endOnboarding(); goToTab('catalog'); }); await p.waitForTimeout(300);
  ok('catalogo vuoto: la pagina invita a creare il primo prodotto', await p.evaluate(() => /prodott/i.test(cP.textContent) && !!document.querySelector('#cP button')));
  await done();

  // entrando in una lista esistente la scelta non c'è
  ({ p, ok, done } = await open({ fresh: true }));
  await p.evaluate(() => { toggleAuthMode(); }); await p.waitForTimeout(150);
  ok('accesso a una lista esistente: nessuna scelta del catalogo', await p.evaluate(() => getComputedStyle(aCatBox).display === 'none'));
  await done();
})();
