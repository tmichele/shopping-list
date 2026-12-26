// Nessun cambiamento anonimo: ogni voce della Lista ricorda chi l'ha messa, il
// riordino automatico si vede e si annulla, e ciò che aggiungono gli altri viene annunciato.
const { open } = require('./lib');
const mock = () => {
  const tree = { lists: { demo: {} } };
  const subs = [];
  const get = path => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const put = (path, val) => { const ks = path.split('/'), last = ks.pop(); let o = tree; ks.forEach(k => { o = o[k] = o[k] || {}; }); if (val === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val)); subs.slice().forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) { const v = get(s.path); s.cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); } }); };
  const ref = path => ({
    on: (ev, cb) => { subs.push({ path, cb }); const v = get(path); cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); },
    once: () => Promise.resolve({ val: () => { const v = get(path); return v === undefined ? null : v; } }),
    set: v => { put(path, v); return Promise.resolve(); },
    update: v => { Object.entries(v).forEach(([k, x]) => put(path + '/' + k, x)); return Promise.resolve(); },
    remove: () => { put(path, undefined); return Promise.resolve(); },
    onDisconnect: () => ({ remove: () => { } })
  });
  window.__put = put; window.__get = get;
  return { ref };
};
(async () => {
  // ---------- modalità locale ----------
  let { p, ok, done } = await open({ cart: [] });
  await p.evaluate(() => { goToTab('list'); addToCart('p0'); addToCart('p0'); }); await p.waitForTimeout(200);
  const l = await p.evaluate(() => ({ c: cart.p0, row: document.querySelector('#lC .li').textContent }));
  ok('ogni voce ricorda chi l\'ha messa, e la quantità si aggiorna senza perderlo', l.c.qty === 2 && l.c.by === 'Michele' && !l.c.au, l.c);
  ok('lista non condivisa: in riga nessun "da chi" superfluo', !l.row.includes('👤'), l.row);
  // riordino automatico: si vede e si annulla
  await p.evaluate(() => { thresholdsEnabled = true; const x = products.find(q => q.id === 'p5'); x.th = 2; pantry.p5 = { qty: 0, lastModified: Date.now() - 1000 }; checkThreshold('p5'); render(); }); await p.waitForTimeout(250);
  const a = await p.evaluate(() => ({ c: cart.p5, toast: tt.textContent, undo: !!tt.querySelector('button'), row: [...document.querySelectorAll('#lC .li')].map(r => r.textContent).find(t => t.includes(products.find(q => q.id === 'p5').n)) || '' }));
  ok('prodotto sotto soglia: aggiunto, segnato come automatico, con avviso e "Annulla"', a.c && a.c.au === 1 && a.toast.includes('sotto soglia') && a.undo, a);
  ok('in riga si legge "sotto soglia"', a.row.includes('sotto soglia'), a.row);
  const tb = await p.evaluate(() => { const b = tt.querySelector('button').getBoundingClientRect(), t = tt.getBoundingClientRect(); return { in: b.left >= t.left && b.right <= t.right + 1 && b.right <= innerWidth && b.width > 40, w: t.right <= innerWidth && t.left >= 0 }; });
  ok('avviso con testo lungo: il pulsante "Annulla" resta visibile dentro lo schermo', tb.in && tb.w, tb);
  await p.tap('#tt button'); await p.waitForTimeout(250);
  ok('"Annulla" lo toglie dalla Lista', await p.evaluate(() => !cart.p5));
  await p.evaluate(() => { checkAllThresholds(); checkThreshold('p5'); }); await p.waitForTimeout(150);
  ok('dopo "Annulla" non viene riproposto subito', await p.evaluate(() => !cart.p5 && thSkipped('p5')));
  await p.evaluate(() => { adjustPantry('p5', 1); }); await p.waitForTimeout(200);
  ok('quando la giacenza cambia di nuovo (ancora sotto soglia) torna in Lista', await p.evaluate(() => !!cart.p5 && cart.p5.au === 1));
  await p.evaluate(() => { removeFromCart('p5'); checkAllThresholds(); }); await p.waitForTimeout(150);
  ok('tolto a mano dalla Lista: non rientra da solo', await p.evaluate(() => !cart.p5));
  await done();

  // ---------- lista condivisa (database simulato) ----------
  ({ p, ok, done } = await open({ cart: [] }));
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  await p.evaluate(() => {
    window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) };
    const m = window.__mk();
    const pr = {}; products.forEach(x => { pr[x.id] = { n: x.n, a: x.a0 || x.a || '', c: x.c, pr: x.pr, no: '', th: 2 }; });
    window.__put('lists/demo/products', pr);
    window.__put('lists/demo/meta', { createdBy: 'me' });
    window.__put('lists/demo/users', { me: { name: 'Michele' }, u2: { name: 'Anna' } });
    window.__put('lists/demo/cart', { p1: { qty: 1, by: 'Anna' }, p2: { qty: 1 } });
    applyListPref('thEnabled', false);
    cart = {}; pantry = {}; db = m; listId = 'demo'; listenFirebase(); goToTab('list');
  });
  await p.waitForTimeout(300);
  const rows = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#lC .li')].map(r => [r.dataset.id, r.textContent])));
  let r = await rows();
  ok('lista condivisa: sulla voce di un altro si legge chi l\'ha aggiunta; sulle voci vecchie niente', r.p1.includes('👤 Anna') && !r.p2.includes('👤'), r);
  ok('all\'apertura nessun annuncio per ciò che c\'era già', await p.evaluate(() => !tt.classList.contains('v') || !tt.textContent.includes('aggiunto')));
  await p.evaluate(() => { addToCart('p3'); }); await p.waitForTimeout(200);
  r = await rows();
  ok('le mie aggiunte: firmate sul database, ma senza etichetta né annuncio per me', await p.evaluate(() => window.__get('lists/demo/cart/p3').by === 'Michele') && !r.p3.includes('👤') && await p.evaluate(() => !tt.textContent.includes('ha aggiunto')), r.p3);
  await p.evaluate(() => window.__put('lists/demo/cart/p4', { qty: 1, by: 'Anna' })); await p.waitForTimeout(200);
  ok('un altro aggiunge un prodotto: viene annunciato con il suo nome', await p.evaluate(() => tt.classList.contains('v') && tt.textContent.includes('Anna ha aggiunto') && tt.textContent.includes(products.find(x => x.id === 'p4').n)));
  // il riordino automatico di un altro dispositivo: annunciato e annullabile da qui
  await p.evaluate(() => window.__put('lists/demo/cart', Object.assign({}, window.__get('lists/demo/cart'), { p6: { qty: 1, by: 'Anna', au: 1 }, p7: { qty: 1, by: 'Anna', au: 1 }, p8: { qty: 1, by: 'Anna', au: 1 } }))); await p.waitForTimeout(200);
  ok('riordino automatico da un altro dispositivo: "3 prodotti aggiunti in automatico" con Annulla', await p.evaluate(() => tt.textContent.includes('3 prodotti aggiunti') && tt.textContent.includes('automatico') && !!tt.querySelector('button')));
  await p.tap('#tt button'); await p.waitForTimeout(250);
  const u = await p.evaluate(() => ({ cart: Object.keys(window.__get('lists/demo/cart')).sort(), skip: Object.keys(window.__get('lists/demo/thSkip') || {}).sort() }));
  ok('"Annulla" li toglie per tutti e ricorda di non riproporli', u.cart.join() === 'p1,p2,p3,p4' && u.skip.join() === 'p6,p7,p8', u);
  // soglie attive: il riordino rispetta i rifiuti condivisi
  await p.evaluate(() => { applyListPref('thEnabled', true); checkAllThresholds(); }); await p.waitForTimeout(250);
  const s = await p.evaluate(() => ({ cart: Object.keys(window.__get('lists/demo/cart')).sort(), toast: tt.textContent }));
  ok('soglie attive: entrano i prodotti sotto soglia, tranne quelli appena rifiutati, con avviso e conteggio', !s.cart.includes('p6') && !s.cart.includes('p7') && s.cart.includes('p0') && s.cart.includes('p9') && /\d+ prodotti aggiunti/.test(s.toast), s);
  await done();
})();
