const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'], cart: [0, 1, 2, 3, 5, 6, 7] });
  await p.evaluate(() => goToTab('map')); await p.waitForTimeout(400);
  const w0 = await p.evaluate(() => ({ svg: Math.round(document.querySelector('#mapWrap svg').getBoundingClientRect().width), wrap: mapWrap.clientWidth, help: document.querySelector('.map-help').open, steps: document.querySelectorAll('.map-step').length }));
  ok('spiegazioni richiuse di default, elenco tappe subito visibile', w0.help === false && w0.steps >= 5, w0);
  await p.tap('.map-zoom'); await p.waitForTimeout(300);
  const w1 = await p.evaluate(() => ({ svg: Math.round(document.querySelector('#mapWrap svg').getBoundingClientRect().width), wrap: mapWrap.clientWidth, scrollable: mapWrap.scrollWidth > mapWrap.clientWidth, label: document.querySelector('.map-zoom').textContent }));
  ok('"Ingrandisci": piantina a più del doppio, scorrevole nel suo riquadro', w1.svg > w0.svg * 2 && w1.scrollable && w1.label.includes('Riduci'), w1);
  ok('la pagina non scorre in orizzontale', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  const vis = i => p.evaluate(i => { const pin = document.querySelector('.map-pin[data-i="' + i + '"]').getBoundingClientRect(), w = mapWrap.getBoundingClientRect(); return pin.left >= w.left && pin.right <= w.right && pin.top >= w.top && pin.bottom <= w.bottom; }, i);
  ok('ingrandita: la prossima tappa è inquadrata', await vis(0));
  const last = w0.steps - 1;
  await p.tap('.map-step:nth-child(' + (last + 1) + ')'); await p.waitForTimeout(300);
  ok('toccare una tappa nell\'elenco la evidenzia e la inquadra sulla piantina', await p.evaluate(last => mapSel === last && document.querySelectorAll('.map-step.sel').length === 1 && document.querySelectorAll('#mapWrap svg circle[stroke="#1565C0"][fill="none"]').length === 1, last) && await vis(last));
  await p.evaluate(() => document.querySelector('.map-pin[data-i="2"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(300);
  ok('toccare un numero sulla piantina evidenzia la tappa nell\'elenco', await p.evaluate(() => mapSel === 2 && document.querySelector('.map-step.sel b').textContent === '3'));
  await p.evaluate(() => mapSelect(2)); await p.waitForTimeout(200);
  ok('toccare di nuovo toglie l\'evidenza', await p.evaluate(() => mapSel === null && !document.querySelector('.map-step.sel')));
  await p.tap('.map-zoom'); await p.waitForTimeout(300);
  ok('"Riduci" torna alla piantina intera', await p.evaluate(() => !mapZoom && mapWrap.scrollWidth <= mapWrap.clientWidth + 1));
  // disposizione libera: stesse interazioni
  await p.evaluate(() => { enterFreeEdit(); saveFreeLayout(); closeModal('aisleM'); goToTab('map'); mapToggleZoom(); mapSelect(1); }); await p.waitForTimeout(400);
  ok('disposizione libera: ingrandimento ed evidenza funzionano', await p.evaluate(() => mapZoom && mapSel === 1 && !!document.querySelector('.map-step.sel')) && await vis(1));
  await done();
})();
