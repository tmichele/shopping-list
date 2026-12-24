const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  ok('utente esistente: nessuna guida dopo l\'aggiornamento', await p.evaluate(() => !onbM.classList.contains('active') && localStorage.onb === '1'));
  await done();
})();
