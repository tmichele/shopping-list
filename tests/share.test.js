const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [0, 1, 2, 5] });
  const stub = share => p.evaluate(share => {
    window.__shared = []; window.__copied = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: share ? (d => { window.__shared.push(d); return Promise.resolve(); }) : undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } });
  }, share);
  // --- modalità locale ---
  await stub(true);
  await p.tap('.hbtn[onclick="showShareModal()"]'); await p.waitForTimeout(200);
  const loc = await p.evaluate(() => ({ text: shBody.textContent, link: !!document.querySelector('#shBody .ml'), buttons: [...document.querySelectorAll('#shBody button')].map(b => b.textContent) }));
  ok('locale: nessun link, spiegazione chiara', !loc.link && loc.text.includes('solo su questo dispositivo') && loc.text.includes('portata online'), loc.text.slice(0, 80));
  ok('locale: offre la lista come testo e il backup', loc.buttons.length === 3 && loc.buttons[0].includes('lista come testo') && loc.buttons[1].includes('online') && loc.buttons[2].includes('backup'), loc.buttons);
  await p.tap('#shBody button'); await p.waitForTimeout(200);
  const sh = await p.evaluate(() => window.__shared[0]);
  ok('"Invia la lista come testo" apre il menu di condivisione con la lista', sh && sh.text.startsWith('🛒 Lista della spesa (4)') && sh.text.includes('• Birra Moretti ×6') && !sh.url, sh && sh.text);
  ok('testo raggruppato per corsia, nell\'ordine della Lista', await p.evaluate(() => { const t = listAsText(); return t.indexOf('Corsia 1') < t.indexOf('Corsia 3') && t.indexOf('Corsia 3') < t.indexOf('Corsia 5') && t.indexOf('Corsia 5') < t.indexOf('Banco Frigo'); }));
  // senza menu di condivisione: copia
  await stub(false);
  await p.evaluate(() => showShareModal()); await p.waitForTimeout(150);
  await p.tap('#shBody button'); await p.waitForTimeout(200);
  ok('senza menu di condivisione la lista viene copiata', await p.evaluate(() => window.__copied.length === 1 && window.__copied[0].includes('• Pane integrale') && tt.textContent.includes('copiata')));
  // lista vuota
  await p.evaluate(() => { Object.keys(cart).forEach(k => delete cart[k]); saveLocal(); render(); showShareModal(); }); await p.waitForTimeout(150);
  ok('lista vuota: niente invio come testo, resta il backup', await p.evaluate(() => shBody.textContent.includes('La Lista è vuota') && document.querySelectorAll('#shBody button').length === 2));
  // --- sincronizzata (database simulato) ---
  await stub(true);
  await p.evaluate(() => { closeModal('sM'); cart.p0 = { qty: 1 }; db = { ref: () => ({ set() { return Promise.resolve(); }, remove() { return Promise.resolve(); }, update() { return Promise.resolve(); }, on() { }, onDisconnect: () => ({ remove() { } }) }) }; listId = 'demo'; showShareModal(); });
  await p.waitForTimeout(200);
  const syn = await p.evaluate(() => ({ link: document.querySelector('#shBody .ml') ? document.querySelector('#shBody .ml').textContent : '', text: shBody.textContent, buttons: [...document.querySelectorAll('#shBody button')].map(b => b.textContent) }));
  ok('sincronizzata: link della lista, cenno alla password', syn.link.endsWith('#list=demo') && syn.text.includes('password'), syn.link);
  ok('sincronizzata: invia il link, copia il link, lista come testo', syn.buttons.length === 3 && syn.buttons[0].includes('Invia il link') && syn.buttons[1].includes('Copia il link'), syn.buttons);
  await p.tap('#shBody button'); await p.waitForTimeout(200);
  ok('"Invia il link" passa il link al menu di condivisione', await p.evaluate(() => window.__shared.length === 1 && window.__shared[0].url.endsWith('#list=demo')));
  await p.evaluate(() => showShareModal()); await p.tap('#shBody button:nth-of-type(2)'); await p.waitForTimeout(200);
  ok('"Copia il link" copia e chiude', await p.evaluate(() => window.__copied[0].endsWith('#list=demo') && !sM.classList.contains('active')));
  await done();
})();
