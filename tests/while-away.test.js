// "Mentre eri via": riaprendo l'app, o tornando dopo aver spento lo schermo,
// la Lista riassume ciò che altri hanno aggiunto e ciò che non c'è più.
const { open } = require('./lib');
const mock = () => {
  const tree = { lists: { demo: {} } };
  const subs = [];
  const get = path => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const put = (path, val) => { const ks = path.split('/'), last = ks.pop(); let o = tree; ks.forEach(k => { o = o[k] = o[k] || {}; }); if (val === undefined || val === null) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val)); subs.slice().forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) { const v = get(s.path); s.cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); } }); };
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
  const { p, ok, done } = await open({ cart: [] });
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  // "apre l'app" su una lista condivisa con la Lista data
  const launch = (cartNow, tab) => p.evaluate(([cartNow, tab]) => {
    window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) };
    const m = window.__mk();
    const pr = {}; products.forEach(x => { pr[x.id] = { n: x.n, a: x.a0 || x.a || '', c: x.c, pr: x.pr, no: '' }; });
    window.__put('lists/demo/products', pr);
    window.__put('lists/demo/meta', { createdBy: 'me' });
    window.__put('lists/demo/users', { me: { name: 'Michele' }, u2: { name: 'Anna' } });
    window.__put('lists/demo/cart', cartNow);
    applyListPref('thEnabled', false); awayInfo = null; cart = {};
    db = m; listId = 'demo'; goToTab(tab || 'list'); listenFirebase();
  }, [cartNow, tab]).then(() => p.waitForTimeout(300));
  const banner = () => p.evaluate(() => { const b = document.querySelector('#lC .away'); return b ? b.textContent : ''; });
  const hide = v => p.evaluate(v => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  const name = id => p.evaluate(id => products.find(x => x.id === id).n, id);

  await p.evaluate(() => localStorage.removeItem('cSeen@demo'));
  await launch({ p0: { qty: 1, by: 'Michele' }, p1: { qty: 1, by: 'Anna' } });
  ok('prima apertura: nessun riassunto (non c\'è un "prima" con cui confrontare)', await banner() === '');
  ok('ma l\'app ricorda com\'era la Lista', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('cSeen@demo'))).sort().join() === 'p0,p1'));

  // app chiusa; nel frattempo Anna aggiunge due prodotti e ne prende uno mio
  await launch({ p1: { qty: 1, by: 'Anna' }, p2: { qty: 1, by: 'Anna' }, p3: { qty: 2, by: 'Anna' } });
  let b = await banner();
  ok('riapertura: "Mentre eri via" con chi ha aggiunto cosa', b.includes('Mentre eri via') && b.includes('Anna ha aggiunto') && b.includes(await name('p2')) && b.includes(await name('p3')) && !b.includes(await name('p1')), b);
  ok('e con ciò che non è più in Lista', b.includes('Non più in Lista') && b.includes(await name('p0')), b);
  ok('il riquadro sta nello schermo', await p.evaluate(() => { const r = document.querySelector('#lC .away').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
  await p.tap('#lC .away button'); await p.waitForTimeout(200);
  ok('"Ho visto" lo chiude', await banner() === '');
  await launch({ p1: { qty: 1, by: 'Anna' }, p2: { qty: 1, by: 'Anna' }, p3: { qty: 2, by: 'Anna' } });
  ok('riaprendo senza novità non ricompare', await banner() === '');

  // le mie modifiche non sono "novità"
  await p.evaluate(() => { addToCart('p5'); removeFromCart('p1'); }); await p.waitForTimeout(200);
  await launch(await p.evaluate(() => window.__get('lists/demo/cart')));
  ok('ciò che ho aggiunto o tolto io non viene riassunto', await banner() === '');

  // schermo spento con l'app aperta: niente avvisi persi, riassunto al rientro
  await hide('hidden');
  await p.evaluate(() => { tt.classList.remove('v'); window.__put('lists/demo/cart/p6', { qty: 1, by: 'Anna' }); window.__put('lists/demo/cart/p7', { qty: 1, by: 'Anna', au: 1 }); window.__put('lists/demo/cart/p2', undefined); }); await p.waitForTimeout(200);
  ok('a schermo spento nessun avviso passeggero (andrebbe perso) e nessun riassunto anticipato', await p.evaluate(() => !tt.classList.contains('v') && awayInfo === null));
  await hide('visible'); await p.waitForTimeout(250);
  b = await banner();
  ok('al rientro: aggiunte di Anna, aggiunte automatiche e voci sparite, distinte', b.includes('Anna ha aggiunto: ' + await name('p6')) && b.includes('in automatico') && b.includes(await name('p7')) && b.includes('Non più in Lista') && b.includes(await name('p2')), b);
  // con l'app in vista le novità arrivano come avviso immediato, non come riassunto
  await p.evaluate(() => { dismissAway(); window.__put('lists/demo/cart/p8', { qty: 1, by: 'Anna' }); }); await p.waitForTimeout(200);
  ok('con l\'app in vista: avviso immediato, nessun "Mentre eri via"', await p.evaluate(() => tt.textContent.includes('Anna ha aggiunto')) && await banner() === '');
  // rientro mentre si è su un altro tab: avviso con "Vedi"
  await p.evaluate(() => goToTab('catalog')); await hide('hidden');
  await p.evaluate(() => window.__put('lists/demo/cart/p9', { qty: 1, by: 'Anna' })); await hide('visible'); await p.waitForTimeout(250);
  ok('rientro su un altro tab: avviso "la Lista è cambiata" con "Vedi"', await p.evaluate(() => tt.textContent.includes('Mentre eri via') && !!tt.querySelector('button')));
  await p.evaluate(() => tt.querySelector('button').click()); await p.waitForTimeout(250);
  ok('"Vedi" porta alla Lista con il riassunto', await p.evaluate(() => currentTab === 'list') && (await banner()).includes(await name('p9')));
  await done();
})();
