const { open, answer } = require('./lib');
(async () => {
  // ---------- lista nuova: la password viene ricordata sul dispositivo ----------
  let { p, ok, done } = await open({ fresh: true });
  await p.evaluate(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } }); });
  await p.fill('#aN', 'Anna'); await p.fill('#aP', 'mela-verde'); await p.tap('#aB'); await p.waitForTimeout(500);
  await p.evaluate(() => { endOnboarding(); showSettings(); pwDet.open = true; }); await p.waitForTimeout(300);
  const b0 = await p.evaluate(() => ({ val: document.querySelector('#pwBoxSet .pw-val').textContent, btn: [...document.querySelectorAll('#pwBoxSet button')].map(b => b.textContent) }));
  ok('Impostazioni: password presente ma nascosta di default', /^•+$/.test(b0.val) && b0.btn[0].includes('Mostra') && b0.btn[1].includes('Copia'), b0);
  await p.tap('#pwBoxSet button'); await p.waitForTimeout(200);
  ok('"Mostra" la rivela, "Nascondi" la copre di nuovo', await p.evaluate(() => document.querySelector('#pwBoxSet .pw-val').textContent === 'mela-verde' && document.querySelector('#pwBoxSet button').textContent.includes('Nascondi')));
  await p.tap('#pwBoxSet button:nth-of-type(2)'); await p.waitForTimeout(200);
  ok('"Copia" la mette negli appunti', await p.evaluate(() => window.__copied[0] === 'mela-verde'));
  ok('la password non entra nel backup', await p.evaluate(() => !JSON.stringify(buildBackup()).includes('mela-verde')));
  // cambio password
  await p.evaluate(() => { changePassword(); }); await answer(p, 'abc'); await p.waitForTimeout(300);
  ok('password troppo corta: rifiutata, resta quella di prima', await p.evaluate(() => tt.textContent.includes('almeno 4') && localStorage.getItem('lPw') === 'mela-verde'));
  const oldHash = await p.evaluate(() => localStorage.getItem('lP'));
  await p.evaluate(() => { changePassword(); }); await answer(p, 'pera-gialla'); await p.waitForTimeout(400);
  ok('nuova password: salvata e subito visibile', await p.evaluate(old => localStorage.getItem('lPw') === 'pera-gialla' && localStorage.getItem('lP') !== old && document.querySelector('#pwBoxSet .pw-val').textContent === 'pera-gialla' && tt.textContent.includes('cambiata'), oldHash));
  await p.evaluate(() => { changePassword(); }); await answer(p, false); await p.waitForTimeout(200);
  ok('Annulla non cambia nulla', await p.evaluate(() => localStorage.getItem('lPw') === 'pera-gialla'));
  // rientro: vale la nuova, non la vecchia
  await p.evaluate(() => { localStorage.removeItem('uN'); }); await p.reload(); await p.waitForTimeout(600);
  await p.fill('#aN', 'Anna'); await p.fill('#aP', 'mela-verde'); await p.tap('#aB'); await p.waitForTimeout(400);
  ok('rientro con la vecchia password: rifiutato', await p.evaluate(() => AS.style.display === 'flex' && aE.textContent === 'Password errata'));
  await p.fill('#aP', 'pera-gialla'); await p.tap('#aB'); await p.waitForTimeout(500);
  ok('rientro con la nuova password: accettato', await p.evaluate(() => AS.style.display === 'none'));
  // uscita: la password ricordata sparisce dal dispositivo
  await p.evaluate(() => { doLogout(); }); await answer(p, true); await p.waitForTimeout(800);
  ok('uscendo dalla lista la password viene tolta dal dispositivo', await p.evaluate(() => localStorage.getItem('lPw') === null));
  await done();

  // ---------- dispositivo già dentro prima dell'aggiornamento ----------
  ({ p, ok, done } = await open());
  await p.evaluate(() => { showSettings(); pwDet.open = true; }); await p.waitForTimeout(300);
  ok('password mai digitata dopo l\'aggiornamento: spiega perché non si vede e come rimediare', await p.evaluate(() => !document.querySelector('#pwBoxSet .pw-val') && pwBoxSet.textContent.includes('impronta') && pwBoxSet.textContent.includes('Cambia password')));
  await p.evaluate(() => { changePassword(); }); await answer(p, 'nuova1234'); await p.waitForTimeout(400);
  ok('dopo "Cambia password" la si vede anche qui', await p.evaluate(() => document.querySelector('#pwBoxSet .pw-val').textContent === 'nuova1234'));

  // ---------- lista sincronizzata (database simulato) ----------
  await p.evaluate(async () => {
    window.__meta = { pinHash: await hashPassword('nuova1234') }; window.__sets = [];
    const ref = path => ({ once: () => Promise.resolve({ val: () => path.endsWith('/meta/pinHash') ? window.__meta.pinHash : null }), set: v => { window.__sets.push([path, v]); if (path.endsWith('/meta/pinHash')) window.__meta.pinHash = v; return Promise.resolve(); }, remove: () => Promise.resolve(), update: () => Promise.resolve(), on() { }, onDisconnect: () => ({ remove() { } }) });
    db = { ref }; listId = 'demo'; localStorage.setItem('ownerOf', 'demo');      // questo dispositivo ha creato la lista
    hideSettings(); showShareModal();
  });
  await p.waitForTimeout(300);
  ok('Condividi: la password compare sotto il link, nascosta, con Mostra e Copia', await p.evaluate(() => /^•+$/.test(document.querySelector('#pwBoxShare .pw-val').textContent) && document.querySelectorAll('#pwBoxShare button').length === 2 && shBody.textContent.includes('Password della lista')));
  await p.tap('#pwBoxShare button'); await p.waitForTimeout(200);
  ok('Condividi: "Mostra" la rivela', await p.evaluate(() => document.querySelector('#pwBoxShare .pw-val').textContent === 'nuova1234'));
  await p.evaluate(() => { closeModal('sM'); changePassword(); }); await answer(p, 'online-5678'); await p.waitForTimeout(400);
  ok('cambio su lista sincronizzata: su Firebase va solo l\'impronta, mai la password', await p.evaluate(async () => { const w = window.__sets.find(x => x[0] === 'lists/demo/meta/pinHash'); return !!w && w[1] === await hashPassword('online-5678') && !JSON.stringify(window.__sets).includes('online-5678'); }));
  // un altro dispositivo cambia la password: quella ricordata qui non vale più
  await p.evaluate(async () => { window.__meta.pinHash = await hashPassword('cambiata-altrove'); showSettings(); pwDet.open = true; }); await p.waitForTimeout(300);
  ok('password cambiata da un altro dispositivo: non mostra quella vecchia, lo spiega', await p.evaluate(() => !document.querySelector('#pwBoxSet .pw-val') && pwBoxSet.textContent.includes('cambiata da un altro dispositivo')));
  await done();
})();
