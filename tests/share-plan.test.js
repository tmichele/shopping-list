// Piantina condivisibile tra liste: una lista la pubblica (link o file),
// un'altra lista — con un catalogo suo — la importa come nuovo negozio o al posto di quello attivo.
const { open, answer } = require('./lib');
const mock = () => {
  const tree = window.__tree = window.__tree || { lists: {} };
  const subs = [];
  const get = path => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const put = (path, val) => { const ks = path.split('/'), last = ks.pop(); let o = tree; ks.forEach(k => { o = o[k] = o[k] || {}; }); if (val === undefined || val === null) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val)); subs.slice().forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) { const v = get(s.path); s.cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); } }); };
  const ref = path => ({
    on: (ev, cb) => { subs.push({ path, cb }); const v = get(path); cb({ val: () => v === undefined ? null : JSON.parse(JSON.stringify(v)) }); },
    once: () => Promise.resolve({ val: () => { const v = get(path); return v === undefined ? null : JSON.parse(JSON.stringify(v)); } }),
    set: v => { put(path, v); return Promise.resolve(); },
    update: v => { Object.entries(v).forEach(([k, x]) => put(path + '/' + k, x)); return Promise.resolve(); },
    remove: () => { put(path, undefined); return Promise.resolve(); },
    onDisconnect: () => ({ remove: () => { } })
  });
  window.__put = put; window.__get = get;
  return { ref };
};
(async () => {
  // ---------- lista A: pubblica la piantina ----------
  let { p, ok, done } = await open();
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  await p.evaluate(() => {
    window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } });
    // piantina libera con tre corsie e un banco, negozio 400x240
    localStorage.setItem('aFree', JSON.stringify({ w: 400, h: 240, shapes: [{ n: 1, x: 300, y: 40, w: 28, h: 120 }, { n: 3, x: 220, y: 40, w: 28, h: 120 }, { n: 5, x: 140, y: 40, w: 28, h: 120 }, { n: 'BF', x: 20, y: 20, w: 60, h: 30 }] }));
    localStorage.setItem('aMode', 'free'); loadAisleLayout();
    window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) };
    const m = window.__mk();
    const pr = {}; products.forEach(x => { pr[x.id] = { n: x.n, a: x.a, c: x.c, pr: x.pr, no: '', se: x.se || '' }; });
    window.__put('lists/A/products', pr); window.__put('lists/A/meta', { createdBy: 'me', name: 'Coop via Roma' }); window.__put('lists/A/users', { me: { name: 'Michele' } });
    db = m; listId = 'A'; listenFirebase(); showSettings();
  });
  await p.waitForTimeout(300);
  await p.evaluate(() => { sharePlan(); }); await p.waitForTimeout(300);
  const sh = await p.evaluate(() => ({ open: sM.classList.contains('active'), text: shBody.textContent, link: (document.querySelector('#plU') || {}).textContent || '', btn: [...document.querySelectorAll('#shBody button')].map(b => b.textContent) }));
  const planId = (sh.link.match(/#plan=(PL\w+)/) || [])[1];
  ok('"Condividi la piantina": link breve, copia e file; dice cosa contiene', sh.open && !!planId && sh.text.includes('Coop via Roma') && /corsia di \d+ prodotti/.test(sh.text) && sh.btn.some(b => b.includes('Copia il link')) && sh.btn.some(b => b.includes('Scarica come file')), sh);
  const pub = await p.evaluate(id => window.__get('lists/' + id + '/plan'), planId);
  ok('la copia online contiene disposizione e corsie per nome, niente prezzi né Lista', pub.kind === 'plan' && pub.layout.mode === 'free' && pub.layout.free.includes('"BF"') && pub.pos['latte intero'].a === '3' && pub.pos['latte intero'].se === 'C' && !JSON.stringify(pub).includes('"pr"') && !('cart' in pub) && pub.by === 'Michele', Object.keys(pub));
  await p.evaluate(() => copyPlanLink()); await p.waitForTimeout(150);
  ok('"Copia il link" copia il link della piantina', await p.evaluate(id => window.__copied[0].endsWith('#plan=' + id), planId));
  const plan = pub;

  // ---------- lista B: un'altra lista, con un catalogo suo ----------
  const startB = () => p.evaluate(() => {
    const m = window.__mk();
    ['aFree', 'aMode', 'aLayout', 'aCols', 'aTs', 'stores', 'curStore', 'ownerOf'].forEach(k => localStorage.removeItem(k));
    Object.keys(localStorage).filter(k => /@/.test(k)).forEach(k => localStorage.removeItem(k));
    stores = {}; curStore = MAIN_STORE; aisleFreeLayout = null; loadAisleLayout();
    // catalogo di B: due prodotti con lo stesso nome di A (uno scritto diversamente), uno solo suo
    const pr = { b1: { n: 'LATTE  Intero', a: '', c: 'Latticini', pr: 1, no: '', se: '' }, b2: { n: 'Caffè Lavazza', a: '9', c: 'Colazione', pr: 4, no: '', se: 'I' }, b3: { n: 'Tofu', a: '2', c: 'Frigo', pr: 2, no: '', se: '' } };
    window.__put('lists/B', { products: pr, meta: { createdBy: 'me' }, users: { me: { name: 'Sara' } } });
    localStorage.setItem('uN', 'Sara');
    db = m; listId = 'B'; listenFirebase(); goToTab('list');
  }).then(() => p.waitForTimeout(300));
  await startB();
  ok('la lista B parte con un solo negozio e senza piantina libera', await p.evaluate(() => storeIds().length === 1 && !freeModeActive() && products.length === 3));

  // apre il link della piantina
  await p.evaluate(id => { sessionStorage.setItem('planIn', id); importPendingPlan(); }, planId); await p.waitForTimeout(300);
  const dl = await p.evaluate(() => ({ open: dlgM.classList.contains('active'), t: dlgT.textContent, x: dlgX.textContent, ok: dlgOk.textContent, alt: dlgAlt.textContent, altVis: getComputedStyle(dlgAlt).display !== 'none' }));
  ok('link aperto: chiede conferma dicendo di chi è e quanti prodotti riconosce', dl.open && dl.x.includes('Coop via Roma') && dl.x.includes('Michele') && dl.x.includes('2 sono anche nel tuo catalogo'), dl);
  ok('due scelte: nuovo negozio oppure sostituire quello attivo', dl.ok.includes('nuovo negozio') && dl.altVis && dl.alt.includes('Sostituisci') && dl.alt.includes('Negozio principale'), dl);
  await answer(p, true); await p.waitForTimeout(400);
  const nb = await p.evaluate(() => { const sid = curStore; return { n: storeIds().length, name: storeName(sid), main: sid === MAIN_STORE, free: freeModeActive(), shapes: aisleFreeLayout && aisleFreeLayout.shapes.length, w: FREE_W, latte: products.find(x => x.id === 'b1'), caffe: products.find(x => x.id === 'b2'), tofu: products.find(x => x.id === 'b3'), remoteStore: window.__get('lists/B/stores/' + sid), remoteLay: window.__get('lists/B/layouts/' + sid), remoteP: window.__get('lists/B/products/b1'), sid }; });
  ok('come nuovo negozio: creato con il nome della piantina e reso attivo', nb.n === 2 && nb.name === 'Coop via Roma' && !nb.main && nb.remoteStore.name === 'Coop via Roma', { n: nb.n, name: nb.name });
  ok('la disposizione è quella ricevuta (forme e dimensioni del negozio) ed è pubblicata per la lista', nb.free && nb.shapes === 4 && nb.w === 400 && nb.remoteLay && nb.remoteLay.mode === 'free', { shapes: nb.shapes, w: nb.w });
  ok('i prodotti con lo stesso nome prendono la corsia, anche se scritti diversamente', nb.latte.a === '3' && nb.latte.se === 'C' && nb.caffe.a === '7' && nb.remoteP.st[nb.sid].a === '3', [nb.latte.a, nb.caffe.a]);
  ok('gli altri prodotti e le corsie del negozio principale restano intatti', nb.tofu.a === '2' && nb.caffe.a0 === '9' && nb.remoteP.a === '', [nb.tofu.a, nb.caffe.a0]);
  ok('il link è stato consumato: non viene riproposto', await p.evaluate(() => sessionStorage.getItem('planIn') === null));
  const r = await p.evaluate(() => { cart = { b1: { qty: 1 }, b2: { qty: 1 } }; clearFreeTourPin(); const q = getFreeRoute(); return q && q.order.map(o => o.key).join(','); });
  ok('il percorso funziona subito sulla piantina importata', r === '3,7' || r === '7,3' || /3/.test(r), r);

  // ---------- sostituire il negozio attivo, da file ----------
  await startB();
  await p.evaluate(pl => { importPlan(pl); }, plan); await p.waitForTimeout(250);
  await p.tap('#dlgAlt'); await p.waitForTimeout(400);
  const rp = await p.evaluate(() => ({ n: storeIds().length, main: curStore === MAIN_STORE, free: freeModeActive(), latte: products.find(x => x.id === 'b1').a, remote: window.__get('lists/B/products/b1'), caffe: window.__get('lists/B/products/b2'), tofu: products.find(x => x.id === 'b3').a }));
  ok('"Sostituisci": nessun negozio nuovo, cambia la piantina di quello attivo e le corsie riconosciute', rp.n === 1 && rp.main && rp.free && rp.latte === '3' && rp.remote.a === '3' && rp.caffe.a === '7' && rp.tofu === '2', rp);

  // ---------- casi limite ----------
  await startB();
  await p.evaluate(pl => { importPlan(pl); }, plan); await answer(p, false); await p.waitForTimeout(200);
  ok('Annulla: non cambia nulla', await p.evaluate(() => storeIds().length === 1 && !freeModeActive() && products.find(x => x.id === 'b1').a === ''));
  await p.evaluate(() => { importPlan({ app: 'altro' }); }); await p.waitForTimeout(150);
  ok('file che non è una piantina: rifiutato con spiegazione', await p.evaluate(() => tt.textContent.includes('Non è una piantina') && !dlgM.classList.contains('active')));
  await p.evaluate(() => { sessionStorage.setItem('planIn', 'PLinesistente'); importPendingPlan(); }); await p.waitForTimeout(250);
  ok('link a una piantina che non esiste: lo dice', await p.evaluate(() => tt.textContent.includes('non trovata')));
  // utilizzatore: può condividere, non importare
  await p.evaluate(() => { window.__put('lists/B/meta/createdBy', 'altro'); }); await p.waitForTimeout(200);
  await p.evaluate(pl => { importPlan(pl); }, plan); await p.waitForTimeout(200);
  ok('utilizzatore: l\'importazione è riservata al proprietario', await p.evaluate(() => !dlgM.classList.contains('active') && tt.textContent.includes('proprietario')));
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(200);
  ok('utilizzatore: vede "Condividi la piantina" ma non "Importa"', await p.evaluate(() => { const b = [...document.querySelectorAll('#sS button')].filter(x => x.checkVisibility()).map(x => x.textContent); return b.some(t => t.includes('Condividi la piantina')) && !b.some(t => t.includes('Importa una piantina')); }));
  // lista solo locale: niente link, solo file
  await p.evaluate(() => { hideSettings(); db = null; sharePlan(); }); await p.waitForTimeout(250);
  ok('lista solo su questo dispositivo: si condivide come file, senza link', await p.evaluate(() => !document.querySelector('#plU') && shBody.textContent.includes('come file') && [...document.querySelectorAll('#shBody button')].length === 1));
  await done();
})();
