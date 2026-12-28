// Nuovo prodotto da una foto: codice a barre → dati del prodotto, oppure nome letto
// dall'etichetta; la scheda si apre precompilata e chiede la corsia.
// Nessuna chiamata esterna: lettore di codici, Open Food Facts e OCR sono simulati.
const { open, answer } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  await p.evaluate(() => {
    window.__calls = [];
    // una "foto" vera (PNG 400x300) per far lavorare ridimensionamento e bitmap
    window.__photo = () => new Promise(res => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 400, 300); c.toBlob(b => res(new File([b], 'foto.png', { type: 'image/png' })), 'image/png'); });
    window.__barcode = '';
    window.BarcodeDetector = class { constructor(o) { window.__calls.push('fmt:' + o.formats.join()); } detect() { return Promise.resolve(window.__barcode ? [{ rawValue: window.__barcode }] : []); } };
    window.__off = null;
    window.fetch = url => { window.__calls.push(String(url)); return window.__off === 'fail' ? Promise.reject(new Error('rete')) : Promise.resolve({ json: () => Promise.resolve(window.__off || { status: 0 }) }); };
    window.__lines = [];
    window.Tesseract = { recognize: () => { window.__calls.push('ocr'); return Promise.resolve({ data: { lines: window.__lines } }); } };
    goToTab('catalog');
  });
  const scan = () => p.evaluate(async () => { await scanProductPhoto(await window.__photo()); }).then(() => p.waitForTimeout(300));
  const form = () => p.evaluate(() => ({ open: pM.classList.contains('active'), title: pT.textContent, n: fN.value, c: fC.value, a: fA.value, o: fO.value, pr: fP.value, photo: formPhoto.slice(0, 22), src: fSrc.checkVisibility() ? fSrc.textContent : '', ask: fAsk.checkVisibility() ? fAsk.textContent : '', askBtn: (fAsk.querySelector('button') || {}).textContent || '', more: fMoreH.textContent, scanning: scanO.style.display }));

  const bar = await p.evaluate(() => { const b = [...document.querySelectorAll('#cP .abtn')]; return { txt: b.map(x => x.textContent), fits: b.every(x => x.getBoundingClientRect().right <= innerWidth && x.getBoundingClientRect().left >= 0), oneRow: new Set(b.map(x => Math.round(x.getBoundingClientRect().top))).size === 1, cam: ppC.getAttribute('capture'), camAcc: ppC.accept, gal: ppF.hasAttribute('capture'), labels: b.map(x => x.getAttribute('aria-label') || x.textContent) }; });
  ok('nel Catalogo: "Scatta", galleria e "Nuovo" su una riga, dentro lo schermo', bar.txt.length === 3 && bar.txt[0].includes('Scatta') && bar.fits && bar.oneRow, bar);
  ok('"Scatta" apre direttamente la fotocamera posteriore; la galleria resta disponibile a parte', bar.cam === 'environment' && bar.camAcc === 'image/*' && bar.gal === false && bar.labels[1].includes('galleria'), bar);
  let clicked = '';
  await p.evaluate(() => { window.__clk = ''; ppC.click = () => { window.__clk += 'C'; }; ppF.click = () => { window.__clk += 'F'; }; });
  await p.tap('#cP .abtn'); await p.tap('#cP .abtn:nth-of-type(2)');
  ok('i due pulsanti aprono ciascuno il suo ingresso', await p.evaluate(() => window.__clk === 'CF'));

  // ---------- 1. codice a barre riconosciuto ----------
  await p.evaluate(() => { window.__barcode = '8001234567890'; window.__off = { status: 1, product: { product_name_it: 'Yogurt bianco intero', brands: 'Fattoria Rossi, Altro', quantity: '2 x 125 g', pnns_groups_1: 'Milk and dairy products' } }; });
  await scan();
  let f = await form();
  ok('codice a barre: scheda nuova con nome e marca, formato nelle note, foto già dentro', f.open && f.title === 'Nuovo Prodotto' && f.n === 'Yogurt bianco intero Fattoria Rossi' && f.o === '2 x 125 g' && f.photo.startsWith('data:image/jpeg') && f.scanning === 'none', f);
  ok('la categoria viene dai prodotti simili del catalogo (Yogurt greco → Latticini)', f.c === 'Latticini', f.c);
  ok('dice da dove vengono i dati', f.src.includes('codice a barre') && f.src.includes('Open Food Facts'), f.src);
  ok('chiede la corsia e propone quella dedotta, con il prodotto di riferimento', f.a === '' && f.ask.includes('In che corsia lo trovi?') && /Corsia \d+|Banco/.test(f.askBtn) && f.askBtn.includes('come «'), [f.ask, f.askBtn]);
  ok('"Altri dettagli" elenca note e foto compilate', f.more.includes('note') && f.more.includes('foto'), f.more);
  const calls = await p.evaluate(() => window.__calls.slice());
  ok('a Open Food Facts va solo il numero del codice; l\'OCR non parte', calls.filter(c => c.includes('openfoodfacts')).length === 1 && calls.find(c => c.includes('openfoodfacts')).includes('/8001234567890.json') && !calls.includes('ocr') && !calls.some(c => /Michele|lista/i.test(c)), calls);
  await p.tap('#fAsk button'); await p.waitForTimeout(150);
  f = await form();
  ok('un tocco sulla proposta compila la corsia', f.a !== '' && f.ask.includes('puoi cambiarla'), [f.a, f.ask]);
  const before = await p.evaluate(() => products.length);
  await p.evaluate(() => saveProduct()); await p.waitForTimeout(300);
  const saved = await p.evaluate(() => products.find(x => x.n.startsWith('Yogurt bianco')));
  ok('salvato a catalogo con corsia, note e foto', await p.evaluate(b => products.length === b + 1, before) && saved && saved.a !== '' && saved.no === '2 x 125 g' && (saved.ph || '').startsWith('data:image') && saved.c === 'Latticini', saved && [saved.a, saved.no]);

  // ---------- 2. stesso prodotto fotografato di nuovo: niente doppione ----------
  await scan();
  f = await form();
  ok('prodotto già a catalogo: si apre quello in modifica, con un avviso', f.title === 'Modifica' && f.n.startsWith('Yogurt bianco') && await p.evaluate(() => tt.textContent.includes('già a catalogo')), f.title);
  await p.evaluate(() => closeModal('pM'));

  // ---------- 3. nessun codice: nome letto dall'etichetta ----------
  await p.evaluate(() => { window.__barcode = ''; window.__calls.length = 0; window.__lines = [
    { text: 'ingredienti: farina di grano', confidence: 80, bbox: { y0: 400, y1: 412 } },
    { text: 'CRACKERS', confidence: 90, bbox: { y0: 100, y1: 160 } },
    { text: 'INTEGRALI ®', confidence: 85, bbox: { y0: 170, y1: 215 } },
    { text: '|| ~~ 3#', confidence: 20, bbox: { y0: 10, y1: 90 } },
    { text: 'peso netto 500 g', confidence: 88, bbox: { y0: 300, y1: 318 } }]; });
  await scan();
  f = await form();
  ok('senza codice si legge l\'etichetta: le scritte più grandi diventano il nome', f.title === 'Nuovo Prodotto' && f.n === 'Crackers integrali', f.n);
  ok('avvisa che il nome letto va controllato', f.src.includes('etichetta') && f.src.includes('controllalo'), f.src);
  ok('senza codice non parte nessuna ricerca in rete', await p.evaluate(() => window.__calls.includes('ocr') && !window.__calls.some(c => c.includes('http'))));
  // corsia non indicata: viene chiesta una volta, poi si può salvare senza
  await p.evaluate(() => { fC.value = 'Panetteria'; saveProduct(); }); await p.waitForTimeout(250);
  ok('salvando senza corsia: domanda esplicita, niente salvataggio silenzioso', await p.evaluate(() => dlgM.classList.contains('active') && dlgT.textContent.includes('In che corsia') && !products.some(x => x.n === 'Crackers integrali')));
  await answer(p, false); await p.waitForTimeout(200);
  ok('"Annulla" riporta al campo corsia', await p.evaluate(() => pM.classList.contains('active') && document.activeElement === fA));
  await p.evaluate(() => saveProduct()); await answer(p, true); await p.waitForTimeout(300);
  ok('"Salva senza corsia": il prodotto entra a catalogo senza corsia', await p.evaluate(() => { const x = products.find(q => q.n === 'Crackers integrali'); return !!x && x.a === '' && !pM.classList.contains('active'); }));

  // ---------- 4. codice non trovato o rete assente → etichetta; nulla di leggibile → solo foto ----------
  await p.evaluate(() => { window.__barcode = '8009999999999'; window.__off = { status: 0 }; window.__lines = [{ text: 'TONNO', confidence: 92, bbox: { y0: 50, y1: 120 } }]; });
  await scan(); f = await form();
  ok('codice sconosciuto a Open Food Facts: si ripiega sull\'etichetta', f.n === 'Tonno' && f.src.includes('etichetta'), f.n);
  await p.evaluate(() => { closeModal('pM'); window.__off = 'fail'; window.__lines = [{ text: 'OLIO', confidence: 92, bbox: { y0: 50, y1: 120 } }]; });
  await scan(); f = await form();
  ok('rete assente: nessun errore, si ripiega sull\'etichetta', f.open && f.n === 'Olio', f.n);
  await p.evaluate(() => { closeModal('pM'); window.__barcode = ''; window.__lines = []; });
  await scan(); f = await form();
  ok('foto illeggibile: scheda con la sola foto e l\'invito a scrivere il nome', f.open && f.n === '' && f.photo.startsWith('data:image') && f.src.includes('scrivilo tu') && f.ask.includes('In che corsia'), f.src);
  await p.evaluate(() => closeModal('pM'));
  // una scheda aperta a mano dopo non eredita la richiesta
  await p.evaluate(() => showProductForm()); await p.waitForTimeout(150);
  f = await form();
  ok('la scheda aperta con "Nuovo" resta quella normale', f.src === '' && f.ask === '' && f.photo === '');
  await p.evaluate(() => closeModal('pM'));
  // annullamento durante la lettura
  await p.evaluate(async () => { window.Tesseract = { recognize: () => new Promise(r => setTimeout(() => r({ data: { lines: [{ text: 'PASTA', confidence: 90, bbox: { y0: 0, y1: 50 } }] } }), 400)) }; scanProductPhoto(await window.__photo()); });
  await p.waitForTimeout(150);
  ok('durante la lettura: riquadro di attesa con "Annulla"', await p.evaluate(() => scanO.style.display === 'flex' && scanT.textContent.length > 3 && !!scanO.querySelector('button')));
  await p.tap('#scanO button'); await p.waitForTimeout(600);
  ok('"Annulla" ferma tutto: nessuna scheda si apre dopo', await p.evaluate(() => scanO.style.display === 'none' && !pM.classList.contains('active')));
  await done();
})();
