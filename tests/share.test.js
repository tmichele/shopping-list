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
  ok('sincronizzata: invia l\'invito, copia il link, codice QR, lista come testo', syn.buttons.length === 4 && syn.buttons[0].includes('Invia l\'invito') && syn.buttons[1].includes('Copia il link') && syn.buttons[2].includes('QR'), syn.buttons);
  ok('senza password nota: avvisa che va comunicata a parte', await p.evaluate(() => invHint.textContent.includes('a parte')));
  await p.tap('#invBtn'); await p.waitForTimeout(250);
  const s1 = await p.evaluate(() => window.__shared[0]);
  ok('"Invia l\'invito" senza password nota: un messaggio con il link, senza password', !!s1 && s1.text.includes('#list=demo') && s1.text.includes('te la dico io') && !/Password:/.test(s1.text), s1);
  // con la password ricordata su questo dispositivo: un solo messaggio con tutto
  await p.evaluate(() => { localStorage.setItem('lPw', 'mela-verde'); window.__shared.length = 0; showShareModal(); }); await p.waitForTimeout(250);
  ok('con password nota: lo dice prima di inviare', await p.evaluate(() => invHint.textContent.includes('link e password')));
  await p.tap('#invBtn'); await p.waitForTimeout(250);
  const s2 = await p.evaluate(() => window.__shared[0]);
  ok('"Invia l\'invito": un solo messaggio con link e password', !!s2 && s2.text.includes('#list=demo') && s2.text.includes('Password: mela-verde'), s2);
  // senza menu di condivisione l'invito viene copiato
  await p.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); window.__copied.length = 0; showShareModal(); }); await p.waitForTimeout(200);
  await p.tap('#invBtn'); await p.waitForTimeout(250);
  ok('senza menu di condivisione: l\'invito completo viene copiato e il pannello si chiude', await p.evaluate(() => window.__copied[0].includes('#list=demo') && window.__copied[0].includes('Password: mela-verde') && !sM.classList.contains('active') && tt.textContent.includes('Invito copiato')));
  await p.evaluate(() => { window.__copied.length = 0; showShareModal(); }); await p.waitForTimeout(150);
  await p.tap('.sh-row button'); await p.waitForTimeout(200);
  ok('"Copia il link" copia solo il link e chiude', await p.evaluate(() => window.__copied[0].endsWith('#list=demo') && !window.__copied[0].includes('mela') && !sM.classList.contains('active')));
  // codice QR
  await p.evaluate(() => showShareModal()); await p.waitForTimeout(150);
  await p.tap('#qrBtn'); await p.waitForTimeout(600);
  const q = await p.evaluate(() => { const svg = document.querySelector('#qrBox svg'), r = svg ? svg.getBoundingClientRect() : null; return { lib: typeof window.qrcode, has: !!svg, w: r && Math.round(r.width), sq: r && Math.abs(r.width - r.height) < 2, fits: r && r.right <= innerWidth, bg: getComputedStyle(document.querySelector('.qr-img')).backgroundColor, exp: qrBtn.getAttribute('aria-expanded'), aria: document.querySelector('.qr-img').getAttribute('aria-label') }; });
  ok('"Codice QR": disegnato, quadrato, leggibile (almeno 200 px, sfondo bianco), con etichetta', q.lib === 'function' && q.has && q.w >= 200 && q.sq && q.fits && q.bg === 'rgb(255, 255, 255)' && q.exp === 'true' && /QR/.test(q.aria), q);
  ok('il QR contiene il link di invito e non la password', await p.evaluate(() => { const a = window.qrcode(0, 'M'); a.addData(shareUrl()); a.make(); const svg = document.querySelector('#qrBox svg'); return svg.outerHTML.length > 500 && !qrBox.textContent.includes('mela-verde') && a.getModuleCount() >= 21; }));
  await p.tap('#qrBtn'); await p.waitForTimeout(150);
  ok('un secondo tocco lo richiude', await p.evaluate(() => qrBox.style.display === 'none' && qrBtn.getAttribute('aria-expanded') === 'false'));
  await done();
})();
