const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab'], cart: [0, 1] });
  // tre prodotti senza corsia: nome simile, sola categoria, nessun indizio
  await p.evaluate(() => {
    const add = (id, n, c) => { products.push(applyStore({ id, n, a: '', c, pr: 1, no: '', se: '', ph: '', th: 0 })); cart[id] = { qty: 1 }; };
    add('x1', 'Latte scremato', 'Altro');        // simile a "Latte intero" (corsia 3)
    add('x2', 'Sgrassatore', 'Casa');            // stessa categoria di "Detersivo piatti" (corsia 9)
    add('x3', 'Zzz qqq', 'Categoria nuova');     // nessun indizio
    saveLocal(); render(); goToTab('list');
  });
  await p.waitForTimeout(300);
  const g = await p.evaluate(() => ['x1', 'x2', 'x3'].map(id => guessAisle(products.find(x => x.id === id))));
  ok('nome simile → stessa corsia', g[0] && g[0].a === '3' && g[0].why.includes('Latte intero'), g[0]);
  ok('stessa categoria → corsia della categoria', g[1] && g[1].a === '9' && g[1].why.includes('Casa'), g[1]);
  ok('nessun indizio → nessuna corsia inventata', g[2] === null);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#lC .as')].map(a => ({ aisle: a.querySelector('.ahb').textContent, items: [...a.querySelectorAll('.li')].map(l => l.querySelector('.lnm').textContent + (l.classList.contains('gs') ? '*' : '')) })));
  const inA = (a, n) => (rows.find(r => r.aisle === a) || { items: [] }).items.includes(n);
  ok('la voce compare nella corsia dedotta (marcata)', inA('3', 'Latte scremato*') && inA('9', 'Sgrassatore*'), rows);
  ok('e anche nel gruppo Senza corsia', inA('—', 'Latte scremato') && inA('—', 'Sgrassatore') && inA('—', 'Zzz qqq'));
  ok('il conteggio prodotti non raddoppia', await p.evaluate(() => document.querySelector('.ls-strip b').textContent === '5' && lB.textContent === '5'));
  ok('prodotti con corsia vera: nessuna voce doppia', await p.evaluate(() => document.querySelectorAll('#lC .li[data-id="p0"]').length === 1));
  // mappa: la corsia dedotta è una tappa
  ok('la Mappa passa dalla corsia dedotta', await p.evaluate(() => { goToTab('map'); const t = [...document.querySelectorAll('.map-step')].map(e => e.textContent); goToTab('list'); return t.some(x => x.includes('Corsia 9') && x.includes('Sgrassatore ❓')); }));
  // acquisto dalla voce gemella → chiede conferma
  await p.tap('#lC .li.gs[data-id="x1"] .ck'); await p.waitForTimeout(600);
  ok('acquisto: si apre "Dove l\'hai trovato?" con la corsia dedotta', await p.evaluate(() => foundM.classList.contains('active') && foundOpts.textContent.includes('Sì, era in Corsia 3')));
  ok('entrambe le voci spariscono dalla Lista', await p.evaluate(() => !cart.x1 && document.querySelectorAll('#lC .li[data-id="x1"]').length === 0));
  await p.tap('#foundOpts .mb'); await p.waitForTimeout(300);
  ok('conferma: la corsia viene salvata sul prodotto', await p.evaluate(() => products.find(x => x.id === 'x1').a === '3' && JSON.parse(localStorage.lPr).x1.a === '3' && !foundM.classList.contains('active')));
  // acquisto con corsia diversa da quella dedotta
  await p.tap('#lC .li[data-id="x2"] .ck'); await p.waitForTimeout(600);
  await p.fill('#foundA', '12'); await p.selectOption('#foundSe', 'F'); await p.tap('#foundM .mb.s'); await p.waitForTimeout(300);
  ok('corsia diversa: salvata quella indicata, con settore', await p.evaluate(() => { const x = products.find(q => q.id === 'x2'); return x.a === '12' && x.se === 'F'; }));
  // prodotto senza indizi: chiede comunque, "Non ora" non salva nulla
  await p.tap('#lC .li[data-id="x3"] .ck'); await p.waitForTimeout(600);
  ok('senza deduzione: chiede comunque la corsia, senza proposta', await p.evaluate(() => foundM.classList.contains('active') && !foundOpts.querySelector('.mb')));
  await p.evaluate(() => [...document.querySelectorAll('#foundM .mb.s')].find(b => b.textContent === 'Non ora').click()); await p.waitForTimeout(200);
  ok('"Non ora": acquisto registrato, prodotto ancora senza corsia', await p.evaluate(() => !cart.x3 && products.find(x => x.id === 'x3').a === '' && pantry.x3.qty === 1));
  // annulla dall'avviso
  await p.evaluate(() => { products.push(applyStore({ id: 'x4', n: 'Latte di soia', a: '', c: 'Altro', pr: 1, no: '', se: '', ph: '', th: 0 })); cart.x4 = { qty: 2 }; saveLocal(); render(); });
  await p.tap('#lC .li[data-id="x4"] .ck'); await p.waitForTimeout(600);
  await p.tap('#foundM .mb-del'); await p.waitForTimeout(400);
  ok('"Annulla l\'acquisto" rimette il prodotto in Lista', await p.evaluate(() => cart.x4 && cart.x4.qty === 2 && !foundM.classList.contains('active')));
  // modalità spesa: "dove ho preso l'ultimo prodotto"
  await p.evaluate(() => startShopMode()); await p.waitForTimeout(300);
  await p.evaluate(() => shopTake('p1')); await p.waitForTimeout(600);            // Pane, corsia 1
  await p.evaluate(() => shopTake('x4')); await p.waitForTimeout(600);
  ok('modalità spesa: propone anche la corsia dell\'ultimo prodotto preso', await p.evaluate(() => foundOpts.textContent.includes('Era in Corsia 1')), await p.evaluate(() => foundOpts.textContent));
  await p.evaluate(() => foundOpts.querySelector('.mb.s').click()); await p.waitForTimeout(300);
  ok('scelta "qui": corsia 1 salvata e posizione aggiornata', await p.evaluate(() => products.find(x => x.id === 'x4').a === '1' && shop.at.key === '1'));
  await done();
})();
