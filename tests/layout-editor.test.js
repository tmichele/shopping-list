const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  await p.evaluate(() => { showSettings(); showAisleMap(); }); await p.waitForTimeout(300);
  ok('anteprima a griglia: stesso disegno della Mappa (scaffali grigi, niente vecchi blocchi)', await p.evaluate(() => document.querySelectorAll('#aisleMapBody svg rect[fill="#8D8D8D"]').length > 4 && !document.querySelector('#aisleMapBody .amap-aisle')));
  ok('titolo e pulsante Chiudi in anteprima', await p.evaluate(() => aisleMT.textContent.includes('Disposizione delle corsie') && aisleClose.style.display !== 'none'));
  // l'anteprima segue il numero di corsie per fila anche prima di salvarlo
  const cols = n => p.evaluate(n => { aColsI.value = n; renderAisleMap(); return new Set([...document.querySelectorAll('#aisleMapBody svg rect[fill="#fff"]')].map(r => r.getAttribute('x'))).size; }, n);
  ok('anteprima aggiornata col valore non ancora salvato', (await cols(3)) !== (await cols(1)), [await cols(3), await cols(1)]);
  await p.evaluate(() => { aColsI.value = 2; });
  // editor a griglia
  await p.evaluate(() => enterAisleEdit()); await p.waitForTimeout(200);
  ok('editor a griglia: titolo "Modifica", niente terzo pulsante Chiudi', await p.evaluate(() => aisleMT.textContent.includes('Modifica') && aisleClose.style.display === 'none'));
  await p.evaluate(() => { aisleEditing = false; renderAisleMap(); });
  // editor libero
  await p.evaluate(() => enterFreeEdit()); await p.waitForTimeout(300);
  const e1 = await p.evaluate(() => ({ shelves: document.querySelectorAll('#fedShelves i').length, close: aisleClose.style.display, title: aisleMT.textContent, bg: getComputedStyle(fedCv).backgroundColor, exits: [...document.querySelectorAll('#aisleM .mb')].filter(b => b.offsetParent).map(b => b.textContent.trim()) }));
  ok('editor libero: scaffali disegnati tra le corsie', e1.shelves > 4, e1.shelves);
  ok('editor libero: due sole uscite, Salva e Annulla', e1.close === 'none' && e1.exits.length === 2 && e1.title.includes('Modifica'), e1.exits);
  // trascinare una corsia sposta anche i suoi scaffali
  const before = await p.evaluate(() => fedShelves.innerHTML);
  const box = await (await p.$('#fedS-0')).boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2 - 30, { steps: 5 });
  const during = await p.evaluate(() => fedShelves.innerHTML);
  await p.mouse.up(); await p.waitForTimeout(200);
  ok('durante il trascinamento gli scaffali si aggiornano', during !== before);
  // una zona ha il suo colore
  await p.evaluate(() => freeAddShape('BF')); await p.waitForTimeout(200);
  ok('zone colorate come sulla Mappa', await p.evaluate(() => getComputedStyle(document.querySelector('.fed-shape.zone')).backgroundColor === 'rgb(123, 31, 162)'));
  await p.evaluate(() => saveFreeLayout()); await p.waitForTimeout(300);
  ok('dopo il salvataggio: anteprima libera con Chiudi di nuovo visibile', await p.evaluate(() => aisleClose.style.display !== 'none' && !!document.querySelector('#aisleMapBody svg') && aisleMT.textContent.includes('Disposizione delle corsie')));
  await done();
})();
