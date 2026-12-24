const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [] });
  const dictate = t => p.evaluate(t => { vcFinalText = t; $('vcM').classList.add('active'); finishVoiceInput(); }, t);
  await p.evaluate(() => goToTab('list'));
  await dictate('latte intero, due yogurt alla frutta, cacciavite');
  await p.waitForTimeout(300);
  const it = await p.evaluate(() => vcItems.map(x => ({ raw: x.raw, qty: x.qty, match: x.matchId, create: !!x.create, neu: x.neu })));
  ok('prodotto esistente riconosciuto, nessuna proposta di creazione', it[0].match === 'p0' && !it[0].create);
  const yo = it.find(x => x.raw === 'yogurt alla frutta'), ca = it.find(x => x.raw === 'cacciavite');
  console.log('   voci:', JSON.stringify(it.map(x => [x.raw, x.match, x.create])));
  // "latte scremato" può essere riconosciuto come Latte intero (stesso matching di prima): verifico le voci davvero nuove
  ok('non a catalogo: proposta di creazione con campi dedotti', yo && yo.create && yo.neu.n === 'Yogurt alla frutta' && yo.neu.c === 'Latticini' && yo.neu.a === '3' && yo.neu.pr === 1.6 && yo.neu.from[0] === 'Yogurt greco', yo && yo.neu);
  ok('settore dedotto dal prodotto più simile', yo.neu.se === 'F');
  ok('senza prodotti simili: proposta con soli nome e campi vuoti', ca && ca.create && ca.neu.n === 'Cacciavite' && ca.neu.c === '' && ca.neu.a === '' && ca.neu.from.length === 0, ca && ca.neu);
  ok('il pulsante dichiara i nuovi prodotti', await p.evaluate(() => /nuov[oi] prodott[oi]/.test(document.querySelector('#vcActions .mb').textContent)), await p.evaluate(() => document.querySelector('#vcActions .mb').textContent));
  await p.evaluate(() => { document.querySelector('#vcM .md').scrollTop = 9999; }); await p.waitForTimeout(150);
  // correggo a mano la corsia del cacciavite e rinuncio a crearne uno? No: correggo e creo
  const iCa = it.indexOf(ca), iYo = it.indexOf(yo);
  await p.evaluate(i => { const row = document.querySelectorAll('#vcList .rc-row')[i]; const ins = row.querySelectorAll('.vc-new input'); ins[1].value = 'Casa'; ins[1].dispatchEvent(new Event('input')); ins[2].value = '9'; ins[2].dispatchEvent(new Event('input')); }, iCa);
  const before = await p.evaluate(() => products.length);
  await p.tap('#vcActions .mb'); await p.waitForTimeout(400);
  const after = await p.evaluate(() => ({ n: products.length, yo: products.find(x => x.n === 'Yogurt alla frutta'), ca: products.find(x => x.n === 'Cacciavite'), cart: JSON.parse(JSON.stringify(cart)), saved: Object.values(JSON.parse(localStorage.lPr)).filter(x => ['Yogurt alla frutta', 'Cacciavite'].includes(x.n)).length }));
  ok('prodotti creati a catalogo con i campi proposti', after.yo && after.yo.c === 'Latticini' && after.yo.a === '3' && after.yo.se === 'F' && after.yo.pr === 1.6 && after.saved === 2, after.yo);
  ok('correzioni manuali rispettate', after.ca && after.ca.c === 'Casa' && after.ca.a === '9', after.ca);
  ok('nuovi prodotti aggiunti alla Lista con la quantità', after.cart[after.yo.id] && after.cart[after.yo.id].qty === 2 && after.cart[after.ca.id] && !!after.cart.p0);
  ok('compaiono in Lista nella corsia giusta', await p.evaluate(() => [...document.querySelectorAll('#lC .as')].some(a => a.querySelector('.ahb').textContent === '9' && a.textContent.includes('Cacciavite'))));
  // "Non creare": la voce resta segnalata e non viene aggiunta
  await dictate('trapano'); await p.waitForTimeout(200);
  await p.tap('#vcList .vc-mk'); await p.waitForTimeout(150);
  ok('"Non creare" toglie la proposta', await p.evaluate(() => !vcItems[0].create && !document.querySelector('.vc-new')));
  const n1 = await p.evaluate(() => products.length);
  await p.tap('#vcActions .mb'); await p.waitForTimeout(300);
  ok('voce non creata: nessun prodotto nuovo, segnalata', await p.evaluate(n1 => products.length === n1 && tt.textContent.includes('Non a catalogo'), n1));
  // stessa dettatura due volte: non crea doppioni
  await dictate('yogurt alla frutta'); await p.waitForTimeout(200);
  ok('prodotto appena creato ora viene riconosciuto', await p.evaluate(() => !!vcItems[0].matchId && !vcItems[0].create));
  await p.evaluate(() => closeVoiceModal());
  // aggiunta rapida scritta: stesso form precompilato
  await p.evaluate(() => { showQuickAdd(); qaddI.value = 'biscotti al cioccolato'; renderQuickAdd(); quickAddCreate(); }); await p.waitForTimeout(300);
  ok('aggiunta rapida scritta: form precompilato con i campi dedotti', await p.evaluate(() => pM.classList.contains('active') && fN.value === 'Biscotti al cioccolato' && fC.value === 'Colazione' && fA.value === '7'), await p.evaluate(() => [fN.value, fC.value, fA.value, fP.value]));
  await done();
})();
