const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab', 'suggestTab'], cart: [0, 1, 2] });
  const MID = 195;
  // centro orizzontale del primo elemento visibile che corrisponde al selettore
  const cx = sel => p.evaluate(sel => { const e = [...document.querySelectorAll(sel)].find(x => x.offsetParent !== null); if (!e) return null; const r = e.getBoundingClientRect(); return Math.round(r.left + r.width / 2); }, sel);
  const side = async sel => { const x = await cx(sel); return x == null ? 'assente' : x > MID ? 'destra' : 'sinistra'; };
  const where = async () => {
    const o = {};
    await p.evaluate(() => { if (shop.on) endShopMode(); closeModal('addM'); goToTab('list'); }); await p.waitForTimeout(150);
    o.spunta = await side('#lC .li .ck'); o.quantita = await side('#lC .li .qc'); o.menu = await side('#lC .li .li-more'); o.aggiungi = await side('.dock-add'); o.inizia = await side('.dock-go');
    await p.evaluate(() => startShopMode()); await p.waitForTimeout(200);
    o.preso = await side('.sb-take'); o.nonce = await side('.sb-skip'); o.spuntaSpesa = await side('#lC .li .ck'); o.termina = await side('.shop-top button:last-of-type');
    await p.evaluate(() => { endShopMode(); goToTab('catalog'); }); await p.waitForTimeout(150);
    o.catPiu = await side('#pL .pc .qb.a'); o.matita = await side('#pL .pc .eb'); o.nuovo = await side('.cnt .abtn');
    await p.evaluate(() => goToTab('pantry')); await p.waitForTimeout(150);
    o.dispPiu = await side('#paC .pc .qb.a');
    await p.evaluate(() => goToTab('map')); await p.waitForTimeout(250);
    o.mappa = await side('.ms-take');
    await p.evaluate(() => goToTab('suggest')); await p.waitForTimeout(150);
    o.suggerito = await side('#suC .sug-add');
    await p.evaluate(() => { goToTab('list'); showQuickAdd(); }); await p.waitForTimeout(200);
    o.rapidaPiu = await side('.qadd-row .qadd-pl'); o.microfono = await side('.qadd-in .mic-btn');
    await p.evaluate(() => { closeQuickAdd(); showSettings(); }); await p.waitForTimeout(150);
    o.chiudi = await side('.ss-close');
    await p.evaluate(() => hideSettings());
    return o;
  };
  ok('di default la mano è la destra', await p.evaluate(() => hand === 'right' && document.documentElement.dataset.hand === 'right'));
  const R = await where();
  const main = ['spunta', 'aggiungi', 'preso', 'spuntaSpesa', 'catPiu', 'dispPiu', 'mappa', 'suggerito', 'rapidaPiu', 'microfono', 'chiudi', 'nuovo'];
  const sec = ['quantita', 'menu', 'inizia', 'nonce', 'matita'];
  ok('mano destra: tutti i comandi principali sono a destra', main.every(k => R[k] === 'destra'), R);
  ok('mano destra: i comandi secondari sono a sinistra', sec.every(k => R[k] === 'sinistra'), sec.map(k => k + ':' + R[k]));
  // cambio dalle Impostazioni
  await p.evaluate(() => showSettings()); await p.tap('#handSeg [data-v=left]'); await p.waitForTimeout(150);
  ok('scelta "Sinistra" dalle Impostazioni, con conferma', await p.evaluate(() => hand === 'left' && localStorage.hand === 'left' && document.querySelector('#handSeg .on').dataset.v === 'left' && tt.textContent.includes('sinistra')));
  await p.evaluate(() => hideSettings());
  const L = await where();
  ok('mano sinistra: tutti i comandi principali sono a sinistra', main.every(k => L[k] === 'sinistra'), L);
  ok('mano sinistra: i comandi secondari sono a destra', sec.every(k => L[k] === 'destra'), sec.map(k => k + ':' + L[k]));
  // niente si rompe: righe intere, nessuno scorrimento orizzontale, bersagli invariati
  await p.evaluate(() => goToTab('list')); await p.waitForTimeout(150);
  ok('nessuno scorrimento orizzontale e spunta sempre da 44 px', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 && document.querySelector('#lC .ck').getBoundingClientRect().width >= 44));
  await p.reload(); await p.waitForTimeout(600);
  ok('la scelta resta dopo la ricarica', await p.evaluate(() => hand === 'left' && document.documentElement.dataset.hand === 'left'));
  ok('la mano entra nel backup', await p.evaluate(() => buildBackup().device.hand === 'left'));
  // la spunta funziona da entrambi i lati
  await p.tap('#lC .li .ck'); await p.waitForTimeout(600);
  await p.evaluate(() => setHand('right')); await p.waitForTimeout(150);
  await p.tap('#lC .li .ck'); await p.waitForTimeout(600);
  ok('la spunta funziona con entrambe le mani', await p.evaluate(() => Object.keys(cart).length === 1));
  await done();
})();
