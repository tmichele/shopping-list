// Le soglie della dispensa (riordino automatico) sono un'impostazione della lista,
// non del singolo dispositivo: chi entra non deve riempire la lista di tutti.
const { open } = require('./lib');
const mock = () => {
  const tree = { lists: { demo: {} } };
  const subs = [];
  const get = path => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const put = (path, val) => { const ks = path.split('/'), last = ks.pop(); let o = tree; ks.forEach(k => { o = o[k] = o[k] || {}; }); if (val === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val)); subs.forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) { const v = get(s.path); s.cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); } }); };
  const ref = path => ({
    on: (ev, cb) => { subs.push({ path, cb }); const v = get(path); cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); },
    once: () => Promise.resolve({ val: () => get(path) }),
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
  // Avvia l'app su una lista online simulata: 10 prodotti con soglia 2 e dispensa vuota,
  // cioè tutti "sotto soglia". remote = impostazione già presente sulla lista.
  const start = (o) => p.evaluate(o => {
    window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) };
    const m = window.__mk();
    const pr = {}; products.forEach(x => { pr[x.id] = { n: x.n, a: x.a0 || x.a || '', c: x.c, pr: x.pr, no: '', th: 2 }; });
    window.__put('lists/demo/products', pr);
    if (o.remote !== undefined) window.__put('lists/demo/settings/thEnabled', o.remote);
    ['thEnabled', 'thJoin'].forEach(k => localStorage.removeItem(k));
    if (o.local !== undefined) localStorage.setItem('thEnabled', o.local);
    if (o.join) localStorage.setItem('thJoin', '1');
    thresholdsEnabled = o.local !== '0'; cart = {}; pantry = {};
    db = m; listId = 'demo'; listenFirebase();
  }, o).then(() => p.waitForTimeout(250));
  const state = () => p.evaluate(() => ({ cart: Object.keys(window.__get('lists/demo/cart') || {}).length, on: thresholdsEnabled, ls: localStorage.getItem('thEnabled'), remote: window.__get('lists/demo/settings/thEnabled') }));

  await start({ remote: false });
  let s = await state();
  ok('lista con soglie disattivate: chi entra con il default NON riempie la lista', s.cart === 0 && s.on === false && s.ls === '0', s);

  await start({ join: true });
  s = await state();
  ok('appena entrato e la lista non ha ancora l\'impostazione: nessun riordino automatico', s.cart === 0, s);
  await p.evaluate(() => window.__put('lists/demo/settings/thEnabled', false)); await p.waitForTimeout(150);
  s = await state();
  ok('quando arriva la scelta della lista (disattivate) viene adottata', s.cart === 0 && s.on === false && s.ls === '0', s);

  await start({ local: '0' });
  s = await state();
  ok('chi le aveva disattivate pubblica la scelta per tutta la lista', s.remote === false && s.cart === 0, s);

  await start({});
  s = await state();
  ok('dispositivo che c\'era già, soglie mai toccate: il riordino automatico continua a funzionare', s.cart === 10 && s.on === true, s);

  await start({ remote: true });
  s = await state();
  ok('lista con soglie attive: riordino automatico attivo', s.cart === 10 && s.on === true, s);

  await start({ remote: false });
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(150);
  ok('Impostazioni: l\'interruttore riflette la scelta della lista', await p.evaluate(() => thI.checked === false));
  await p.evaluate(() => { toggleThresholds(true); }); await p.waitForTimeout(150);
  s = await state();
  ok('attivarle da un dispositivo vale per tutta la lista', s.remote === true && s.cart === 10, s);
  await p.evaluate(() => window.__put('lists/demo/settings/thEnabled', false)); await p.waitForTimeout(150);
  ok('un altro dispositivo le disattiva: interruttore e stato si aggiornano', await p.evaluate(() => thresholdsEnabled === false && thI.checked === false && localStorage.getItem('thEnabled') === '0'));
  await done();
})();
