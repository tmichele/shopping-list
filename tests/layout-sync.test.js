const { open, answer } = require('./lib');
// Database simulato in pagina (albero in memoria, percorsi annidati negli update)
const mock = () => {
  const tree = { lists: { demo: { products: {}, cart: {}, users: { me: { name: 'Michele' } } } } };
  const subs = [];
  const get = path => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const snap = path => ({ val: () => { const v = get(path); return v === undefined ? null : JSON.parse(JSON.stringify(v)); } });
  const put = (path, val) => { const ks = path.split('/'), last = ks.pop(); let o = tree; ks.forEach(k => { o = o[k] = o[k] || {}; }); if (val === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val)); subs.forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) s.cb(snap(s.path)); }); };
  window.__writes = [];
  const ref = path => ({
    on: (ev, cb) => { subs.push({ path, cb }); cb(snap(path)); },
    once: () => Promise.resolve(snap(path)),
    set: v => { window.__writes.push(path); put(path, v); return Promise.resolve(); },
    update: v => { Object.entries(v).forEach(([k, x]) => put(path + '/' + k, x)); return Promise.resolve(); },
    remove: () => { window.__writes.push('DEL ' + path); put(path, undefined); return Promise.resolve(); },
    push: () => { const key = 'k' + Date.now(); return { key, set: v => { put(path + '/' + key, v); return Promise.resolve(); } }; },
    onDisconnect: () => ({ remove: () => { } })
  });
  window.__put = put; window.__get = get;
  return { ref };
};
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'] });
  // questo dispositivo ha già una piantina disegnata prima della sincronizzazione (3 corsie per fila)
  await p.evaluate(() => { showSettings(); aColsI.value = 3; saveAisleCols(); localStorage.removeItem('aTs'); hideSettings(); });
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  await p.evaluate(() => {
    window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) };
    const m = window.__mk();
    const pr = {}; products.forEach(x => { pr[x.id] = { n: x.n, a: x.a, c: x.c, pr: x.pr, no: '', se: x.se || '', ph: '', th: 0 }; });
    window.__put('lists/demo/products', pr); window.__put('lists/demo/cart', JSON.parse(JSON.stringify(cart)));
    db = m; listId = 'demo'; listenFirebase();
  });
  await p.waitForTimeout(300);
  const r0 = await p.evaluate(() => window.__get('lists/demo/layouts/main'));
  ok('piantina già disegnata: pubblicata alla prima sincronizzazione', r0 && r0.cols === 3 && r0.ts > 0 && r0.mode === 'grid', r0);
  // modifica locale → pubblicata
  await p.evaluate(() => { showSettings(); aColsI.value = 4; saveAisleCols(); }); await p.waitForTimeout(200);
  const r1 = await p.evaluate(() => window.__get('lists/demo/layouts/main'));
  ok('modifica locale delle corsie per fila: pubblicata con data più recente', r1.cols === 4 && r1.ts >= r0.ts, r1);
  // un altro dispositivo disegna una disposizione libera, più recente
  const shapes = [{ n: 1, x: 300, y: 120, w: 24, h: 96 }, { n: 3, x: 240, y: 120, w: 24, h: 96 }, { n: 'BF', x: 16, y: 16, w: 64, h: 44 }];
  await p.evaluate(shapes => window.__put('lists/demo/layouts/main', { cols: 5, grid: '', free: JSON.stringify({ shapes }), mode: 'free', ts: Date.now() + 5000 }), shapes);
  await p.waitForTimeout(300);
  const a1 = await p.evaluate(() => ({ cols: aisleCols, free: freeModeActive(), n: aisleFreeLayout && aisleFreeLayout.shapes.length, input: aColsI.value, toast: tt.textContent, rowHidden: getComputedStyle(aColsRow).display === 'none' }));
  ok('piantina più recente da un altro dispositivo: applicata subito', a1.cols === 5 && a1.free && a1.n === 3, a1);
  ok('l\'interfaccia si aggiorna e avvisa', a1.toast.includes('Piantina aggiornata') && a1.rowHidden, a1.toast);
  await p.evaluate(() => { hideSettings(); goToTab('map'); }); await p.waitForTimeout(300);
  ok('la Mappa usa la piantina ricevuta', await p.evaluate(() => document.querySelectorAll('#maC svg rect[fill="#7B1FA2"]').length === 1));
  // una piantina più vecchia in arrivo viene ignorata e sostituita con la nostra
  await p.evaluate(() => window.__put('lists/demo/layouts/main', { cols: 9, grid: '', free: '', mode: 'grid', ts: 1000 })); await p.waitForTimeout(300);
  const a2 = await p.evaluate(() => ({ cols: aisleCols, free: freeModeActive(), remote: window.__get('lists/demo/layouts/main') }));
  ok('piantina più vecchia: ignorata, e quella buona viene ripubblicata', a2.cols === 5 && a2.free && a2.remote.cols === 5 && a2.remote.mode === 'free', a2.remote && a2.remote.cols);
  // griglia personalizzata con buchi: sopravvive al passaggio
  await p.evaluate(() => window.__put('lists/demo/layouts/main', { cols: 2, grid: JSON.stringify([[1, null, 2], [3, 4]]), free: '', mode: 'grid', ts: Date.now() + 9000 })); await p.waitForTimeout(300);
  ok('griglia con posti vuoti ricevuta intatta', await p.evaluate(() => JSON.stringify(aisleLayout) === '[[1,null,2],[3,4]]' && !freeModeActive()));
  // secondo negozio: piantina propria, sincronizzata sotto il suo id
  await p.evaluate(() => { showSettings(); addStore(); }); await answer(p, 'Coop'); await p.waitForTimeout(300);
  const sid = await p.evaluate(() => curStore);
  ok('nuovo negozio: la sua piantina viene pubblicata', await p.evaluate(sid => { const L = window.__get('lists/demo/layouts/' + sid); return !!L && L.ts > 0; }, sid));
  await p.evaluate(() => setCurStore('main')); await p.waitForTimeout(200);
  await p.evaluate(sid => window.__put('lists/demo/layouts/' + sid, { cols: 7, grid: '', free: '', mode: 'grid', ts: Date.now() + 20000 }), sid); await p.waitForTimeout(300);
  ok('piantina di un negozio non attivo: salvata senza toccare quella in uso', await p.evaluate(sid => localStorage.getItem('aCols@' + sid) === '7' && aisleCols === 2, sid));
  await p.evaluate(sid => setCurStore(sid), sid); await p.waitForTimeout(200);
  ok('passando a quel negozio si trova la piantina ricevuta', await p.evaluate(() => aisleCols === 7));
  await p.evaluate(() => { deleteStore(); }); await answer(p, true); await p.waitForTimeout(300);
  ok('eliminando il negozio sparisce anche la sua piantina online', await p.evaluate(sid => window.__get('lists/demo/layouts/' + sid) === undefined && !Object.keys(localStorage).some(k => k.endsWith('@' + sid)), sid));
  // durante la modifica una piantina in arrivo non butta via il lavoro in corso
  await p.evaluate(() => { showAisleMap(); enterFreeEdit(); freeAddShape('BP'); }); await p.waitForTimeout(200);
  await p.evaluate(() => window.__put('lists/demo/layouts/main', { cols: 6, grid: '', free: '', mode: 'grid', ts: Date.now() + 40000 })); await p.waitForTimeout(300);
  ok('piantina in arrivo mentre si modifica: l\'editor resta aperto con il lavoro in corso', await p.evaluate(() => freeEditing && freeShapes.some(s => s.n === 'BP') && !!document.querySelector('#fedCv')));
  await p.evaluate(() => saveFreeLayout()); await p.waitForTimeout(300);
  ok('salvando, la propria versione diventa quella di tutti', await p.evaluate(() => { const L = window.__get('lists/demo/layouts/main'); return L.mode === 'free' && JSON.parse(L.free).shapes.some(s => s.n === 'BP') && freeModeActive(); }));
  await done();
})();
