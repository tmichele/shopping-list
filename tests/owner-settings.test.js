// Le impostazioni della lista e della sua gestione le decide il proprietario
// (chi ha creato la lista); gli utilizzatori le ereditano senza poterle cambiare.
const { open, answer } = require('./lib');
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
    push: v => { put(path + '/k' + Date.now(), v); return Promise.resolve(); },
    onDisconnect: () => ({ remove: () => { } })
  });
  window.__put = put; window.__get = get;
  return { ref };
};
const PREFS = ['suggestTab', 'mapTab', 'pantryTab', 'quickAisle', 'thEnabled', 'consEst', 'advFeat', 'maxSince'];
(async () => {
  const { p, ok, done } = await open({ cart: [] });
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  // Lista online simulata creata da "owner": 10 prodotti con soglia 2 e dispensa vuota
  // (tutti sotto soglia). me = chi sono io; settings = impostazioni già sulla lista.
  const start = o => p.evaluate(([o, PREFS]) => {
    window.firebase = { auth: () => ({ currentUser: { uid: o.me } }) };
    const m = window.__mk();
    const pr = {}; products.forEach(x => { pr[x.id] = { n: x.n, a: x.a0 || x.a || '', c: x.c, pr: x.pr, no: '', th: 2 }; });
    window.__put('lists/demo/products', pr);
    window.__put('lists/demo/meta', { pinHash: 'x', createdBy: 'owner' });
    window.__put('lists/demo/users', { owner: Object.assign({ name: 'Michele' }, o.seen ? { seen: o.seen } : {}), guest: { name: 'Anna' } });
    if (o.settings) window.__put('lists/demo/settings', o.settings);
    PREFS.concat(['ownerOf']).forEach(k => localStorage.removeItem(k));
    // valori di default di un dispositivo nuovo, più quelli scelti qui
    const L = Object.assign({ suggestTab: false, mapTab: false, pantryTab: true, quickAisle: false, thEnabled: true, consEst: false, advFeat: false, maxSince: 45 }, o.local || {});
    PREFS.forEach(k => applyListPref(k, L[k]));
    cart = {}; pantry = {};
    db = m; listId = 'demo'; listenFirebase();
  }, [o, PREFS]).then(() => p.waitForTimeout(300));
  const cartN = () => p.evaluate(() => Object.keys(window.__get('lists/demo/cart') || {}).length);
  const remote = () => p.evaluate(() => window.__get('lists/demo/settings') || {});

  // ---------- proprietario ----------
  await start({ me: 'owner', local: { thEnabled: false, mapTab: true, maxSince: 30 } });
  let r = await remote();
  ok('il proprietario pubblica tutte le sue scelte per la lista', PREFS.every(k => k in r) && r.thEnabled === false && r.mapTab === true && r.maxSince === 30 && r.pantryTab === true, r);
  ok('soglie disattivate dal proprietario: nessun riordino automatico', await cartN() === 0);
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(200);
  const o1 = await p.evaluate(() => ({ note: document.querySelector('.own-note').textContent, dis: [sugI, mapI, paI, qaI, thI, ceI, advI, maxSinceI, aColsI].some(e => e.disabled), hidden: [...document.querySelectorAll('[data-own]')].filter(e => getComputedStyle(e).display === 'none').length, cls: document.body.classList.contains('not-owner') }));
  ok('proprietario: controlli attivi, azioni di gestione visibili, lo dice la nota', o1.note.includes('proprietario') && o1.note.includes('👑') && !o1.dis && o1.hidden === 0 && !o1.cls, o1);
  await p.evaluate(() => { sugI.checked = true; toggleSuggestTab(true); }); await p.waitForTimeout(150);
  ok('il proprietario cambia un\'impostazione: va sulla lista', (await remote()).suggestTab === true);
  await p.evaluate(() => { hideSettings(); });

  // ---------- utilizzatore ----------
  await start({ me: 'guest', settings: { suggestTab: true, mapTab: true, pantryTab: false, quickAisle: true, thEnabled: false, consEst: true, advFeat: false, maxSince: 30 } });
  const g = await p.evaluate(() => ({ suggestTab, mapTab, pantryTab, quickAisle, thresholdsEnabled, consumptionEstimate, maxSinceLastDays, ls: localStorage.getItem('pantryTab') }));
  ok('l\'utilizzatore eredita le impostazioni del proprietario', g.suggestTab && g.mapTab && !g.pantryTab && g.quickAisle && !g.thresholdsEnabled && g.consumptionEstimate && g.maxSinceLastDays === 30 && g.ls === '0', g);
  ok('soglie disattivate: chi entra con il default NON riempie la lista', await cartN() === 0);
  ok('l\'utilizzatore non sovrascrive nulla sulla lista', (await remote()).pantryTab === false && (await remote()).thEnabled === false);
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(250);
  const g1 = await p.evaluate(() => ({ note: document.querySelector('.own-note').textContent, allDis: [sugI, mapI, paI, qaI, thI, ceI, advI, maxSinceI, aColsI].every(e => e.disabled), vis: [...document.querySelectorAll('[data-own]')].filter(e => getComputedStyle(e).display !== 'none').length, personal: [remI, storeSel].every(e => !e.disabled), map: mapI.checked, pa: paI.checked }));
  ok('utilizzatore: impostazioni della lista bloccate, con il nome del proprietario', g1.note.includes('🔒') && g1.note.includes('Michele') && g1.allDis && g1.map && !g1.pa, g1);
  const pills = await p.evaluate(() => { const lab = e => getComputedStyle(e.closest('.adv-row'), '::after').content.replace(/"/g, ''); return { on: lab(mapI), off: lab(paI), mine: lab(remI), boxHidden: getComputedStyle(mapI).opacity === '0', notes: [...document.querySelectorAll('.own-note')].filter(e => getComputedStyle(e).display !== 'none').length, cols: getComputedStyle(aColsRow).display, btn: aisleBtn.textContent, w: document.documentElement.scrollWidth <= innerWidth }; });
  ok('utilizzatore: lo stato è scritto in chiaro ("Attivo" / "Non attivo") al posto delle caselle grigie', pills.on.includes('Attivo') && !pills.on.includes('Non') && pills.off === 'Non attivo' && pills.boxHidden && pills.w, pills);
  ok('le impostazioni personali restano caselle normali', pills.mine === 'none' || pills.mine === '', pills);
  ok('la nota sul proprietario compare una volta sola; la piantina è "Vedi", senza corsie per fila', pills.notes === 1 && pills.cols === 'none' && pills.btn.includes('Vedi'), pills);
  ok('utilizzatore: azioni di gestione nascoste (negozi, migrazione, cancellazioni, password, importa backup, server per esperti)', g1.vis === 0, g1);
  ok('restano personali il promemoria e il negozio attivo', g1.personal);
  // anche forzando le funzioni, non passa
  await p.evaluate(() => { toggleThresholds(true); toggleMapTab(false); saveMaxSinceLast('90'); }); await p.waitForTimeout(150);
  r = await remote();
  ok('tentativo di cambiare un\'impostazione: rifiutato, nulla cambia', r.thEnabled === false && r.mapTab === true && r.maxSince === 30 && await p.evaluate(() => !thresholdsEnabled && mapTab && maxSinceLastDays === 30 && tt.textContent.includes('proprietario')) && await cartN() === 0, r);
  const before = await p.evaluate(() => JSON.stringify([window.__get('lists/demo/stores') || null, window.__get('lists/demo/meta'), window.__get('lists/demo/layouts') || null]));
  await p.evaluate(async () => { await addStore(); await changePassword(); await clearHistory(); await clearPantry(); await migrateAisle(); saveAisleCols(); enterAisleEdit(); enterFreeEdit(); });
  await p.waitForTimeout(200);
  ok('azioni di gestione rifiutate: negozi, password, cancellazioni, migrazione, piantina', await p.evaluate(b => !document.querySelector('#dlgM.active') && !aisleEditing && !freeEditing && JSON.stringify([window.__get('lists/demo/stores') || null, window.__get('lists/demo/meta'), window.__get('lists/demo/layouts') || null]) === b, before));
  await p.evaluate(() => { showAisleMap(); }); await p.waitForTimeout(200);
  ok('piantina: l\'utilizzatore la vede ma senza pulsanti di modifica', await p.evaluate(() => !!document.querySelector('#aisleMapBody svg') && [...document.querySelectorAll('#aisleMapBody .aed-controls')].every(e => getComputedStyle(e).display === 'none')));
  await p.evaluate(() => { closeModal('aisleM'); });
  // il proprietario cambia: l'utilizzatore si aggiorna da solo
  await p.evaluate(() => window.__put('lists/demo/settings/pantryTab', true)); await p.waitForTimeout(200);
  ok('il proprietario cambia un\'impostazione: arriva subito all\'utilizzatore', await p.evaluate(() => pantryTab === true && paI.checked === true && localStorage.getItem('pantryTab') === '1'));
  await p.evaluate(() => window.__put('lists/demo/settings/thEnabled', true)); await p.waitForTimeout(200);
  ok('il proprietario attiva le soglie: il riordino automatico riparte per tutti', await p.evaluate(() => thresholdsEnabled) && await cartN() === 10);
  await p.evaluate(() => { hideSettings(); });

  // ---------- utilizzatore, lista senza impostazioni pubblicate ----------
  await start({ me: 'guest' });
  ok('lista senza impostazioni (proprietario non ancora aggiornato): nessun riordino automatico, niente pubblicato', await cartN() === 0 && Object.keys(await remote()).length === 0);

  // ---------- proprietario attivo: nessuno può prendere il suo posto ----------
  await start({ me: 'guest', seen: Date.now() - 86400000 });
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(250);
  ok('proprietario visto di recente: il pulsante per prenderne il posto non c\'è', await p.evaluate(() => getComputedStyle(ownClaim).display === 'none' && !canClaim()));
  await p.evaluate(() => { claimOwnership(); }); await p.waitForTimeout(200);
  ok('e anche forzando la funzione viene rifiutato', await p.evaluate(() => !document.querySelector('#dlgM.active') && window.__get('lists/demo/meta/createdBy') === 'owner'));
  await p.evaluate(() => { hideSettings(); });

  // ---------- proprietario sparito (dispositivo perso): recupero con la password ----------
  await start({ me: 'guest', settings: { thEnabled: false, mapTab: true } });
  await p.evaluate(async () => { window.__put('lists/demo/meta/pinHash', await hashPassword('segreta')); showSettings(); }); await p.waitForTimeout(250);
  ok('proprietario assente da oltre 30 giorni: compare "Sono io il proprietario"', await p.evaluate(() => getComputedStyle(ownClaim).display !== 'none' && thI.disabled));
  await p.evaluate(() => { claimOwnership(); }); await answer(p, 'sbagliata'); await p.waitForTimeout(250);
  ok('password errata: la proprietà non cambia', await p.evaluate(() => window.__get('lists/demo/meta/createdBy') === 'owner' && tt.textContent.includes('errata') && !canManage()));
  await p.evaluate(() => { claimOwnership(); }); await answer(p, 'segreta'); await p.waitForTimeout(300);
  const c = await p.evaluate(() => ({ by: window.__get('lists/demo/meta/createdBy'), seen: window.__get('lists/demo/users/guest/seen') > 0, can: canManage(), note: document.querySelector('.own-note').textContent, btn: getComputedStyle(ownClaim).display, dis: thI.disabled, set: window.__get('lists/demo/settings') }));
  ok('password giusta: divento proprietario, controlli sbloccati, corona visibile', c.by === 'guest' && c.seen && c.can && c.note.includes('👑') && c.btn === 'none' && !c.dis, c);
  ok('le impostazioni ereditate restano quelle della lista e vengono completate', c.set.thEnabled === false && c.set.mapTab === true && 'pantryTab' in c.set, c.set);
  await p.evaluate(() => { hideSettings(); });

  // ---------- il proprietario segnala la sua presenza ----------
  await start({ me: 'owner' });
  ok('il proprietario, aprendo l\'app, registra che è attivo', await p.evaluate(() => Date.now() - window.__get('lists/demo/users/owner/seen') < 5000 && localStorage.getItem('ownerOf') === 'demo'));

  // ---------- modalità locale ----------
  await p.evaluate(() => { db = null; showSettings(); }); await p.waitForTimeout(200);
  ok('lista solo su questo dispositivo: si decide tutto da qui', await p.evaluate(() => !document.body.classList.contains('not-owner') && !thI.disabled && getComputedStyle(document.querySelector('.own-note')).display === 'none'));
  await done();
})();
