// Nome della lista: lo sceglie il proprietario; compare in alto, nell'invito e a chi entra.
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
  // ---------- lista locale ----------
  let { p, ok, done } = await open();
  ok('senza nome: in alto resta il nome della persona, come prima', await p.evaluate(() => hT.textContent === 'Michele' && document.title === 'Lista Spesa'));
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(200);
  await p.fill('#lnI', '  Casa  '); await p.tap('#lnI + button'); await p.waitForTimeout(250);
  const l = await p.evaluate(() => ({ h: hT.textContent, t: document.title, ls: localStorage.getItem('lName'), toast: tt.textContent, fits: document.querySelector('#lnI + button').getBoundingClientRect().right <= innerWidth }));
  ok('scelto il nome: compare in alto e nel titolo della pagina, e resta salvato', l.h === 'Casa' && l.t === 'Casa · Lista Spesa' && l.ls === 'Casa' && l.toast.includes('«Casa»') && l.fits, l);
  await p.reload(); await p.waitForTimeout(600);
  ok('al riavvio il nome c\'è ancora', await p.evaluate(() => hT.textContent === 'Casa'));
  await p.evaluate(() => { showSettings(); lnI.value = ''; saveListName(); }); await p.waitForTimeout(200);
  ok('togliendo il nome si torna al nome della persona', await p.evaluate(() => hT.textContent === 'Michele' && localStorage.getItem('lName') === null));
  await done();

  // ---------- lista condivisa ----------
  ({ p, ok, done } = await open());
  await p.evaluate(`window.__mk = (${mock.toString()});`);
  const start = (me, name) => p.evaluate(([me, name]) => {
    window.firebase = { auth: () => ({ currentUser: { uid: me } }) };
    const m = window.__mk();
    window.__put('lists/demo/meta', Object.assign({ pinHash: 'x', createdBy: 'owner' }, name ? { name } : {}));
    window.__put('lists/demo/users', { owner: { name: 'Michele', seen: Date.now() }, guest: { name: 'Anna' } });
    localStorage.removeItem('ownerOf'); localStorage.removeItem('lName'); listName = ''; localStorage.setItem('lPw', 'mela-verde');
    db = m; listId = 'demo'; listenFirebase(); showSettings();
  }, [me, name]).then(() => p.waitForTimeout(300));
  await start('owner');
  await p.fill('#lnI', 'Montagna'); await p.press('#lnI', 'Enter'); await p.waitForTimeout(250);
  ok('proprietario: il nome va sulla lista (anche con Invio) e in alto', await p.evaluate(() => window.__get('lists/demo/meta/name') === 'Montagna' && hT.textContent === 'Montagna'));
  const inv = await p.evaluate(async () => (await inviteText()).text);
  ok('l\'invito nomina la lista', inv.includes('lista della spesa «Montagna»') && inv.includes('#list=demo'), inv);
  await p.evaluate(() => { hideSettings(); });
  await start('guest', 'Montagna');
  const g = await p.evaluate(() => ({ h: hT.textContent, val: lnI.value, dis: lnI.disabled, btn: getComputedStyle(document.querySelector('#lnI + button')).display }));
  ok('utilizzatore: vede il nome in alto e nelle Impostazioni, ma non può cambiarlo', g.h === 'Montagna' && g.val === 'Montagna' && g.dis && g.btn === 'none', g);
  await p.evaluate(() => { lnI.value = 'Mia'; saveListName(); }); await p.waitForTimeout(150);
  ok('anche forzando la funzione: rifiutato', await p.evaluate(() => window.__get('lists/demo/meta/name') === 'Montagna' && hT.textContent === 'Montagna' && lnI.value === 'Montagna'));
  await p.evaluate(() => window.__put('lists/demo/meta/name', 'Mare')); await p.waitForTimeout(200);
  ok('il proprietario lo cambia: arriva subito a tutti', await p.evaluate(() => hT.textContent === 'Mare' && lnI.value === 'Mare' && localStorage.getItem('lName') === 'Mare'));
  // chi entra con l'invito legge il nome della lista
  await p.evaluate(() => { hideSettings(); location.hash = 'list=demo'; showAuth(); }); await p.waitForTimeout(300);
  ok('schermata di chi entra: "Stai entrando nella lista «Mare» di Michele"', await p.evaluate(() => aS.textContent.includes('lista «Mare» di Michele')), await p.evaluate(() => aS.textContent));
  await p.evaluate(() => { AS.style.display = 'none'; db = null; });
  await done();
})();
