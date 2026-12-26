// Persone nella lista: tutti vedono chi c'è; il proprietario può togliere una
// persona o passarle la proprietà.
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
    onDisconnect: () => ({ remove: () => { } })
  });
  window.__put = put; window.__get = get;
  return { ref };
};
(async () => {
  const { p, ok, done } = await open();
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  const start = me => p.evaluate(me => {
    window.firebase = { auth: () => ({ currentUser: { uid: me } }) };
    const m = window.__mk();
    window.__put('lists/demo/meta', { pinHash: 'x', createdBy: 'owner' });
    const yest = new Date(); yest.setDate(yest.getDate() - 1); yest.setHours(9, 5, 0, 0);
    window.__put('lists/demo/users', { owner: { name: 'Michele', seen: Date.now() }, guest: { name: 'Anna', mod: yest.getTime() }, kid: { name: 'Luca', mod: new Date(2025, 2, 7, 10, 0).getTime() }, ghost: { shop: { on: false } } });
    lastModTouch = 0;
    localStorage.removeItem('ownerOf'); localStorage.removeItem('localOnly'); wasMember = false; kicked = false;
    db = m; listId = 'demo'; listenFirebase(); showSettings(); pplDet.open = true;
  }, me).then(() => p.waitForTimeout(300));
  const rows = () => p.evaluate(() => [...document.querySelectorAll('#pplBox .ppl-row')].map(r => ({ t: r.querySelector('.ppl-name').textContent, btn: [...r.querySelectorAll('button')].map(b => b.textContent) })));

  // ---------- proprietario ----------
  await start('owner');
  let r = await rows();
  ok('elenco: 3 persone, proprietario per primo con la corona, voci senza nome ignorate', r.length === 3 && r[0].t.includes('Michele') && r[0].t.includes('👑') && r[0].t.includes('tu') && await p.evaluate(() => pplN.textContent === '(3)'), r);
  ok('proprietario: su ogni altra persona "Passa la proprietà" e "Rimuovi", su di sé nulla', r[0].btn.length === 0 && r[1].btn.length === 2 && r[2].btn.length === 2 && r[1].btn[1] === 'Rimuovi', r);
  // intestazione: lo stato della lista è scritto a parole
  await p.evaluate(() => { isConnected = true; updateConnectionBadge(); });
  const b1 = await p.evaluate(() => ({ t: cn.textContent, a: cn.getAttribute('aria-label'), tag: cn.tagName, r: cn.getBoundingClientRect().right, hr: document.querySelector('.header').scrollWidth <= innerWidth }));
  ok('intestazione: "Condivisa · 3", è un pulsante con etichetta parlante e sta nello schermo', b1.t.includes('Condivisa · 3') && b1.a.includes('3 persone') && b1.tag === 'BUTTON' && b1.r <= 390 && b1.hr, b1);
  await p.evaluate(() => { isConnected = false; updateConnectionBadge(); });
  ok('senza connessione: "Non in linea" al posto del pallino rosso', await p.evaluate(() => cn.textContent.includes('Non in linea') && cn.getAttribute('aria-label').includes('connessione')));
  await p.evaluate(() => { isConnected = true; updateConnectionBadge(); hideSettings(); cn.click(); }); await p.waitForTimeout(250);
  ok('toccando lo stato si apre Condividi', await p.evaluate(() => sM.classList.contains('active')));
  await p.evaluate(() => { closeModal('sM'); showSettings(); pplDet.open = true; }); await p.waitForTimeout(200);
  // ultima modifica di ciascuno
  const mods = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#pplBox .ppl-row')].map(r => [r.querySelector('b').textContent, r.querySelector('.ppl-mod').textContent])));
  ok('per ogni persona la data dell\'ultima modifica: ieri con l\'ora, date vecchie con giorno, mese e anno', mods.Anna === 'Ultima modifica: ieri alle 9:05' && mods.Luca === 'Ultima modifica: 7 mar 2025', mods);
  ok('chi non ha ancora modificato nulla: "Nessuna modifica registrata"', mods.Michele === 'Nessuna modifica registrata', mods);
  await p.evaluate(() => { thresholdsEnabled = true; checkAllThresholds(); }); await p.waitForTimeout(150);
  ok('ciò che l\'app fa da sola (riordino automatico) non conta come modifica', await p.evaluate(() => !window.__get('lists/demo/users/owner/mod')));
  await p.evaluate(() => { addToCart('p3'); }); await p.waitForTimeout(250);
  const m2 = await p.evaluate(() => ({ ts: window.__get('lists/demo/users/owner/mod'), row: [...document.querySelectorAll('#pplBox .ppl-row')].find(r => r.textContent.includes('Michele')).querySelector('.ppl-mod').textContent }));
  ok('una mia modifica alla Lista aggiorna subito la mia riga: "oggi alle …"', Date.now() - m2.ts < 5000 && /^Ultima modifica: oggi alle \d{1,2}:\d{2}$/.test(m2.row), m2);
  await p.evaluate(() => { window.__w = 0; const o = db.ref; db.ref = path => { const r = o(path); if (path.endsWith('/mod')) { const s = r.set; r.set = v => { window.__w++; return s(v); }; } return r; }; addToCart('p4'); addToCart('p5'); removeFromCart('p4'); }); await p.waitForTimeout(150);
  ok('modifiche ravvicinate non riscrivono la data ogni volta', await p.evaluate(() => window.__w === 0));
  ok('i pulsanti stanno nello schermo', await p.evaluate(() => [...document.querySelectorAll('#pplBox button')].every(b => { const q = b.getBoundingClientRect(); return q.right <= innerWidth && q.height >= 44; })));
  await p.evaluate(() => { removePerson('kid'); }); await answer(p, false); await p.waitForTimeout(150);
  ok('rimozione annullata: Luca resta', await p.evaluate(() => !!window.__get('lists/demo/users/kid')));
  await p.evaluate(() => { removePerson('kid'); }); await p.waitForTimeout(200);
  ok('la conferma ricorda di cambiare la password', await p.evaluate(() => dlgM.textContent.includes('password')));
  await answer(p, true); await p.waitForTimeout(250);
  r = await rows();
  ok('rimozione confermata: Luca sparisce dalla lista e dall\'elenco', await p.evaluate(() => window.__get('lists/demo/users/kid') === undefined) && r.length === 2, r);
  await p.evaluate(() => { giveOwnership('guest'); }); await answer(p, true); await p.waitForTimeout(300);
  const g = await p.evaluate(() => ({ by: window.__get('lists/demo/meta/createdBy'), seen: window.__get('lists/demo/users/guest/seen') > 0, can: canManage(), flag: localStorage.getItem('ownerOf'), locked: document.body.classList.contains('not-owner'), claim: canClaim() }));
  ok('passaggio di proprietà: Anna è proprietaria, io divento utilizzatore', g.by === 'guest' && g.seen && !g.can && g.flag === null && g.locked, g);
  ok('dopo il passaggio nessuno può "riprendersi" subito la proprietà', g.claim === false, g);
  r = await rows();
  ok('l\'elenco si aggiorna: corona ad Anna, per me niente più pulsanti', r[0].t.includes('Anna') && r[0].t.includes('👑') && r.every(x => x.btn.length === 0), r);
  await p.evaluate(() => { hideSettings(); });

  // ---------- utilizzatore ----------
  await start('guest');
  r = await rows();
  ok('utilizzatore: vede chi c\'è ma non può togliere né passare', r.length === 3 && r.every(x => x.btn.length === 0) && r.some(x => x.t.includes('Anna') && x.t.includes('tu')), r);
  await p.evaluate(async () => { await removePerson('kid'); await giveOwnership('guest'); }); await p.waitForTimeout(200);
  ok('anche forzando le funzioni: rifiutato', await p.evaluate(() => !!window.__get('lists/demo/users/kid') && window.__get('lists/demo/meta/createdBy') === 'owner' && !document.querySelector('#dlgM.active')));
  // il proprietario mi toglie mentre ho l'app aperta
  await p.evaluate(() => { localStorage.setItem('lPw', 'segreta'); window.__put('lists/demo/users/guest', undefined); }); await p.waitForTimeout(300);
  const k = await p.evaluate(() => ({ auth: AS.style.display, msg: aE.textContent, set: sS.style.display, pw: localStorage.getItem('lPw'), name: localStorage.getItem('uN'), title: aT.textContent }));
  ok('rimosso dal proprietario: torno alla schermata d\'ingresso, con la spiegazione', k.auth === 'flex' && k.msg.includes('tolto') && k.set !== 'block' && k.title === 'Entra nella lista', k);
  ok('e dal dispositivo spariscono nome e password ricordata', k.pw === null && k.name === null, k);
  await p.evaluate(() => { AS.style.display = 'none'; db = null; showSettings(); }); await p.waitForTimeout(200);
  ok('lista solo su questo dispositivo: l\'intestazione dice "Solo qui"', await p.evaluate(() => { isConnected = false; localStorage.setItem('localOnly', '1'); updateConnectionBadge(); return cn.textContent.includes('Solo qui'); }));
  ok('lista solo su questo dispositivo: la sezione Persone non compare', await p.evaluate(() => getComputedStyle(pplDet).display === 'none'));
  await done();
})();
