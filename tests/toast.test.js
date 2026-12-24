const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  await p.evaluate(() => { goToTab('list'); startShopMode(); }); await p.waitForTimeout(500);
  ok('toast nascosto invisibile in modalità spesa', await p.evaluate(() => getComputedStyle(tt).opacity === '0'));
  await p.tap('.sb-take'); await p.waitForTimeout(800);
  ok('toast visibile dopo "Preso", con Annulla toccabile', await p.evaluate(() => getComputedStyle(tt).opacity === '1' && !!document.querySelector('.toast-act')));
  await p.tap('.toast-act'); await p.waitForTimeout(500);
  ok('Annulla ripristina', await p.evaluate(() => shop.done === 0 && Object.keys(cart).length === 4));
  await done();
})();
