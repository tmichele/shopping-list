const { open, answer } = require('./lib');
(async () => {
  // ---------- dispositivo nuovo ----------
  let { p, ok, done } = await open({ fresh: true });
  const base = new URL(p.url()).origin;
  ok('configurazione di base presente e valida', await p.evaluate(() => validFbConfig(DEFAULT_FB_CONFIG) && DEFAULT_FB_CONFIG.projectId === 'lista-spesa-b108a' && /europe-west1\.firebasedatabase\.app$/.test(DEFAULT_FB_CONFIG.databaseURL)));
  ok('dispositivo nuovo: usa la configurazione di base, senza nulla da impostare', await p.evaluate(() => sameFbConfig(getFirebaseConfig(), DEFAULT_FB_CONFIG) && !usingCustomFbConfig() && !isLocalOnly() && !localStorage.getItem('fbConf')));
  await done();

  // ---------- chi ha già la stessa configurazione incollata (il proprietario) ----------
  ({ p, ok, done } = await open({ fresh: true }));
  await p.evaluate(() => { localStorage.setItem('fbConf', JSON.stringify(DEFAULT_FB_CONFIG)); localStorage.setItem('lid', 'Lmia'); localStorage.setItem('uN', 'Michele'); localStorage.removeItem('modeSet'); });
  await p.reload(); await p.waitForTimeout(600);
  ok('stessa configurazione già incollata: resta sincronizzato, link di invito corto', await p.evaluate(() => { listId = 'Lmia'; return !isLocalOnly() && !usingCustomFbConfig() && shareUrl().endsWith('#list=Lmia'); }));
  await done();

  // ---------- chi ha una lista solo locale: resta locale ----------
  ({ p, ok, done } = await open({ cart: [0, 1] }));
  const s0 = await p.evaluate(() => ({ local: isLocalOnly(), n: products.length, rows: document.querySelectorAll('#lC .li').length, badge: cn.textContent, auth: AS.style.display, db: db === null }));
  ok('lista locale esistente: riconosciuta, resta locale e funziona come prima', s0.local && s0.n === 10 && s0.rows === 2 && s0.badge.includes('Solo qui') && s0.auth !== 'flex' && s0.db, s0);
  await p.reload(); await p.waitForTimeout(600);
  ok('anche ai riavvii successivi', await p.evaluate(() => isLocalOnly() && products.length === 10 && AS.style.display !== 'flex'));
  await p.evaluate(() => showSettings());
  ok('Impostazioni: dice che è solo locale e offre di portarla online', await p.evaluate(() => fbState.textContent.includes('solo su questo dispositivo') && fbEnable.style.display !== 'none'));
  // link a una lista condivisa aperto qui: chiede prima di lasciare la lista locale
  await p.goto(base.replace(/:\d+$/, ':' + new URL(p.url()).port) + '/index.html#list=Laltra'); await p.reload(); await p.waitForSelector('#dlgM.active');
  ok('link condiviso su dispositivo con lista locale: chiede conferma e suggerisce il backup', await p.evaluate(() => dlgX.textContent.includes('lista solo locale') && dlgX.textContent.includes('backup')));
  await answer(p, false); await p.waitForTimeout(500);
  ok('rifiutato: la lista locale resta e l\'app si avvia', await p.evaluate(() => localStorage.getItem('lid') === 'demo' && products.length === 10 && location.hash === '#list=demo'));
  // porta online: conferma → si riparte dalla creazione, i dati locali restano in attesa
  await p.evaluate(() => { showSettings(); enableSync(); }); await p.waitForSelector('#dlgM.active');
  ok('"Porta questa lista online": spiega cosa succede', await p.evaluate(() => dlgX.textContent.includes('nome e password') && dlgOk.textContent === 'Porta online'));
  await answer(p, true); await p.waitForTimeout(900);
  const s1 = await p.evaluate(() => ({ auth: AS.style.display, title: aT.textContent, flag: localStorage.getItem('migrateLocal'), local: localStorage.getItem('localOnly'), data: Object.keys(JSON.parse(localStorage.getItem('lPr'))).length, lid: localStorage.getItem('lid') }));
  ok('dopo la conferma: schermata "Crea Lista", dati locali conservati in attesa', s1.auth === 'flex' && s1.title === 'Crea una lista nuova' && s1.flag === '1' && !s1.local && s1.data === 10 && !s1.lid, s1);
  // creazione online (Firebase simulato): i dati locali vengono caricati
  await p.evaluate(() => {
    window.__up = null;
    window.firebase = { auth: () => ({ signInAnonymously: () => Promise.resolve(), currentUser: { uid: 'me' } }) };
    const ref = path => ({ set: v => { (window.__sets = window.__sets || []).push(path); return Promise.resolve(); }, update: v => { window.__up = { path, v }; return Promise.resolve(); }, remove: () => Promise.resolve(), once: () => Promise.resolve({ val: () => null }), on: () => { }, onDisconnect: () => ({ remove() { } }) });
    db = { ref };
  });
  await p.fill('#aN', 'Michele'); await p.fill('#aP', 'segreta'); await p.tap('#aB'); await p.waitForTimeout(600);
  const s2 = await p.evaluate(() => ({ up: window.__up && { path: window.__up.path, n: Object.keys(window.__up.v.products).length, cart: Object.keys(window.__up.v.cart).length, hist: window.__up.v.history.length, pantry: Object.keys(window.__up.v.pantry).length }, flag: localStorage.getItem('migrateLocal'), lPr: localStorage.getItem('lPr'), local: localStorage.getItem('localOnly'), lid: localStorage.getItem('lid'), auth: AS.style.display }));
  ok('lista creata online con catalogo, lista, dispensa e storico del dispositivo', s2.up && s2.up.path === 'lists/' + s2.lid && s2.up.n === 10 && s2.up.cart === 2 && s2.up.hist === 6 && s2.up.pantry === 2, s2.up);
  ok('copia locale rimossa, dispositivo ora sincronizzato', !s2.flag && !s2.lPr && !s2.local && s2.auth === 'none', { flag: s2.flag, local: s2.local });
  await done();

  // ---------- porta online senza rete: i dati non vengono sovrascritti ----------
  ({ p, ok, done } = await open({ cart: [0, 1, 2] }));
  await p.evaluate(() => { showSettings(); enableSync(); }); await answer(p, true); await p.waitForTimeout(900);
  await p.fill('#aN', 'Michele'); await p.fill('#aP', 'segreta'); await p.tap('#aB'); await p.waitForTimeout(600);   // Firebase non raggiungibile: creazione locale
  ok('senza rete: la lista resta locale con tutti i suoi dati, niente prodotti di esempio al loro posto', await p.evaluate(() => isLocalOnly() && !localStorage.getItem('migrateLocal') && products.length === 10 && products.some(x => x.n === 'Latte intero') && Object.keys(cart).length === 3));
  await done();

  // ---------- lista nuova creata senza rete: nasce locale ----------
  ({ p, ok, done } = await open({ fresh: true }));
  await p.fill('#aN', 'Anna'); await p.fill('#aP', '1234'); await p.tap('#aB'); await p.waitForTimeout(600);
  ok('lista creata senza rete: marcata come solo locale', await p.evaluate(() => isLocalOnly() && products.length > 0));
  await done();
})();
