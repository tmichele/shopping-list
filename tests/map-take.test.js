const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'], cart: [0, 1, 2, 8] });   // Latte e Yogurt in corsia 3, Pane in 1, Birra ×6 in 5
  await p.evaluate(() => { products.push(applyStore({ id: 'x1', n: 'Latte scremato', a: '', c: 'Altro', pr: 1, no: '', se: '', ph: '', th: 0 })); cart.x1 = { qty: 1 }; saveLocal(); render(); goToTab('map'); });
  await p.waitForTimeout(400);
  const view = () => p.evaluate(() => ({ items: [...document.querySelectorAll('.ms-item')].map(e => e.dataset.id), steps: document.querySelectorAll('.map-step').length, pins: document.querySelectorAll('.map-pin').length, badge: lB.textContent, sub: document.querySelector('#maC .sug-sub').textContent }));
  const v0 = await view();
  ok('ogni prodotto delle tappe ha la sua spunta da 44 px con etichetta', v0.items.length === 5 && await p.evaluate(() => [...document.querySelectorAll('.ms-take')].every(b => b.getBoundingClientRect().width >= 44 && b.getBoundingClientRect().height >= 44 && /^Segna .+ come preso$/.test(b.getAttribute('aria-label')))), v0.items);
  ok('quantità visibile accanto al prodotto', await p.evaluate(() => document.querySelector('.ms-item[data-id="p2"]').textContent.includes('×6')));
  // prendo il pane (unico prodotto della sua tappa): la tappa sparisce
  const h0 = await p.evaluate(() => history.length);
  await p.tap('.ms-item[data-id="p1"] .ms-take'); await p.waitForTimeout(700);
  const v1 = await view();
  ok('spunta dalla Mappa: acquisto registrato come dalla Lista', await p.evaluate(h0 => history.length === h0 + 1 && !cart.p1 && pantry.p1 && pantry.p1.qty === 1, h0));
  ok('la tappa svuotata sparisce da elenco e piantina, badge aggiornato', v1.steps === v0.steps - 1 && v1.pins === v0.pins - 1 && v1.badge === '4' && !v1.items.includes('p1'), v1);
  ok('si resta sulla Mappa', await p.evaluate(() => currentTab === 'map' && maP.classList.contains('active')));
  // Annulla
  await p.tap('.toast-act'); await p.waitForTimeout(500);
  ok('Annulla rimette prodotto e tappa', (await view()).steps === v0.steps && await p.evaluate(() => !!cart.p1));
  // tappa con due prodotti: prendendone uno la tappa resta
  await p.tap('.ms-item[data-id="p0"] .ms-take'); await p.waitForTimeout(700);
  const v2 = await view();
  ok('tappa con più prodotti: ne resta uno e la tappa rimane', v2.steps === v0.steps && v2.items.includes('p8') && !v2.items.includes('p0'), v2.items);
  // doppio tocco: un solo acquisto
  const h1 = await p.evaluate(() => history.length);
  await p.evaluate(() => { const b = document.querySelector('.ms-item[data-id="p2"] .ms-take'); b.click(); b.click(); }); await p.waitForTimeout(700);
  ok('doppio tocco: un solo acquisto', await p.evaluate(h1 => history.length === h1 + 1, h1));
  // prodotto senza corsia (dedotta): chiede dove l'hai trovato, anche dalla Mappa
  await p.tap('.ms-item[data-id="x1"] .ms-take'); await p.waitForTimeout(700);
  ok('prodotto con corsia dedotta: si apre "Dove l\'hai trovato?"', await p.evaluate(() => foundM.classList.contains('active') && foundOpts.textContent.includes('Corsia 3')));
  await p.tap('#foundOpts .mb'); await p.waitForTimeout(300);
  ok('conferma dalla Mappa: corsia salvata', await p.evaluate(() => products.find(x => x.id === 'x1').a === '3'));
  // con evidenza e ingrandimento attivi non si rompe nulla
  await p.evaluate(() => { mapToggleZoom(); mapSelect(0); }); await p.waitForTimeout(200);
  await p.tap('.ms-take'); await p.waitForTimeout(700);
  ok('con piantina ingrandita e tappa evidenziata: spunta ok, evidenza azzerata, zoom conservato', await p.evaluate(() => mapSel === null && mapZoom === true && !document.querySelector('.map-step.sel')));
  // modalità spesa: avanzamento e "sei qui" seguono le spunte fatte dalla Mappa
  await p.evaluate(() => { mapToggleZoom(); cart.p3 = { qty: 1 }; cart.p4 = { qty: 1 }; saveLocal(); render(); goToTab('list'); startShopMode(); goToTab('map'); }); await p.waitForTimeout(300);
  await p.tap('.ms-take'); await p.waitForTimeout(700);
  ok('in modalità spesa: avanzamento e "sei qui" aggiornati dalla Mappa', await p.evaluate(() => shop.done === 1 && !!shop.at && document.querySelector('#maC .sug-sub').textContent.includes('ancora da fare')));
  // ultimo prodotto: la Mappa resta coerente a lista vuota
  for (let i = 0; i < 6; i++) { if (!(await p.$('.ms-take'))) break; await p.tap('.ms-take'); await p.waitForTimeout(650); }
  ok('finiti i prodotti: nessuna tappa e messaggio chiaro', await p.evaluate(() => Object.keys(cart).length === 0 && document.querySelectorAll('.map-step').length === 0 && document.querySelector('#maC .sug-sub').textContent.includes('Nessun percorso')));
  await done();
})();
