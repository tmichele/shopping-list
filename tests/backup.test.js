const { open } = require('./lib');
const fs = require('fs'), os = require('os'), path = require('path');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'spesa-'));
(async () => {
  const { p, ok, done } = await open({ flags: ['mapTab', 'suggestTab'], cart: [0, 1, 2] });
  // stato ricco: negozio secondario con corsia propria, piantina, tema, dispensa
  p.once('dialog', d => d.accept('Coop'));
  await p.evaluate(() => { addStore(); showQuickAisle('p0'); qaA.value = '12'; saveQuickAisle(); aColsI.value = 3; saveAisleCols(); setScheme('dark'); });
  await p.waitForTimeout(200);
  const snap = () => p.evaluate(() => JSON.stringify({ products: JSON.parse(localStorage.lPr), cart, pantry, history, stores, cur: curStore, cols: aisleCols, scheme: localStorage.scheme, a0: products.find(x => x.id === 'p0').a }));
  const before = await snap();
  const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => exportBackup())]);
  const file = await dl.path(), txt = fs.readFileSync(file, 'utf8'), b = JSON.parse(txt);
  ok('file scaricato con nome e data', /^lista-spesa-backup-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  ok('contiene catalogo, lista, dispensa, storico, negozi, piantine', Object.keys(b.data.products).length === 10 && Object.keys(b.data.cart).length === 3 && b.data.history.length === 6 && Object.keys(b.data.stores).length === 1 && Object.keys(b.device).some(k => k.startsWith('aCols@')));
  ok('non contiene password né configurazione Firebase', !/lP"|fbConf|uN"/.test(txt) && !('lP' in b.device));
  // rovino tutto, poi importo
  await p.evaluate(() => { ['lPr', 'lCa', 'lPa', 'lHi', 'stores', 'curStore', 'scheme'].forEach(k => localStorage.removeItem(k)); Object.keys(localStorage).filter(k => k.includes('@')).forEach(k => localStorage.removeItem(k)); localStorage.setItem('lPr', JSON.stringify({ z: { n: 'Altro', a: '1', c: 'X', pr: 1 } })); });
  await p.reload(); await p.waitForTimeout(500);
  ok('dati persi prima del ripristino', await p.evaluate(() => products.length === 1));
  p.once('dialog', d => d.accept());
  await p.evaluate(() => showSettings());
  await p.setInputFiles('#bkF', file); await p.waitForTimeout(1200);
  ok('dopo l\'importazione tutto è tornato identico', (await snap()) === before, { cur: await p.evaluate(() => curStore), n: await p.evaluate(() => products.length) });
  // file sbagliato
  fs.writeFileSync(path.join(TMP, 'bad.json'), '{"ciao":1}');
  await p.setInputFiles('#bkF', path.join(TMP, 'bad.json')); await p.waitForTimeout(400);
  ok('file non valido rifiutato senza toccare i dati', await p.evaluate(() => tt.textContent.includes('non è un backup') && products.length === 10));
  fs.writeFileSync(path.join(TMP, 'bad2.json'), 'non json');
  await p.setInputFiles('#bkF', path.join(TMP, 'bad2.json')); await p.waitForTimeout(400);
  ok('file illeggibile rifiutato', await p.evaluate(() => tt.textContent.startsWith('❌') && products.length === 10));
  // annullare la conferma non cambia nulla
  await p.evaluate(() => { cart.p5 = { qty: 1 }; saveLocal(); });
  p.once('dialog', d => d.dismiss());
  await p.setInputFiles('#bkF', file); await p.waitForTimeout(500);
  ok('conferma annullata: nessuna modifica', await p.evaluate(() => !!cart.p5));
  await done();
})();
