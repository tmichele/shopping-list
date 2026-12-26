// Scheda prodotto: subito i campi che servono sempre, il resto in "Altri dettagli".
const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  await p.evaluate(() => { goToTab('catalog'); showProductForm(); }); await p.waitForTimeout(300);
  const n = await p.evaluate(() => { const vis = id => document.getElementById(id).checkVisibility(); return { top: ['fN', 'fA', 'fSe', 'fC'].every(vis), hidden: ['fP', 'fO', 'fTh'].every(id => !vis(id)), open: fMore.open, hint: fMoreH.textContent, save: document.querySelector('#pM .mb').getBoundingClientRect().bottom <= innerHeight, text: pM.textContent }; });
  ok('prodotto nuovo: nome, corsia, punto della corsia e categoria subito; il resto chiuso', n.top && n.hidden && !n.open, n);
  ok('"Altri dettagli" dice cosa contiene, e "Salva" si vede senza scorrere', /prezzo, note, foto/.test(n.hint) && n.save, n.hint);
  ok('niente residui tecnici nei testi', !/auto-restock/i.test(n.text));
  await p.evaluate(() => { fN.value = 'Tonno'; fA.value = '6'; fC.value = 'Conserve'; saveProduct(); }); await p.waitForTimeout(250);
  ok('si salva compilando solo i campi in vista', await p.evaluate(() => { const x = products.find(q => q.n === 'Tonno'); return !!x && x.a === '6' && x.pr === 0; }));
  // prodotto con prezzo: i dettagli si aprono da soli e il titolo li elenca
  await p.evaluate(() => { showProductForm('p0'); }); await p.waitForTimeout(250);
  const e = await p.evaluate(() => ({ open: fMore.open, hint: fMoreH.textContent, pr: fP.value, vis: fP.checkVisibility() }));
  ok('modifica di un prodotto con prezzo: dettagli aperti, titolo "· prezzo"', e.open && e.hint.includes('prezzo') && e.vis && parseFloat(e.pr) > 0, e);
  await p.evaluate(() => { fP.value = '2.9'; fO.value = 'intero, 1 litro'; saveProduct(); }); await p.waitForTimeout(250);
  ok('prezzo e note dentro "Altri dettagli" si salvano come prima', await p.evaluate(() => { const x = products.find(q => q.id === 'p0'); return x.pr === 2.9 && x.no === 'intero, 1 litro'; }));
  // scorta minima: testo chiaro, e sparisce se le soglie sono disattivate
  await p.evaluate(() => { thresholdsEnabled = true; applyThresholds(); showProductForm('p0'); fMore.open = true; }); await p.waitForTimeout(200);
  ok('soglia spiegata a parole ("torna in Lista da solo")', await p.evaluate(() => fThRow.textContent.includes('Scorta minima') && fThRow.textContent.includes('torna in Lista da solo') && fTh.checkVisibility()));
  await p.evaluate(() => { closeModal('pM'); thresholdsEnabled = false; applyThresholds(); showProductForm(); fMore.open = true; }); await p.waitForTimeout(200);
  ok('soglie disattivate: il campo non compare e il titolo non lo cita', await p.evaluate(() => !fTh.checkVisibility() && !fMoreH.textContent.includes('scorta')));
  await done();
})();
