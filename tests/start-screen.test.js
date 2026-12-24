const { open } = require('./lib');
(async () => {
  let { p, ok, done } = await open();
  ok('utente esistente: si apre sulla Lista con i prodotti', await p.evaluate(() => currentTab === 'list' && lP.classList.contains('active') && !cP.classList.contains('active') && t2.classList.contains('active') && !t1.classList.contains('active') && document.body.dataset.theme === 'list' && document.querySelectorAll('#lC .li').length === 4));
  ok('pulsante ＋ subito disponibile', await p.evaluate(() => getComputedStyle(addFab).display !== 'none'));
  await p.evaluate(() => { toggleMapTab(true); goToTab('map'); toggleMapTab(false); });
  ok('tab nascosto mentre è attivo: si torna alla Lista', await p.evaluate(() => currentTab === 'list'));
  await p.evaluate(() => goToTab('catalog'));
  ok('il Catalogo resta raggiungibile', await p.evaluate(() => cP.classList.contains('active') && document.querySelectorAll('#pL .pc').length === 10));
  await p.evaluate(() => { goToTab('list'); startShopMode(); }); await p.reload(); await p.waitForTimeout(600);
  ok('con una spesa in corso si riapre sulla Lista in modalità spesa', await p.evaluate(() => currentTab === 'list' && shop.on && getComputedStyle(shopBar).display === 'block'));
  await done();
})();
