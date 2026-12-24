const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['suggestTab', 'mapTab', 'advFeat'] });
  // campi senza nome accessibile tra quelli visibili in questo momento
  const unnamed = () => p.evaluate(() => [...document.querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea')]
    .filter(e => e.offsetParent !== null)
    .filter(e => !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !(e.id && document.querySelector('label[for="' + e.id + '"]')) && !e.closest('label'))
    .map(e => e.id || e.className || e.tagName));
  const unnamedButtons = () => p.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent !== null && !/[A-Za-zÀ-ú]{2,}/.test(b.textContent) && !b.getAttribute('aria-label')).map(b => (b.id || b.className) + ':' + b.textContent.trim()));
  const check = async name => { const u = await unnamed(), b = await unnamedButtons(); ok(name + ': ogni campo e ogni pulsante-icona ha un nome', u.length === 0 && b.length === 0, { campi: u, pulsanti: b }); };
  await check('Lista');
  await p.evaluate(() => goToTab('catalog')); await check('Catalogo');
  await p.evaluate(() => showProductForm('p0')); await p.waitForTimeout(200); await check('Form prodotto');
  ok('nel form le etichette sono collegate ai campi', await p.evaluate(() => ['fN', 'fA', 'fP', 'fSe', 'fC', 'fO', 'fTh'].every(id => { const l = document.querySelector('label[for="' + id + '"]'); return l && l.textContent.trim().length > 2; })));
  await p.evaluate(() => { closeModal('pM'); goToTab('pantry'); }); await check('Dispensa');
  await p.evaluate(() => showSettings()); await p.waitForTimeout(200); await check('Impostazioni');
  await p.evaluate(() => { hideSettings(); goToTab('list'); showQuickAdd(); }); await p.waitForTimeout(200); await check('Aggiunta rapida');
  await p.evaluate(() => { closeQuickAdd(); vcFinalText = 'pane, cacciavite'; $('vcM').classList.add('active'); finishVoiceInput(); }); await p.waitForTimeout(200); await check('Revisione dettatura');
  await p.evaluate(() => { closeVoiceModal(); showQuickAisle('p0'); }); await p.waitForTimeout(200); await check('Cambio corsia');
  await p.evaluate(() => { closeModal('qaM'); askText('Nome', '', { title: 'Prova' }); }); await p.waitForTimeout(200); await check('Richiesta di testo');
  await p.evaluate(() => dlgAnswer(null));
  // schermata di accesso
  await p.evaluate(() => { AS.style.display = 'flex'; }); await check('Accesso'); await p.evaluate(() => { AS.style.display = 'none'; });
  // dimensioni dei bersagli principali
  const sz = await p.evaluate(() => { const r = s => { const e = [...document.querySelectorAll(s)].find(x => x.offsetParent); const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }; return { hbtn: r('.hbtn'), ck: r('#lC .ck'), dock: r('.dock button'), tab: r('.tab'), header: Math.round(document.querySelector('.header').getBoundingClientRect().height) }; });
  ok('pulsanti dell\'intestazione da 44 px, intestazione alta come prima', sz.hbtn[0] >= 44 && sz.hbtn[1] >= 44 && sz.header <= 57, sz);
  ok('bersagli principali da almeno 44 px (spunta, barra in basso, tab)', sz.ck[0] >= 44 && sz.ck[1] >= 44 && sz.dock[1] >= 44 && sz.tab[1] >= 44, sz);
  ok('zoom del browser consentito, lingua dichiarata', await p.evaluate(() => !document.querySelector('meta[name=viewport]').content.includes('user-scalable') && document.documentElement.lang === 'it'));
  await done();
})();
