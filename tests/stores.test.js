const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [0, 1, 2] });
  const pos = id => p.evaluate(id => { const x = products.find(q => q.id === id); return x.a + '|' + (x.se || ''); }, id);
  const saved = id => p.evaluate(id => JSON.parse(localStorage.lPr)[id], id);
  await p.evaluate(() => goToTab('list')); await p.waitForTimeout(200);
  ok('un solo negozio: nessun selettore nella Lista', await p.evaluate(() => !document.querySelector('.store-chip')));
  ok('dati esistenti invariati', (await pos('p0')) === '3|C' && (await saved('p0')).a === '3' && !(await saved('p0')).st);
  // piantina del negozio principale: 4 corsie per fila
  await p.evaluate(() => { showSettings(); aColsI.value = 4; saveAisleCols(); });
  // nuovo negozio
  p.once('dialog', d => d.accept('Coop via Roma'));
  await p.evaluate(() => addStore()); await p.waitForTimeout(300);
  ok('nuovo negozio creato e attivo', await p.evaluate(() => curStore !== 'main' && storeName(curStore) === 'Coop via Roma' && storeSel.options.length === 2));
  ok('eredita le corsie del principale finché non le cambi', (await pos('p0')) === '3|C');
  ok('parte dalla piantina del negozio attivo (4 per fila)', await p.evaluate(() => aisleCols === 4));
  // nel nuovo negozio il latte è in corsia 12, settore Fine; piantina a 3 per fila
  await p.evaluate(() => { hideSettings(); showQuickAisle('p0'); qaA.value = '12'; qaSe.value = 'F'; saveQuickAisle(); showSettings(); aColsI.value = 3; saveAisleCols(); hideSettings(); });
  await p.waitForTimeout(200);
  ok('corsia cambiata nel negozio attivo', (await pos('p0')) === '12|F');
  const sv = await saved('p0');
  ok('salvato come differenza: base intatta, st[negozio] = 12/F', sv.a === '3' && sv.se === 'C' && Object.values(sv.st)[0].a === '12' && Object.values(sv.st)[0].se === 'F', sv);
  // modifica dal form prodotto nel negozio secondario
  await p.evaluate(() => { showProductForm('p1'); fA.value = '20'; saveProduct(); }); await p.waitForTimeout(200);
  const sv1 = await saved('p1');
  ok('form prodotto: corsia salvata per il negozio attivo, nome e prezzo intatti', (await pos('p1')) === '20|I' && sv1.a === '1' && Object.values(sv1.st)[0].a === '20' && sv1.n === 'Pane integrale' && sv1.pr === 2.1, sv1);
  // migrazione nel negozio secondario
  p.once('dialog', d => d.accept());
  await p.evaluate(() => { showSettings(); migFrom.value = '5'; migTo.value = '15'; migrateAisle(); hideSettings(); }); await p.waitForTimeout(200);
  ok('migrazione corsie limitata al negozio attivo', (await pos('p2')) === '15|' && (await saved('p2')).a === '5');
  // la Lista segue le nuove corsie e mostra il selettore
  await p.evaluate(() => goToTab('list')); await p.waitForTimeout(200);
  ok('selettore negozio nella Lista', await p.evaluate(() => document.querySelector('.store-chip')?.textContent.includes('Coop via Roma')));
  ok('la Lista usa le corsie del negozio attivo', await p.evaluate(() => [...document.querySelectorAll('#lC .ahb')].map(e => e.textContent).join() === '12,15,20'), await p.evaluate(() => [...document.querySelectorAll('#lC .ahb')].map(e => e.textContent).join()));
  // torno al principale dal selettore
  await p.tap('.store-chip'); await p.waitForTimeout(300);
  await p.tap('#storeList button:first-child'); await p.waitForTimeout(300);
  ok('negozio principale: corsie originali', (await pos('p0')) === '3|C' && (await pos('p1')) === '1|I' && (await pos('p2')) === '5|');
  ok('negozio principale: la sua piantina (4 per fila)', await p.evaluate(() => aisleCols === 4));
  ok('Lista riordinata sulle corsie del principale', await p.evaluate(() => [...document.querySelectorAll('#lC .ahb')].map(e => e.textContent).sort().join() === '1,3,5'));
  // modifica nel principale non tocca l'altro negozio
  await p.evaluate(() => { showQuickAisle('p0'); qaA.value = '8'; qaSe.value = ''; saveQuickAisle(); });
  const sv2 = await saved('p0');
  ok('modifica nel principale: cambia la base, non l\'altro negozio', sv2.a === '8' && Object.values(sv2.st)[0].a === '12', sv2);
  // ricarica: negozio attivo e posizioni conservati
  await p.evaluate(() => setCurStore(Object.keys(stores)[0])); await p.reload(); await p.waitForTimeout(600);
  ok('dopo la ricarica: negozio attivo, corsie e piantina conservati', await p.evaluate(() => storeName(curStore) === 'Coop via Roma' && aisleCols === 3) && (await pos('p0')) === '12|F');
  // rinomina ed elimina
  p.once('dialog', d => d.accept('Coop centro'));
  await p.evaluate(() => renameStore());
  ok('rinomina', await p.evaluate(() => storeName(curStore) === 'Coop centro'));
  p.once('dialog', d => d.accept());
  await p.evaluate(() => deleteStore()); await p.waitForTimeout(300);
  const sv3 = await saved('p0');
  ok('elimina: torna al principale, toglie le sue corsie e la sua piantina', await p.evaluate(() => curStore === 'main' && Object.keys(stores).length === 0 && !Object.keys(localStorage).some(k => k.includes('@'))) && !sv3.st && sv3.a === '8', sv3);
  ok('i prodotti restano tutti a catalogo', await p.evaluate(() => products.length === 10));
  await done();
})();
