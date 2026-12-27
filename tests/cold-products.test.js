// Prodotti da tenere al freddo: le corsie e zone "al freddo" si elencano nelle
// Impostazioni del negozio; nel percorso quelle tappe si prendono per ultime.
const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [] });
  // piantina libera: corsie 1, 3, 5, 7 in fila (la 1 vicino all'ingresso a Sud-Est) e banco frigo a Ovest
  await p.evaluate(() => {
    localStorage.setItem('aFree', JSON.stringify({ w: 360, h: 240, shapes: [{ n: 1, x: 297, y: 60, w: 28, h: 120 }, { n: 3, x: 232, y: 60, w: 28, h: 120 }, { n: 5, x: 167, y: 60, w: 28, h: 120 }, { n: 7, x: 102, y: 60, w: 28, h: 120 }, { n: 'BF', x: 20, y: 80, w: 40, h: 60 }] }));
    localStorage.setItem('aMode', 'free'); loadAisleLayout();
    products = [['c1', 'Biscotti', '1'], ['c3', 'Latte fresco', '3'], ['c5', 'Pasta', '5'], ['c7', 'Detersivo', '7'], ['cb', 'Mozzarella', 'BF'], ['cx', 'Pizza surgelata', '']]
      .map(([id, n, a]) => ({ id, n, a, a0: a, c: 'Varie', pr: 1, no: '', se: 'C', se0: 'C' }));
    saveLocal(); mapTab = true; applyMapTab(); showSettings();
  });
  await p.waitForTimeout(250);
  const order = () => p.evaluate(() => { clearFreeTourPin(); const r = getFreeRoute(); return r ? r.order.map(o => o.key + (o.cold ? '❄' : '')) : null; });
  const setCart = ids => p.evaluate(ids => { cart = {}; ids.forEach(id => { cart[id] = { qty: 1 }; }); saveLocal(); render(); }, ids);

  ok('Impostazioni → Negozio: l\'elenco parte dai banchi refrigerati più comuni', await p.evaluate(() => coldI.value === 'BF, BP, GA, MA, SU' && !coldI.disabled && coldI.getBoundingClientRect().right <= innerWidth));
  ok('un prodotto al banco frigo è al freddo, uno in corsia no', await p.evaluate(() => isCold(products.find(x => x.id === 'cb')) && !isCold(products.find(x => x.id === 'c3'))));

  // senza corsie fredde in lista: giro normale, la 1 (vicino all'ingresso) per prima
  await setCart(['c1', 'c3', 'c5', 'c7']);
  let o = await order();
  ok('nessuna tappa fredda: si parte dalla corsia vicina all\'ingresso', o[0] === '1' && !o.join().includes('❄'), o);

  // la corsia 1 diventa "al freddo"
  await p.fill('#coldI', 'bf, su , 1 ; 1'); await p.tap('#coldI + button'); await p.waitForTimeout(300);
  const sv = await p.evaluate(() => ({ val: coldI.value, raw: localStorage.getItem('aCold'), toast: tt.textContent, cold: isCold(products.find(x => x.id === 'c1')) }));
  ok('elenco salvato: ripulito, senza doppioni, zone prima e corsie poi', sv.val === 'BF, SU, 1' && JSON.parse(sv.raw).sort().join() === '1,BF,SU' && sv.toast.includes('BF') && sv.cold, sv);
  o = await order();
  ok('la corsia al freddo, pur essendo la più vicina all\'ingresso, ora è l\'ultima tappa', o[o.length - 1] === '1❄' && o.length === 4, o);
  await p.evaluate(() => { hideSettings(); goToTab('list'); }); await p.waitForTimeout(250);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#lC .li')].map(r => [r.dataset.id, r.textContent.includes('❄️')]));
  ok('in Lista: fiocco sulle voci al freddo, in fondo all\'elenco', rows[rows.length - 1][0] === 'c1' && rows[rows.length - 1][1] && rows.slice(0, -1).every(r => !r[1]), rows);
  await p.evaluate(() => goToTab('map')); await p.waitForTimeout(350);
  ok('Mappa: tappa segnata con il fiocco e nota "Freddo verso la fine"', await p.evaluate(() => { const st = [...document.querySelectorAll('#maP .map-step')]; return st[st.length - 1].textContent.includes('❄️') && maP.textContent.includes('Freddo verso la fine'); }));

  // scelta sul singolo prodotto: vince sull'elenco
  await p.evaluate(() => { goToTab('catalog'); showProductForm('c3'); }); await p.waitForTimeout(250);
  ok('scheda prodotto: la casella parte da ciò che dice la corsia (3 = non al freddo)', await p.evaluate(() => fFr.checked === false && fFr.checkVisibility()));
  await p.tap('#fFr'); await p.evaluate(() => saveProduct()); await p.waitForTimeout(250);
  ok('spuntata a mano: il prodotto è al freddo anche se la corsia non lo è, e resta salvato', await p.evaluate(() => { const x = products.find(q => q.id === 'c3'); return x.fr === 1 && isCold(x) && JSON.parse(localStorage.getItem('lPr')).c3.fr === 1; }));
  o = await order();
  ok('le due tappe fredde (1 e 3) chiudono il giro', o.slice(-2).every(x => x.includes('❄')) && o.slice(0, 2).every(x => !x.includes('❄')), o);
  await p.evaluate(() => { showProductForm('c1'); }); await p.waitForTimeout(200);
  ok('prodotto in corsia al freddo: casella già spuntata', await p.evaluate(() => fFr.checked === true));
  await p.tap('#fFr'); await p.evaluate(() => saveProduct()); await p.waitForTimeout(250);
  ok('tolta a mano: quel prodotto non è al freddo anche se la corsia lo è', await p.evaluate(() => { const x = products.find(q => q.id === 'c1'); return x.fr === 0 && !isCold(x); }));
  await p.evaluate(() => { showProductForm(); }); await p.waitForTimeout(200);
  await p.fill('#fA', 'su'); await p.waitForTimeout(100);
  ok('prodotto nuovo: scrivendo una zona al freddo la casella si spunta da sola', await p.evaluate(() => fFr.checked === true));
  await p.evaluate(() => { fN.value = 'Piselli'; fC.value = 'Surgelati'; saveProduct(); }); await p.waitForTimeout(250);
  ok('e se non la si tocca non viene salvata una scelta: segue la corsia', await p.evaluate(() => { const x = products.find(q => q.n === 'Piselli'); return x && x.fr == null && isCold(x); }));

  // elenco vuoto, e viaggio dell'elenco con la piantina
  await p.evaluate(() => { showSettings(); coldI.value = ''; saveColdAisles(); }); await p.waitForTimeout(250);
  ok('elenco vuoto: nessuna corsia al freddo (restano le scelte sui singoli prodotti)', await p.evaluate(() => coldI.value === '' && !isCold(products.find(x => x.id === 'cb')) && isCold(products.find(x => x.id === 'c3'))));
  ok('l\'elenco fa parte della piantina: sincronizzazione, backup e piantina condivisa', await p.evaluate(() => layoutFromLocal(curStore).cold === '[]' && isLayoutKey('aCold') && buildPlan().layout.cold === '[]'));
  await p.evaluate(() => { layoutToLocal(curStore, Object.assign(layoutFromLocal(curStore), { cold: '["7"]', ts: Date.now() })); renderStoreUI(); }); await p.waitForTimeout(150);
  ok('una piantina ricevuta porta il suo elenco', await p.evaluate(() => coldI.value === '7' && isCold(products.find(x => x.id === 'c7'))));
  // piantina a griglia (senza percorso calcolato): le corsie al freddo scendono in fondo alla Lista
  await p.evaluate(() => { localStorage.removeItem('aFree'); localStorage.removeItem('aMode'); loadAisleLayout(); clearFreeTourPin(); products.forEach(x => { delete x.fr; }); localStorage.setItem('aCold', '["3"]'); hideSettings(); cart = { c1: { qty: 1 }, c3: { qty: 1 }, c5: { qty: 1 }, c7: { qty: 1 }, cb: { qty: 1 } }; saveLocal(); goToTab('list'); });
  await p.waitForTimeout(300);
  const grid = await p.evaluate(() => ({ free: freeModeActive(), ids: [...document.querySelectorAll('#lC .li')].map(r => r.dataset.id) }));
  ok('griglia: la corsia al freddo (3) viene dopo le altre corsie e prima dei banchi', !grid.free && grid.ids.join() === 'c1,c5,c7,c3,cb', grid);
  await p.evaluate(() => { showSettings(); db = null; });
  // utilizzatore: vede l'elenco ma non lo cambia
  await p.evaluate(() => { db = { ref: () => ({ set: () => Promise.resolve(), on() { }, once: () => Promise.resolve({ val: () => null }) }) }; listId = 'demo'; ownerUid = 'altro'; localStorage.removeItem('ownerOf'); window.firebase = { auth: () => ({ currentUser: { uid: 'me' } }) }; applyOwnership(); coldI.value = '1, 2, 3'; saveColdAisles(); });
  await p.waitForTimeout(200);
  ok('utilizzatore: campo bloccato, e anche forzando resta quello del proprietario', await p.evaluate(() => coldI.disabled && coldI.value === '3' && localStorage.getItem('aCold') === '["3"]'));
  await p.evaluate(() => { db = null; });
  await done();
})();
