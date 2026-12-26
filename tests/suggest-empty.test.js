// Suggeriti senza suggerimenti non è un vicolo cieco: dice a che punto si è
// e porta alla Lista.
const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  const view = () => p.evaluate(() => ({ t: (document.querySelector('#suC .et') || {}).textContent || '', x: (document.querySelector('#suC .es-x') || {}).textContent || '', btn: [...document.querySelectorAll('#suC .es button')].map(b => b.textContent), fits: document.documentElement.scrollWidth <= innerWidth }));
  await p.evaluate(() => { toggleSuggestTab(true); window.__h = JSON.parse(JSON.stringify(history)); history = []; goToTab('suggest'); }); await p.waitForTimeout(250);
  let v = await view();
  ok('nessuna spesa: spiega che servono due acquisti dello stesso prodotto e dice a che punto sei', v.t === 'Ancora nessun suggerimento' && v.x.includes('almeno due volte') && v.x.includes('finora: 0') && v.fits, v);
  ok('c\'è un pulsante verso la Lista', v.btn.length === 1 && v.btn[0].includes('Vai alla Lista'), v.btn);
  await p.evaluate(() => { history = [window.__h[0]]; repCache = { key: '', at: 0, data: null }; renderSuggestions(); }); await p.waitForTimeout(150);
  v = await view();
  ok('una spesa fatta: "Ci siamo quasi", con il conteggio', v.t === 'Ci siamo quasi' && v.x.includes('1 spesa') && v.x.includes('seconda volta') && v.btn.length === 1, v);
  // storico completo ma tutto appena comprato: niente da riacquistare, però si sa cosa arriva
  await p.evaluate(() => { const h = JSON.parse(JSON.stringify(window.__h)); const d = Date.now() - 3600000 - h[h.length - 1].ts; h.forEach(t => { t.ts += d; }); history = h; repCache = { key: '', at: 0, data: null }; renderSuggestions(); }); await p.waitForTimeout(150);
  v = await view();
  ok('tutto appena comprato: "Per ora non manca nulla", quanti prodotti segue e qual è il prossimo', v.t === 'Per ora non manca nulla' && /Sto seguendo \d+ prodott/.test(v.x) && /Il prossimo: .+, tra circa \d+ giorn/.test(v.x) && v.btn.length === 1 && v.fits, v);
  await p.tap('#suC .es button'); await p.waitForTimeout(250);
  ok('il pulsante porta alla Lista', await p.evaluate(() => currentTab === 'list'));
  // con suggerimenti veri la pagina resta quella di prima
  await p.evaluate(() => { history = window.__h; repCache = { key: '', at: 0, data: null }; goToTab('suggest'); }); await p.waitForTimeout(250);
  ok('con prodotti da riacquistare: elenco normale, nessuna pagina vuota', await p.evaluate(() => !document.querySelector('#suC .es') && !!document.querySelector('#suC .shop-start')));
  await done();
})();
