const { open, answer } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  let native = 0; p.on('dialog', d => { native++; d.dismiss(); });
  ok('nessuna chiamata a confirm() o prompt() del browser nel codice', await p.evaluate(() => { const src = [...document.scripts].map(s => s.textContent).join('\n').replace(/askConfirm\(/g, ''); return !/\bconfirm\(/.test(src) && !/\bprompt\(/.test(src); }));
  // conferma distruttiva: pannello dell'app, pulsante esplicito e rosso
  await p.evaluate(() => { showSettings(); resetCart(); }); await p.waitForSelector('#dlgM.active');
  const d1 = await p.evaluate(() => ({ title: dlgT.textContent, text: dlgX.textContent, ok: dlgOk.textContent, danger: dlgOk.classList.contains('d'), input: getComputedStyle(dlgI).display, role: dlgM.getAttribute('role'), h: Math.round(dlgOk.getBoundingClientRect().height) }));
  ok('"Svuota la Lista": titolo, spiegazione e pulsante che dice cosa succede', d1.title.includes('Svuota la Lista') && d1.text.includes('Catalogo') && d1.ok === 'Svuota' && d1.danger && d1.input === 'none' && d1.role === 'alertdialog' && d1.h >= 44, d1);
  await answer(p, false);
  ok('Annulla: la Lista resta', await p.evaluate(() => Object.keys(cart).length === 4 && !dlgM.classList.contains('active')));
  await p.evaluate(() => { resetCart(); }); await p.waitForSelector('#dlgM.active');
  await p.evaluate(() => dlgM.dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(150);
  ok('toccare fuori dal pannello equivale ad Annulla', await p.evaluate(() => Object.keys(cart).length === 4 && !dlgM.classList.contains('active')));
  await p.evaluate(() => { resetCart(); }); await answer(p, true);
  ok('Conferma: la Lista viene svuotata', await p.evaluate(() => Object.keys(cart).length === 0));
  // eliminazione prodotto: il nome compare nel testo
  await p.evaluate(() => { hideSettings(); showProductForm('p0'); deleteProduct(); }); await p.waitForSelector('#dlgM.active');
  ok('"Elimina prodotto" nomina il prodotto', await p.evaluate(() => dlgX.textContent.includes('"Latte intero"') && dlgOk.textContent === 'Elimina'));
  await answer(p, true); await p.waitForTimeout(200);
  ok('prodotto eliminato dopo la conferma', await p.evaluate(() => !products.find(x => x.id === 'p0')));
  // richiesta di testo: campo con il fuoco, Invio conferma
  await p.evaluate(() => { showSettings(); addStore(); }); await p.waitForSelector('#dlgM.active'); await p.waitForTimeout(150);
  ok('"Nuovo negozio": campo di testo attivo con suggerimento', await p.evaluate(() => getComputedStyle(dlgI).display === 'block' && document.activeElement === dlgI && dlgI.placeholder.includes('Coop') && dlgOk.textContent === 'Crea negozio'));
  await p.fill('#dlgI', 'Conad'); await p.press('#dlgI', 'Enter'); await p.waitForTimeout(300);
  ok('Invio conferma e crea il negozio', await p.evaluate(() => storeName(curStore) === 'Conad'));
  await p.evaluate(() => { renameStore(); }); await p.waitForSelector('#dlgM.active');
  ok('"Rinomina" parte dal nome attuale', await p.evaluate(() => dlgI.value === 'Conad'));
  await answer(p, false);
  ok('Annulla non rinomina', await p.evaluate(() => storeName(curStore) === 'Conad'));
  // costo reale: campo numerico
  await p.evaluate(() => { openStats(); const k = Object.keys(actualCosts)[0]; }); await p.waitForTimeout(200);
  await p.tap('#stC .st-amt-add'); await p.waitForSelector('#dlgM.active');
  ok('"Costo reale": campo numerico con spiegazione', await p.evaluate(() => dlgI.type === 'number' && dlgX.textContent.includes('alla cassa')));
  await answer(p, '42.5'); await p.waitForTimeout(200);
  ok('costo reale salvato', await p.evaluate(() => Object.values(actualCosts).includes(42.5)));
  ok('mai aperta una finestra nativa del browser', native === 0, native);
  await done();
})();
