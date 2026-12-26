const { open } = require('./lib');
(async () => {
  // utente nuovo: nessun dato
  let { p, ok, done } = await open({ fresh: true });
  ok('schermata di accesso al primo avvio', await p.evaluate(() => AS.style.display === 'flex'));
  await p.fill('#aN', 'Anna'); await p.fill('#aP', '1234'); await p.tap('#aB'); await p.waitForTimeout(600);
  ok('guida aperta dopo la creazione della lista', await p.evaluate(() => onbM.classList.contains('active') && document.querySelector('#onbBody h2').textContent === 'La tua lista della spesa'));
  await p.tap('#onbBody .mb'); await p.waitForTimeout(150);
  ok('passo 2', await p.evaluate(() => document.querySelector('#onbBody h2').textContent.startsWith('In negozio')));
  await p.tap('#onbBody .mb'); await p.waitForTimeout(150);
  ok('passo 3: come invitare altre persone (lista locale: va portata online)', await p.evaluate(() => document.querySelector('#onbBody h2').textContent === 'Insieme a chi vuoi' && onbBody.textContent.includes('📤') && onbBody.textContent.includes('online') && document.querySelectorAll('.onb-dots i').length === 4));
  await p.tap('#onbBody .mb'); await p.waitForTimeout(150);
  ok('passo 4 con azione corsie', await p.evaluate(() => document.querySelector('#onbBody .mb').textContent.includes('Disponi le corsie')));
  await p.tap('#onbBody .mb'); await p.waitForTimeout(400);
  ok('apre la disposizione corsie', await p.evaluate(() => !onbM.classList.contains('active') && aisleM.classList.contains('active')));
  await p.reload(); await p.waitForTimeout(600);
  ok('non ricompare al secondo avvio', await p.evaluate(() => !onbM.classList.contains('active')));
  await p.evaluate(() => { showSettings(); }); await p.tap('.ss-card button[onclick*="startOnboarding"]'); await p.waitForTimeout(300);
  ok('si rivede dalle Impostazioni', await p.evaluate(() => onbM.classList.contains('active') && sS.style.display === 'none'));
  await p.tap('#onbBody .mb.s'); await p.waitForTimeout(200);
  ok('"Salta" chiude e porta alla Lista', await p.evaluate(() => !onbM.classList.contains('active') && currentTab === 'list'));
  // lista online creata da me: il passo sulla condivisione parla dell'invito
  await p.evaluate(() => { db = { ref: () => ({}) }; listId = 'demo'; localStorage.setItem('ownerOf', 'demo'); startOnboarding(true); onbStep = 2; renderOnboarding(); });
  ok('proprietario di una lista online: spiega "Invia l\'invito" e che le impostazioni le decide lui', await p.evaluate(() => onbBody.textContent.includes('Invia l\'invito') && onbBody.textContent.includes('le decidi tu')));
  // invitato: guida diversa, senza piantina da disporre
  await p.evaluate(() => { localStorage.removeItem('ownerOf'); ownerUid = 'altro'; ownerName = 'Michele'; startOnboarding(true); }); await p.waitForTimeout(150);
  ok('invitato: tre passi', await p.evaluate(() => onbRole === 'guest' && document.querySelectorAll('.onb-dots i').length === 3));
  await p.evaluate(() => { onbStep = 2; renderOnboarding(); });
  const gst = await p.evaluate(() => ({ t: document.querySelector('#onbBody h2').textContent, d: onbBody.textContent, btn: [...document.querySelectorAll('#onbBody button')].map(b => b.textContent) }));
  ok('invitato, ultimo passo: "sei nella lista di Michele", le impostazioni le decide lui, niente "Disponi le corsie"', gst.t === 'Una lista di tutti' && gst.d.includes('lista di Michele') && gst.d.includes('decide Michele') && gst.btn.length === 1 && gst.btn[0] === 'Vai alla Lista', gst);
  await p.tap('#onbBody .mb'); await p.waitForTimeout(200);
  ok('"Vai alla Lista" chiude la guida', await p.evaluate(() => !onbM.classList.contains('active') && currentTab === 'list'));
  await p.evaluate(() => { db = null; });
  await done();
})();
