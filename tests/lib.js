// Harness dei test: serve l'app via HTTP locale e la apre in un Chromium
// headless a dimensione telefono, con dati di prova in localStorage.
// Firebase viene bloccato: l'app gira in modalità locale (i test che servono
// il database ne simulano uno in memoria).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

// Modulo di calcolo del percorso, estratto da index.html per i test senza browser
exports.routeModule = () => {
  const s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const i = s.indexOf('        // === Routing in disposizione libera'), j = s.indexOf('        // SVG del negozio (anteprima e tab Mappa)');
  if (i < 0 || j < 0) throw new Error('Marcatori del modulo di routing non trovati in index.html');
  return s.slice(i, j);
};

// Script inline principale di index.html (per il controllo sintattico)
exports.inlineScript = () => {
  const s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  return [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).sort((a, b) => b.length - a.length)[0];
};

// Risponde al pannello di conferma dell'app: true = conferma, false = annulla,
// una stringa = la scrive nel campo e conferma.
exports.answer = async (p, value) => {
  await p.waitForSelector('#dlgM.active', { timeout: 5000 });
  if (typeof value === 'string') await p.fill('#dlgI', value);
  await p.tap(value === false ? '#dlgNo' : '#dlgOk');
  await p.waitForTimeout(150);
};

// opts: { fresh: nessun dato (utente nuovo), cart: indici dei prodotti in lista,
//         flags: chiavi localStorage da accendere, dark: tema scuro di sistema }
exports.open = async (opts = {}) => {
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/json' });
      r.end(d);
    });
  }).listen(0);
  const port = srv.address().port;
  const b = await chromium.launch();
  // I test non devono MAI raggiungere Firebase: l'app ha una configurazione di
  // base reale. Tre barriere: niente service worker (scaricherebbe le librerie
  // aggirando il blocco delle richieste), richieste HTTP bloccate a livello di
  // contesto, WebSocket chiusi. done() verifica che l'SDK non sia stato caricato.
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: opts.dark ? 'dark' : 'light', serviceWorkers: 'block' });
  await ctx.route(/gstatic|firebase|googleapis|openfoodfacts/, r => r.abort());
  if (ctx.routeWebSocket) await ctx.routeWebSocket(/firebase|googleapis/, ws => ws.close());
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript((o) => {
    if (localStorage.getItem('seeded') || o.fresh) return;
    const names = [['Latte intero', '3', 'Latticini', 1.4, 'C'], ['Pane integrale', '1', 'Panetteria', 2.1, 'I'], ['Birra Moretti', '5', 'Bevande', 1.2, ''], ['Caffè Lavazza', '7', 'Colazione', 4.5, 'F'], ['Mele Golden', '2', 'Frutta', 2.3, ''], ['Mozzarella', 'BF', 'Latticini', 1.9, ''], ['Pasta Barilla', '4', 'Dispensa', 1.1, 'I'], ['Detersivo piatti', '9', 'Casa', 2.2, ''], ['Yogurt greco', '3', 'Latticini', 1.6, 'F'], ['Biscotti', '7', 'Colazione', 2.4, '']];
    const pr = {}; names.forEach((x, i) => { pr['p' + i] = { n: x[0], a: x[1], c: x[2], pr: x[3], no: '', se: x[4], ph: '', th: 0 }; });
    const cart = {}; (o.cart || [0, 1, 2, 3]).forEach(i => { cart['p' + i] = { qty: i == 2 ? 6 : 1 }; });
    const now = Date.now(), D = 86400000, hist = [];
    for (let k = 1; k <= 6; k++) hist.push({ ts: now - k * 7 * D, items: [0, 1, 2, 4, 6].map(i => ({ id: 'p' + i, n: names[i][0], c: names[i][2], pr: names[i][3], qty: 1 })) });
    localStorage.setItem('lPr', JSON.stringify(pr)); localStorage.setItem('lCa', JSON.stringify(cart)); localStorage.setItem('lHi', JSON.stringify(hist));
    localStorage.setItem('lPa', JSON.stringify({ p0: { qty: 1 }, p2: { qty: 4 } }));
    localStorage.setItem('lid', 'demo'); localStorage.setItem('uN', 'Michele');
    (o.flags || []).forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('seeded', '1');
  }, opts);
  await p.goto('http://localhost:' + port + '/index.html'); await p.waitForTimeout(600);
  const fails = [];
  const ok = (name, cond, extra) => { console.log((cond ? '  ✔ ' : '  ✘ ') + name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); if (!cond) fails.push(name); };
  const done = async () => {
    ok('nessun errore JS', errs.length === 0, errs);
    const sdk = await p.evaluate(() => !!(window.firebase && window.firebase.SDK_VERSION)).catch(() => false);
    ok('nessun collegamento a Firebase reale durante il test', !sdk);
    await b.close(); srv.close();
    if (fails.length) { console.log('FALLITI: ' + fails.join('; ')); process.exit(1); }
    console.log('TUTTO OK');
  };
  return { p, ok, done, errs };
};
