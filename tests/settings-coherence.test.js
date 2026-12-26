const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['suggestTab', 'mapTab'] });
  const shown = id => p.evaluate(id => getComputedStyle(document.getElementById(id)).display !== 'none', id);
  await p.evaluate(() => { goToTab('pantry'); showSettings(); }); await p.waitForTimeout(200);
  ok('nelle Impostazioni nessun tab è evidenziato', await p.evaluate(() => document.querySelectorAll('.tab.active').length === 0));
  await p.tap('#t1'); await p.waitForTimeout(300);
  ok('toccare un tab chiude le Impostazioni e mostra solo quella pagina', await p.evaluate(() => sS.style.display === 'none' && cP.classList.contains('active') && document.querySelectorAll('.page.active').length === 1 && t1.classList.contains('active')));
  // opzioni visibili solo quando hanno effetto
  await p.evaluate(() => showSettings()); await p.waitForTimeout(200);
  ok('griglia: "Corsie per fila" visibile', (await shown('aColsRow')) && !(await shown('aColsFree')));
  ok('Suggeriti acceso: soglia dei giorni visibile', await shown('maxSinceRow'));
  await p.tap('#sugI'); await p.waitForTimeout(150);
  ok('Suggeriti spento: soglia dei giorni nascosta', !(await shown('maxSinceRow')));
  ok('Dispensa accesa: soglie e stima consumo visibili', (await shown('thRow')) && (await shown('ceRow')));
  await p.tap('#paI'); await p.waitForTimeout(150);
  ok('Dispensa spenta: soglie e stima consumo nascoste', !(await shown('thRow')) && !(await shown('ceRow')));
  ok('spegnere un tab non porta via dalle Impostazioni', await p.evaluate(() => sS.style.display === 'block'));
  await p.tap('#paI'); await p.tap('#sugI'); await p.waitForTimeout(150);
  // disposizione libera: "Corsie per fila" non serve
  await p.evaluate(() => { showAisleMap(); enterFreeEdit(); saveFreeLayout(); closeModal('aisleM'); }); await p.waitForTimeout(300);
  ok('disposizione libera: "Corsie per fila" nascosto, con spiegazione', !(await shown('aColsRow')) && (await shown('aColsFree')));
  await p.evaluate(() => { showAisleMap(); switchToGridMode(); closeModal('aisleM'); }); await p.waitForTimeout(300);
  ok('tornando alla griglia ricompare', (await shown('aColsRow')) && !(await shown('aColsFree')));
  // tab nascosto mentre era quello attivo: alla chiusura si arriva sulla Lista
  await p.evaluate(() => { hideSettings(); goToTab('map'); showSettings(); }); await p.tap('#mapI'); await p.waitForTimeout(150);
  await p.tap('.ss-close'); await p.waitForTimeout(200);
  ok('chiudendo dopo aver nascosto il tab in uso si arriva sulla Lista', await p.evaluate(() => currentTab === 'list' && lP.classList.contains('active') && sS.style.display === 'none'));
  // Statistiche: dal pulsante indietro si torna alle Impostazioni, da un tab si esce
  await p.evaluate(() => { showSettings(); openStats(); }); await p.waitForTimeout(200);
  await p.tap('#t2'); await p.waitForTimeout(200);
  ok('dalle Statistiche un tab porta alla sua pagina', await p.evaluate(() => currentTab === 'list' && !stP.classList.contains('active')));
  // linguaggio: niente termini tecnici in vista
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(200);
  const w = await p.evaluate(() => ({ sums: [...document.querySelectorAll('#sS > .ss-card > details > summary')].map(x => x.textContent), out: outBtn.textContent, advOpen: fbAdv.open, advIn: !!fbAdv.querySelector('#fI'), visible: [...document.querySelectorAll('#sS summary, #sS button, #sS .ss-g')].filter(e => e.offsetParent && !e.closest('#fbAdv')).map(e => e.textContent).join(' | ') }));
  ok('"Sincronizzazione" senza nomi tecnici; "Esci da questa lista" al posto di "account"', w.sums.some(x => x.trim() === '☁️ Sincronizzazione') && w.out.includes('Esci da questa lista') && !/Firebase|account/i.test(w.visible), w);
  ok('la configurazione del server sta chiusa dentro "Per esperti"', w.advIn && w.advOpen === false, w);
  await done();
})();
