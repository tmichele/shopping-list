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
  ok('passo 3 con azione corsie', await p.evaluate(() => document.querySelector('#onbBody .mb').textContent.includes('Disponi le corsie')));
  await p.tap('#onbBody .mb'); await p.waitForTimeout(400);
  ok('apre la disposizione corsie', await p.evaluate(() => !onbM.classList.contains('active') && aisleM.classList.contains('active')));
  await p.reload(); await p.waitForTimeout(600);
  ok('non ricompare al secondo avvio', await p.evaluate(() => !onbM.classList.contains('active')));
  await p.evaluate(() => { showSettings(); }); await p.tap('.ss-card button[onclick*="startOnboarding"]'); await p.waitForTimeout(300);
  ok('si rivede dalle Impostazioni', await p.evaluate(() => onbM.classList.contains('active') && sS.style.display === 'none'));
  await p.tap('#onbBody .mb.s'); await p.waitForTimeout(200);
  ok('"Salta" chiude e porta alla Lista', await p.evaluate(() => !onbM.classList.contains('active') && currentTab === 'list'));
  await done();
})();
