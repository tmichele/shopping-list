const { open } = require('./lib');
// Database simulato in pagina: albero in memoria con ref().on/set/remove/update/onDisconnect
const mock = () => {
  const tree = { lists: { demo: { products: {}, cart: {}, users: { me: { name: 'Michele' }, u2: { name: 'Anna' } } } } };
  const subs = [];
  const get = path => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const put = (path, val) => { const ks = path.split('/'), last = ks.pop(); let o = tree; ks.forEach(k => { o = o[k] = o[k] || {}; }); if (val === undefined) delete o[last]; else o[last] = val; subs.forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) s.cb({ val: () => get(s.path) }); }); };
  window.__writes = []; window.__disc = [];
  const ref = path => ({
    on: (ev, cb) => { subs.push({ path, cb }); cb({ val: () => get(path) }); },
    once: () => Promise.resolve({ val: () => get(path) }),
    set: v => { window.__writes.push([path, v]); put(path, v); return Promise.resolve(); },
    update: v => { const cur = get(path) || {}; put(path, Object.assign({}, cur, v)); return Promise.resolve(); },
    remove: () => { window.__writes.push([path, null]); put(path, undefined); return Promise.resolve(); },
    push: v => { put(path + '/k' + Date.now(), v); return Promise.resolve(); },
    onDisconnect: () => ({ remove: () => { window.__disc.push(path); } })
  });
  window.__put = put; window.__get = get;
  return { ref };
};
(async () => {
  const { p, ok, done } = await open();
  await p.evaluate(`(${mock.toString()})` + `; window.__mk = (${mock.toString()});`);
  await p.evaluate(() => {
    window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) };
    const m = window.__mk();
    // semina prodotti e lista nel database simulato a partire dai dati locali
    const pr = {}; products.forEach(x => { const { id, ...r } = x; pr[id] = r; });
    window.__put('lists/demo/products', pr); window.__put('lists/demo/cart', JSON.parse(JSON.stringify(cart)));
    db = m; listId = 'demo';
    listenFirebase(); goToTab('list');
  });
  await p.waitForTimeout(300);
  ok('nessun avviso se nessun altro fa la spesa', await p.evaluate(() => !document.querySelector('.presence')));
  // Anna inizia la spesa su un altro dispositivo
  await p.evaluate(() => window.__put('lists/demo/users/u2/shop', { on: true, done: 0, last: '', ts: Date.now() })); await p.waitForTimeout(200);
  ok('compare "Anna sta facendo la spesa"', await p.evaluate(() => document.querySelector('.presence b')?.textContent === 'Anna sta facendo la spesa'));
  // Anna prende il latte: aggiorna presenza e toglie il prodotto dalla lista condivisa
  await p.evaluate(() => { window.__put('lists/demo/cart/p0', undefined); window.__put('lists/demo/users/u2/shop', { on: true, done: 1, last: 'Latte intero', ts: Date.now() }); }); await p.waitForTimeout(200);
  ok('mostra quanti ne ha presi e l\'ultimo', await p.evaluate(() => document.querySelector('.presence small').textContent.startsWith('Presi 1 · ultimo: Latte intero')), await p.evaluate(() => document.querySelector('.presence small').textContent));
  ok('il prodotto preso da Anna sparisce dalla mia Lista', await p.evaluate(() => !cart.p0 && document.querySelectorAll('#lC .li').length === 3));
  // io inizio la spesa: pubblico la mia presenza
  await p.evaluate(() => { window.__writes.length = 0; startShopMode(); }); await p.waitForTimeout(300);
  const w1 = await p.evaluate(() => window.__writes.find(w => w[0] === 'lists/demo/users/me/shop'));
  ok('la mia presenza viene pubblicata, con pulizia alla disconnessione', w1 && w1[1].on === true && w1[1].done === 0 && await p.evaluate(() => window.__disc.includes('lists/demo/users/me/shop')), w1);
  await p.tap('.sb-take'); await p.waitForTimeout(700);
  const mine = await p.evaluate(() => window.__get('lists/demo/users/me/shop'));
  ok('dopo "Preso" pubblico avanzamento e ultimo prodotto', mine && mine.done === 1 && mine.last === 'Pane integrale', mine);
  ok('il nome dell\'utente non viene sovrascritto', await p.evaluate(() => window.__get('lists/demo/users/me/name') === 'Michele'));
  ok('non vedo me stesso tra chi fa la spesa', await p.evaluate(() => document.querySelectorAll('.presence').length === 1));
  await p.evaluate(() => endShopMode()); await p.waitForTimeout(200);
  ok('a fine spesa la mia presenza viene rimossa', await p.evaluate(() => window.__get('lists/demo/users/me/shop') === undefined));
  // presenza vecchia di 4 ore: ignorata
  await p.evaluate(() => window.__put('lists/demo/users/u2/shop', { on: true, done: 5, last: 'x', ts: Date.now() - 4 * 3600000 })); await p.waitForTimeout(200);
  ok('presenza più vecchia di 3 ore ignorata', await p.evaluate(() => !document.querySelector('.presence')));
  // nome con HTML: non deve essere interpretato
  await p.evaluate(() => { window.__put('lists/demo/users/u2/name', '<img src=x onerror=window.__xss=1>'); window.__put('lists/demo/users/u2/shop', { on: true, done: 0, last: '', ts: Date.now() }); }); await p.waitForTimeout(300);
  ok('nomi con HTML mostrati come testo', await p.evaluate(() => !window.__xss && !document.querySelector('.presence img')));
  await done();
})();
