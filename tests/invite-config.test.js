const { open, answer } = require('./lib');
const CFG = { apiKey: 'AIzaTestKey123', authDomain: 'prova.firebaseapp.com', databaseURL: 'https://prova-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'prova-è-ok' };
const OTHER = { apiKey: 'AIzaOther999', databaseURL: 'https://altra-default-rtdb.firebaseio.com', projectId: 'altra' };
(async () => {
  // ---------- codifica e lettura del link ----------
  let { p, ok, done } = await open();
  const origin = new URL(p.url()).origin;
  const enc = await p.evaluate(c => encodeFbConfig(c), CFG);
  ok('configurazione codificata senza caratteri problematici per un link', /^[A-Za-z0-9_-]+$/.test(enc), enc.slice(0, 24) + '…');
  ok('decodifica: stessa configurazione, accenti compresi', await p.evaluate(([e, c]) => JSON.stringify(decodeFbConfig(e)) === JSON.stringify(c), [enc, CFG]));
  ok('testo non valido o configurazione incompleta: rifiutati', await p.evaluate(() => decodeFbConfig('non-valido!!') === null && decodeFbConfig(encodeFbConfig({ apiKey: 'x' })) === null && decodeFbConfig(encodeFbConfig({ apiKey: 'x', databaseURL: 'javascript:alert(1)' })) === null));
  // ---------- link di invito ----------
  await p.evaluate(() => { listId = 'demo'; });
  ok('senza configurazione personalizzata il link contiene solo la lista', await p.evaluate(() => shareUrl().endsWith('#list=demo') && !usingCustomFbConfig()));
  await p.evaluate(c => localStorage.setItem('fbConf', JSON.stringify(c)), CFG);
  const url = await p.evaluate(() => shareUrl());
  ok('con configurazione personalizzata il link la porta con sé', url.includes('#list=demo&cfg=') && await p.evaluate(([u, c]) => JSON.stringify(decodeFbConfig(new URLSearchParams(u.split('#')[1]).get('cfg'))) === JSON.stringify(c), [url, CFG]));
  await p.evaluate(c => { DEFAULT_FB_CONFIG = c; }, CFG);
  ok('se coincide con quella di base, il link torna corto', await p.evaluate(() => shareUrl().endsWith('#list=demo') && !usingCustomFbConfig() && !!getFirebaseConfig()));
  await p.evaluate(() => { DEFAULT_FB_CONFIG = null; db = { ref: () => ({ on() { }, set() { return Promise.resolve(); }, remove() { return Promise.resolve(); }, onDisconnect: () => ({ remove() { } }) }) }; showShareModal(); });
  ok('il pannello Condividi avvisa che il link contiene la configurazione', await p.evaluate(() => shBody.textContent.includes('contiene anche la tua configurazione') && sU.textContent.includes('&cfg=')));
  await p.evaluate(() => { closeModal('sM'); db = null; localStorage.removeItem('localOnly'); showSettings(); });   // come su un dispositivo sincronizzato
  ok('Impostazioni: stato "personalizzata" e pulsante per toglierla', await p.evaluate(() => fbState.textContent.includes('personalizzato') && fbAdv.open && fbReset.style.display !== 'none' && fI.value.includes('AIzaTestKey123')));
  await done();

  // ---------- dispositivo nuovo che apre un invito ----------
  ({ p, ok, done } = await open({ fresh: true }));
  await p.goto(origin.replace(/:\d+$/, ':' + new URL(p.url()).port) + '/index.html#list=Labc123&cfg=' + enc); await p.reload(); await p.waitForTimeout(900);
  const n1 = await p.evaluate(() => ({ conf: localStorage.getItem('fbConf'), hash: location.hash, auth: AS.style.display, title: aT.textContent, native: 0 }));
  ok('dispositivo nuovo: configurazione dell\'invito salvata senza domande', n1.conf && JSON.parse(n1.conf).databaseURL === CFG.databaseURL, n1.conf && n1.conf.slice(0, 40));
  ok('link ripulito e schermata "Accedi" pronta', n1.hash === '#list=Labc123' && n1.auth === 'flex' && n1.title === 'Entra nella lista', n1);
  ok('la lista letta dal link è quella giusta anche con il parametro in più', await p.evaluate(() => getHashListId() === 'Labc123'));
  await done();

  // ---------- link senza sincronizzazione: niente lista vuota ----------
  ({ p, ok, done } = await open({ fresh: true }));
  await p.goto(new URL(p.url()).origin + '/index.html#list=Lxyz789'); await p.reload(); await p.waitForTimeout(700);
  await p.fill('#aN', 'Anna'); await p.fill('#aP', '1234'); await p.tap('#aB'); await p.waitForTimeout(400);
  ok('link aperto senza sincronizzazione: accesso rifiutato con spiegazione, nessuna lista vuota', await p.evaluate(() => AS.style.display === 'flex' && aE.textContent.includes('manca la sincronizzazione') && !localStorage.getItem('lid') && !localStorage.getItem('uN')), await p.evaluate(() => aE.textContent));
  await done();

  // ---------- dispositivo con una lista che apre un invito diverso ----------
  ({ p, ok, done } = await open());
  const enc2 = await p.evaluate(c => encodeFbConfig(c), OTHER);
  const base = new URL(p.url()).origin;
  await p.goto(base + '/index.html#list=Lnew&cfg=' + enc2); await p.reload(); await p.waitForSelector('#dlgM.active');
  ok('invito con sincronizzazione diversa: chiede conferma prima di cambiare', await p.evaluate(() => dlgT.textContent.includes('Invito') && dlgX.textContent.includes('esci dalla lista attuale') && dlgX.textContent.includes('backup')));
  await answer(p, false); await p.waitForTimeout(500);
  ok('rifiutato: lista e dati intatti, app avviata, link ripulito', await p.evaluate(() => localStorage.getItem('lid') === 'demo' && !localStorage.getItem('fbConf') && products.length === 10 && location.hash === '#list=demo' && !dlgM.classList.contains('active')));
  await p.goto(base + '/index.html#list=Lnew&cfg=' + enc2); await p.reload(); await p.waitForSelector('#dlgM.active');
  await answer(p, true); await p.waitForTimeout(900);
  ok('accettato: nuova configurazione salvata, vecchia lista lasciata, pronta la schermata di accesso', await p.evaluate(c => JSON.parse(localStorage.getItem('fbConf')).databaseURL === c.databaseURL && !localStorage.getItem('lid') && !localStorage.getItem('lPr') && location.hash === '#list=Lnew' && AS.style.display === 'flex', OTHER));
  // stessa configurazione già in uso: nessuna domanda
  await p.goto(base + '/index.html#list=Lnew&cfg=' + enc2); await p.reload(); await p.waitForTimeout(700);
  ok('invito con la configurazione già in uso: nessuna domanda, link ripulito', await p.evaluate(() => !dlgM.classList.contains('active') && location.hash === '#list=Lnew'));
  // configurazione illeggibile nel link
  await p.goto(base + '/index.html#list=Lnew&cfg=robaccia'); await p.reload(); await p.waitForTimeout(700);
  ok('configurazione illeggibile nel link: ignorata, quella in uso resta', await p.evaluate(c => JSON.parse(localStorage.getItem('fbConf')).databaseURL === c.databaseURL && !location.hash.includes('cfg='), OTHER));
  await done();

  // ---------- accesso in modalità locale: la password viene verificata davvero ----------
  ({ p, ok, done } = await open({ fresh: true }));
  await p.fill('#aN', 'Anna'); await p.fill('#aP', 'segreta'); await p.tap('#aB'); await p.waitForTimeout(500);
  await p.evaluate(() => { endOnboarding(); localStorage.removeItem('uN'); }); await p.reload(); await p.waitForTimeout(600);
  ok('rientro in una lista locale: viene chiesta la password', await p.evaluate(() => AS.style.display === 'flex' && aT.textContent === 'Rientra nella tua lista'));
  await p.fill('#aN', 'Anna'); await p.fill('#aP', 'sbagliata'); await p.tap('#aB'); await p.waitForTimeout(400);
  ok('password sbagliata: rifiutata', await p.evaluate(() => AS.style.display === 'flex' && aE.textContent === 'Password errata' && !localStorage.getItem('uN')));
  await p.fill('#aP', 'segreta'); await p.tap('#aB'); await p.waitForTimeout(500);
  ok('password giusta: si entra', await p.evaluate(() => AS.style.display === 'none' && localStorage.getItem('uN') === 'Anna'));
  await done();
})();
