const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [0, 1, 2, 3, 4, 5, 6, 7] });
  const st = () => p.evaluate(() => ({ on: shop.on, done: shop.done, rows: document.querySelectorAll('#lC .li').length, bar: document.querySelector('#shopBar .sb-t') ? document.querySelector('#shopBar .sb-t').textContent : '', shown: getComputedStyle(shopBar).display }));
  await p.tap('.shop-start'); await p.waitForTimeout(400);
  let s = await st();
  ok('avvio: barra "Prossimo" visibile, 0 di 8', s.on && s.done === 0 && s.rows === 8 && s.bar === 'Prossimo · presi 0 di 8' && s.shown === 'block', s);
  ok('controlli secondari nascosti nelle righe', await p.evaluate(() => !document.querySelector('#lC .qc') && !document.querySelector('#lC .li-more')));
  await p.tap('.sb-take'); await p.waitForTimeout(700);
  s = await st(); ok('"Preso": avanza a 1 di 8', s.done === 1 && s.rows === 7 && s.bar === 'Prossimo · presi 1 di 8', s);
  const h0 = await p.evaluate(() => history.length);
  await p.evaluate(() => { const id = document.querySelector('#lC .li').dataset.id; shopRowTap(id); shopRowTap(id); }); await p.waitForTimeout(700);
  ok('doppio tocco: un solo acquisto registrato', (await p.evaluate(() => history.length)) - h0 === 1 && (await st()).done === 2);
  await p.tap('#lC .li .lnm'); await p.waitForTimeout(700);
  ok('tocco sulla riga = preso', (await st()).done === 3);
  await p.tap('.toast-act'); await p.waitForTimeout(500);
  s = await st(); ok('Annulla riporta indietro prodotto e avanzamento', s.done === 2 && s.rows === 6, s);
  const box = await (await p.$('#lC .li')).boundingBox();
  await p.mouse.move(box.x + 150, box.y + 20); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(300);
  ok('pressione lunga: apre il menu senza spuntare', await p.evaluate(() => rowM.classList.contains('active')) && (await st()).done === 2);
  await p.evaluate(() => closeModal('rowM'));
  await p.reload(); await p.waitForTimeout(600);
  s = await st(); ok('ricarica: modalità e avanzamento conservati', s.on && s.done === 2 && s.rows === 6 && s.shown === 'block', s);
  for (let i = 0; i < 10; i++) { if ((await p.evaluate(() => getComputedStyle(shopBar).display)) === 'none') break; await p.tap('.sb-take'); await p.waitForTimeout(600); }
  ok('fine spesa: schermata "Spesa completata"', await p.evaluate(() => document.querySelector('#lC .et') && document.querySelector('#lC .et').textContent === 'Spesa completata!' && shop.done === 8));
  await p.evaluate(() => goToTab('catalog'));
  ok('uscita automatica cambiando tab a lista vuota', await p.evaluate(() => !shop.on && !document.body.classList.contains('shop')));
  await done();
})();
