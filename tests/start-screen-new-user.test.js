const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ fresh: true });
  ok('utente nuovo: prima la schermata di accesso', await p.evaluate(() => AS.style.display === 'flex'));
  await p.fill('#aN', 'Anna'); await p.fill('#aP', '1234'); await p.tap('#aB'); await p.waitForTimeout(600);
  await p.evaluate(() => endOnboarding()); await p.waitForTimeout(200);
  ok('dopo l\'accesso: Lista vuota con invito ad aggiungere', await p.evaluate(() => currentTab === 'list' && document.querySelector('#lC .et').textContent === 'Lista vuota'));
  await done();
})();
