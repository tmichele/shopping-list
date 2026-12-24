const { open } = require('./lib');
const mock = () => {
  const tree = { lists: { demo: { products: {}, cart: {}, users: { me: { name: 'Michele' } } } } };
  const subs = [];
  const get = path => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const put = (path, val) => { const ks = path.split('/'), last = ks.pop(); let o = tree; ks.forEach(k => { o = o[k] = o[k] || {}; }); if (val === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val)); subs.forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) s.cb({ val: () => { const v = get(s.path); return v === undefined ? null : JSON.parse(JSON.stringify(v)); } }); }); };
  const ref = path => ({
    on: (ev, cb) => { subs.push({ path, cb }); const v = get(path); cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); },
    once: () => Promise.resolve({ val: () => get(path) }),
    set: v => { if (JSON.stringify(v) === undefined || JSON.stringify(v).includes('undefined')) throw new Error('undefined in set'); Object.values(v && typeof v === 'object' ? v : {}).forEach(x => { if (x === undefined) throw new Error('set con valore undefined: ' + path); }); put(path, v); return Promise.resolve(); },
    update: v => { Object.entries(v).forEach(([k, x]) => put(path + '/' + k, x)); return Promise.resolve(); },
    remove: () => { put(path, undefined); return Promise.resolve(); },
    push: v => { put(path + '/k' + Date.now(), v); return Promise.resolve(); },
    onDisconnect: () => ({ remove: () => { } })
  });
  window.__put = put; window.__get = get;
  return { ref };
};
(async () => {
  const { p, ok, done } = await open({ cart: [0, 1] });
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  await p.evaluate(() => {
    window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) };
    const m = window.__mk();
    const pr = {}; products.forEach(x => { pr[x.id] = { n: x.n, a: x.a, c: x.c, pr: x.pr, no: '', se: x.se || '', ph: '', th: 0 }; });
    window.__put('lists/demo/products', pr); window.__put('lists/demo/cart', JSON.parse(JSON.stringify(cart)));
    db = m; listId = 'demo'; listenFirebase(); goToTab('list');
  });
  await p.waitForTimeout(200);
  p.once('dialog', d => d.accept('Esselunga'));
  await p.evaluate(() => addStore()); await p.waitForTimeout(200);
  const sid = await p.evaluate(() => curStore);
  ok('negozio scritto nell\'elenco condiviso', await p.evaluate(sid => window.__get('lists/demo/stores/' + sid).name === 'Esselunga', sid));
  await p.evaluate(() => { showQuickAisle('p0'); qaA.value = '12'; qaSe.value = 'F'; saveQuickAisle(); }); await p.waitForTimeout(200);
  const t0 = await p.evaluate(() => window.__get('lists/demo/products/p0'));
  ok('cambio corsia: su Firebase la base resta 3/C, la differenza va in st', t0.a === '3' && t0.se === 'C' && t0.st[sid].a === '12' && t0.st[sid].se === 'F' && t0.n === 'Latte intero', t0);
  ok('in memoria vedo la corsia del negozio attivo', await p.evaluate(() => products.find(x => x.id === 'p0').a === '12'));
  await p.evaluate(() => { showProductForm('p1'); fA.value = '20'; fP.value = '2.5'; saveProduct(); }); await p.waitForTimeout(200);
  const t1 = await p.evaluate(() => window.__get('lists/demo/products/p1'));
  ok('form prodotto: base 1/I intatta, st con 20, prezzo aggiornato', t1.a === '1' && t1.se === 'I' && t1.st[sid].a === '20' && t1.pr === 2.5, t1);
  // un altro dispositivo, sul negozio principale, cambia la corsia base del latte
  await p.evaluate(() => window.__put('lists/demo/products/p0/a', '9')); await p.waitForTimeout(200);
  ok('modifica altrui sul principale non cambia la mia corsia in Esselunga', await p.evaluate(() => { const x = products.find(q => q.id === 'p0'); return x.a === '12' && x.a0 === '9'; }));
  await p.evaluate(() => setCurStore('main')); await p.waitForTimeout(200);
  ok('tornando al principale vedo la corsia aggiornata dall\'altro', await p.evaluate(() => products.find(x => x.id === 'p0').a === '9'));
  // nuovo prodotto creato nel negozio principale: nessun campo undefined
  await p.evaluate(() => { showProductForm(); fN.value = 'Tonno'; fA.value = '6'; fC.value = 'Dispensa'; saveProduct(); }); await p.waitForTimeout(200);
  ok('nuovo prodotto salvato senza differenze per negozio', await p.evaluate(() => { const v = Object.values(window.__get('lists/demo/products')).find(x => x.n === 'Tonno'); return v && v.a === '6' && !('st' in v); }));
  // il negozio viene eliminato da un altro dispositivo mentre è attivo qui
  await p.evaluate(sid => setCurStore(sid), sid); await p.waitForTimeout(100);
  await p.evaluate(sid => window.__put('lists/demo/stores/' + sid, undefined), sid); await p.waitForTimeout(300);
  ok('negozio eliminato altrove: torno al principale senza errori', await p.evaluate(() => curStore === 'main' && products.find(x => x.id === 'p0').a === '9'));
  await done();
})();
