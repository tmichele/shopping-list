const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ cart: [0, 1, 2, 3, 4, 5, 6, 7] });
  // un prodotto senza corsia con corsia dedotta e uno senza indizi
  await p.evaluate(() => { const add = (id, n, c) => { products.push(applyStore({ id, n, a: '', c, pr: 1, no: '', se: '', ph: '', th: 0 })); cart[id] = { qty: 1 }; }; add('x1', 'Latte scremato', 'Latticini'); add('x2', 'Zzz qqq', 'Nuova'); saveLocal(); render(); });
  await p.waitForTimeout(300);
  const m = await p.evaluate(() => {
    const dock = listDock.getBoundingClientRect(), tabs = document.querySelector('.tab-bar').getBoundingClientRect();
    const rows = [...document.querySelectorAll('#lC .li')];
    window.scrollTo(0, document.body.scrollHeight);
    const last = rows[rows.length - 1].getBoundingClientRect();
    window.scrollTo(0, 0);
    return { dockTop: Math.round(dock.top), dockBottom: Math.round(dock.bottom), tabsTop: Math.round(tabs.top), lastBottom: Math.round(last.bottom), firstTop: Math.round(rows[0].getBoundingClientRect().top), strip: document.querySelector('.ls-strip').textContent, groups: document.querySelectorAll('#lC .as').length, buttons: [...listDock.querySelectorAll('button')].map(b => ({ t: b.textContent, h: Math.round(b.getBoundingClientRect().height) })) };
  });
  ok('barra in basso sopra i tab, con Aggiungi e Inizia spesa da almeno 44 px', m.dockBottom <= m.tabsTop + 1 && m.buttons.length === 2 && m.buttons.every(b => b.h >= 44), m.buttons);
  ok('scorrendo in fondo, l\'ultima riga resta sopra la barra (niente controlli coperti)', m.lastBottom <= m.dockTop, { last: m.lastBottom, dock: m.dockTop });
  ok('intestazione compatta: primo prodotto entro 200 px', m.firstTop <= 200, m.firstTop);
  ok('riepilogo su una riga', /^10 prodotti · 15 pezzi · €[\d.]+ stima · \d+ corsie$/.test(m.strip), m.strip);
  // corsie 1,2,3,4,5,7,9 + BF = 8; "Senza corsia" e la voce doppia non contano
  ok('"corsie" conta solo corsie e zone da visitare', m.strip.includes('· 8 corsie') && m.groups === 9, { strip: m.strip, gruppi: m.groups });
  await p.tap('#dockGo'); await p.waitForTimeout(300);
  ok('"Inizia spesa" dalla barra avvia la modalità spesa e la barra sparisce', await p.evaluate(() => shop.on && getComputedStyle(listDock).display === 'none'));
  await p.evaluate(() => { endShopMode(); Object.keys(cart).forEach(k => delete cart[k]); saveLocal(); render(); }); await p.waitForTimeout(200);
  ok('lista vuota: resta solo "Aggiungi"', await p.evaluate(() => getComputedStyle(dockGo).display === 'none' && getComputedStyle(addFab).display !== 'none'));
  await p.tap('#addFab'); await p.waitForTimeout(300);
  ok('"Aggiungi" apre il pannello di aggiunta rapida', await p.evaluate(() => addM.classList.contains('active')));
  await done();
})();
