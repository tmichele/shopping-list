const fs = require('fs');
const { routeModule } = require('./lib');
const mod = routeModule();
const store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.FREE_W = 360; global.FREE_H = 240;
global.freeModeActive = () => true; global.render = () => {}; global.toast = () => {};
global.products = []; global.cart = {}; global.aisleFreeLayout = null; global.shop = { on: false }; global.diceCoeff = () => 0; global.isCold = p => !!p.cold; global.isZoneCode = a => /^[A-Za-z]/.test(String(a == null ? '' : a));
eval(mod + `
global.T = { setStoreSize, setC: (w, sl) => { ROUTE_COLD_W = w; if (sl != null) ROUTE_COLD_SLACK = sl; }, setS: v => { ROUTE_STRAIGHT = v; }, straightenPath, pathRuns, setW: (a, b, sl) => { ROUTE_TURN_W = a; ROUTE_UTURN_W = b; if (sl != null) ROUTE_SLACK = sl; }, freeWorld, freeShelfRects, computeFreeRoute, getFreeRoute, freeField, aisleAxis, freeAisleTargets, clear: () => { freeRouteCache = { sig: '', data: null }; localStorage.removeItem('fTour'); } };`);
let fails = 0;
const ok = (name, cond, extra) => { console.log((cond ? '  ✔ ' : '  ✘ ') + name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); if (!cond) fails++; };
const inRect = (p, r, m = 0) => p[0] >= r.x - m && p[0] <= r.x + r.w + m && p[1] >= r.y - m && p[1] <= r.y + r.h + m;
const pathClear = (pts, world) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / Math.max(1, n), y = a[1] + (b[1] - a[1]) * k / Math.max(1, n); if (world.blocked[Math.min(59, Math.floor(y / 4)) * 90 + Math.min(89, Math.floor(x / 4))]) return [x, y]; } } return null; };
const setList = items => { products = items.map((it, i) => ({ id: 'p' + i, n: 'P' + i, a: String(it[0]), se: it[1] || '', cold: !!it[2] })); cart = {}; products.forEach(p => { cart[p.id] = { qty: 1 }; }); T.clear(); };

// Piantina del bozzetto: 4 colonne da 2 corsie, corsia 9 isolata, banco frigo
const shapes = [{n:1,x:297,y:124,w:28,h:88},{n:2,x:297,y:28,w:28,h:88},{n:3,x:232,y:124,w:28,h:88},{n:4,x:232,y:28,w:28,h:88},{n:5,x:167,y:124,w:28,h:88},{n:6,x:167,y:28,w:28,h:88},{n:7,x:102,y:124,w:28,h:88},{n:8,x:102,y:28,w:28,h:88},{n:9,x:37,y:72,w:28,h:96},{n:'BF',x:16,y:16,w:64,h:44}];
aisleFreeLayout = { shapes };
const world = T.freeWorld(shapes);
const cellOf = (x, y) => Math.floor(y / 4) * 90 + Math.floor(x / 4);

console.log('Modello');
ok('dentro una corsia si cammina', !world.blocked[cellOf(311, 170)]);
ok('tra due corsie parallele vicine è scaffale pieno', world.blocked[cellOf(215, 170)] === 1 && world.blocked[cellOf(280, 60)] === 1);
ok('il banco è pieno', world.blocked[cellOf(48, 38)] === 1);
ok('il corridoio di testa tra le due file resta aperto', !world.blocked[cellOf(215, 120)]);
ok('fianco esterno della corsia 1 = scaffale', world.blocked[cellOf(329, 170)] === 1);

console.log('Percorso');
setList([[1, 'I'], [3, 'C'], [4, 'I'], [5, ''], [7, 'F'], [9, 'C'], ['BF', '']]);
const r = T.getFreeRoute();
ok('percorso calcolato con 7 tappe', r && r.order.length === 7, r && r.order.map(o => o.key + o.se));
const all = r.polyPts.concat(r.returnPts || []);
ok('il tracciato non attraversa mai scaffali o banchi', pathClear(r.polyPts, world) === null && pathClear(r.returnPts, world) === null, pathClear(r.polyPts, world));
const sh = k => shapes.find(s => String(s.n) === k);
const aisleStops = r.order.filter(o => o.key !== 'BF');
ok('ogni sosta di corsia è DENTRO la corsia', aisleStops.every(o => inRect(o.p, sh(o.key))), aisleStops.filter(o => !inRect(o.p, sh(o.key))));
ok('ogni sosta è al centro della corsia', aisleStops.every(o => Math.abs(o.p[0] - (sh(o.key).x + 14)) <= 2), aisleStops.map(o => [o.key, o.p[0]]));
const yOf = (k, se) => r.order.find(o => o.key === k && o.se === se).p[1];
ok('Inizio = terzo Sud, Centro = metà, Fine = terzo Nord', yOf('1', 'I') > 124 + 58 && Math.abs(yOf('3', 'C') - 168) <= 4 && yOf('7', 'F') < 124 + 30 && Math.abs(yOf('5', 'C') - 168) <= 4, [yOf('1', 'I'), yOf('3', 'C'), yOf('7', 'F')]);
const bf = r.order.find(o => o.key === 'BF');
ok('la sosta del banco è davanti al banco, non dentro', !inRect(bf.p, sh('BF'), -1) && inRect(bf.p, sh('BF'), 8), bf.p);
ok('solo tratti orizzontali o verticali (si seguono i corridoi)', all.every((p, i) => i === 0 || p[0] === all[i - 1][0] || p[1] === all[i - 1][1] || all[i - 1] === r.polyPts[r.polyPts.length - 1]));
ok('lunghezza stimata presente', r.dist > 0, r.dist);

console.log('Si passa solo dalle testate');
const f5 = T.freeField(world, T.freeAisleTargets(world, sh('5'), 'C'));
const from3 = f5.steps[T.freeAisleTargets(world, sh('3'), 'C')[0]];
const turns = pts => { let t = 0; for (let i = 1; i < pts.length - 1; i++) t++; return t; };
// centro 3 → centro 5: in linea d'aria 65 unità (16 celle), ma bisogna uscire dalla testata e rientrare
ok('da centro corsia 3 a centro corsia 5 non si taglia lo scaffale', from3 >= 16 + 2 * 10, from3);

console.log('Ordine');
setList([[1, 'C'], [3, 'C'], [5, 'C']]);
const o1 = T.getFreeRoute().order.map(o => o.key).join('');
ok('ordine ottimizzato dall\'ingresso a Sud-Est', o1 === '135' || o1 === '531', o1);
delete cart.p0; const o2 = T.getFreeRoute().order.map(o => o.key).join('');
ok('togliere un prodotto non riordina', o2 === o1.replace('1', ''), o2);

console.log('Meno svolte a parità (o quasi) di strada');
// Stesso elenco calcolato in due modi: solo distanza (pesi a zero) e con le svolte.
const both = items => { T.setW(0, 0); setList(items); const a = T.getFreeRoute(); T.setW(6, 12); setList(items); const b = T.getFreeRoute(); return [a, b]; };
const bendsOf = r => r.turns + 2 * r.uturns;
{
  const [a, b] = both([[5, 'C'], [6, 'F'], [7, 'C'], [8, 'F'], [9, 'F']]);
  ok('il giro riporta svolte e inversioni', Number.isInteger(b.turns) && Number.isInteger(b.uturns) && b.turns > 0, [b.turns, b.uturns]);
  ok('caso noto: poco più lungo (meno del 5%) ma con un\'inversione in meno → vince il più lineare', b.uturns < a.uturns && b.turns <= a.turns && b.dist > a.dist && b.dist <= a.dist * 1.05, { corto: [a.order.map(o => o.key + o.se).join(' '), a.dist, a.turns, a.uturns], scelto: [b.order.map(o => o.key + o.se).join(' '), b.dist, b.turns, b.uturns] });
  ok('il tracciato scelto resta nei corridoi', pathClear(b.polyPts, world) === null && pathClear(b.returnPts, world) === null);
  T.setW(6, 12, 0); setList([[5, 'C'], [6, 'F'], [7, 'C'], [8, 'F'], [9, 'F']]); const c = T.getFreeRoute(); T.setW(6, 12, 0.05);
  ok('senza tolleranza sulla strada vince sempre il più corto', c.dist === a.dist, [c.dist, a.dist]);
}
{
  // 120 liste a caso (seme fisso) sulla piantina del bozzetto
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let fewer = 0, more = 0, tooLong = 0, maxPct = 0;
  for (let t = 0; t < 120; t++) {
    const k = 3 + Math.floor(rnd() * 8), items = [];
    for (let i = 0; i < k; i++) items.push([shapes[Math.floor(rnd() * shapes.length)].n, ['I', 'C', 'F'][Math.floor(rnd() * 3)]]);
    const [a, b] = both(items);
    if (bendsOf(b) < bendsOf(a)) fewer++; else if (bendsOf(b) > bendsOf(a)) more++;
    if (b.dist > a.dist * 1.05 + 1e-9) tooLong++;
    maxPct = Math.max(maxPct, (b.dist / a.dist - 1) * 100);
  }
  ok('su 120 liste: mai più svolte del giro più corto', more === 0, { fewer, more });
  ok('su 120 liste: mai oltre il 5% di strada in più', tooLong === 0, maxPct.toFixed(1) + '%');
  ok('in una parte significativa dei casi le svolte diminuiscono davvero', fewer >= 15, fewer);
}
console.log('A parità di strada e di svolte, tratti dritti più lunghi');
// Stesso elenco con e senza la preferenza per i rettilinei
const pair = items => { T.setS(false); setList(items); const a = T.getFreeRoute(); T.setS(true); setList(items); const b = T.getFreeRoute(); return [a, b]; };
{
  // spazio aperto 20x20 senza ostacoli e con pesi uniformi: una "Z" con il traverso a metà
  const N = 90 * 60, wOpen = { blocked: new Uint8Array(N), weight: new Uint8Array(N).fill(10) };
  const z = []; let c = 30 * 90 + 10;
  z.push(c); for (let i = 0; i < 5; i++) z.push(c += 1); for (let i = 0; i < 4; i++) z.push(c -= 90); for (let i = 0; i < 5; i++) z.push(c += 1);
  const out = T.straightenPath(wOpen, z), ra = T.pathRuns(z).map(r => r.n), rb = T.pathRuns(out).map(r => r.n);
  ok('una "Z" 5-4-5 in campo aperto diventa 9-4-1 (o 1-4-9): stessi passi, stesse svolte, un rettilineo molto più lungo', out.length === z.length && rb.length === 3 && Math.max(...rb) === 9 && rb[1] === 4 && out[0] === z[0] && out[out.length - 1] === z[z.length - 1], { prima: ra, dopo: rb });
  const fixedMid = T.straightenPath(wOpen, z, [3]);
  ok('una tappa a metà del primo rettilineo resta sul percorso', fixedMid.includes(z[3]) && fixedMid.indexOf(z[3]) === 3, T.pathRuns(fixedMid).map(r => r.n));
  // un ostacolo sul tracciato alternativo: non si sposta lì
  const wBlock = { blocked: new Uint8Array(N), weight: new Uint8Array(N).fill(10) };
  for (let x = 16; x <= 20; x++) wBlock.blocked[30 * 90 + x] = 1; for (let x = 10; x <= 14; x++) wBlock.blocked[26 * 90 + x] = 1;
  const kept = T.straightenPath(wBlock, z);
  ok('se gli estremi sono occupati da scaffali il tracciato non li attraversa', kept.every(q => !wBlock.blocked[q]) && kept.length === z.length);
  // passare più vicino agli scaffali (peso maggiore) non è "a parità": resta com'è
  const wNear = { blocked: new Uint8Array(N), weight: new Uint8Array(N).fill(10) };
  for (let i = 0; i < N; i++) { const y = (i / 90) | 0; if (y === 30 || y === 26) wNear.weight[i] = 15; }
  for (const q of z) wNear.weight[q] = 10;
  ok('se spostarsi costa di più (più vicino agli scaffali) il tracciato resta com\'è', T.pathRuns(T.straightenPath(wNear, z)).map(r => r.n).join() === '5,4,5');
}
{
  // negozio con una grande area aperta: tre corsie corte in alto, un banco, il resto libero
  const openShop = [{ n: 1, x: 60, y: 20, w: 24, h: 70 }, { n: 2, x: 150, y: 20, w: 24, h: 70 }, { n: 3, x: 240, y: 20, w: 24, h: 70 }, { n: 'BF', x: 20, y: 150, w: 40, h: 40 }];
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let up = 0, down = 0, changedLen = 0, changedTurns = 0, dirty = 0;
  for (const sh of [shapes, openShop]) {
    aisleFreeLayout = { shapes: sh }; const w = T.freeWorld(sh);
    for (let t = 0; t < 60; t++) {
      const k = 2 + Math.floor(rnd() * 7), items = [];
      for (let i = 0; i < k; i++) items.push([sh[Math.floor(rnd() * sh.length)].n, ['I', 'C', 'F'][Math.floor(rnd() * 3)]]);
      const [a, b] = pair(items);
      if (b.straight > a.straight) up++; else if (b.straight < a.straight) down++;
      if (b.dist > a.dist) changedLen++;
      if (bendsOf(b) > bendsOf(a)) changedTurns++;
      if (pathClear(b.polyPts, w) !== null || pathClear(b.returnPts, w) !== null) dirty++;
    }
  }
  ok('su 120 liste in due piantine: i rettilinei non si accorciano mai', down === 0, { up, down });
  ok('mai più strada e mai più svolte per avere rettilinei più lunghi', changedLen === 0 && changedTurns === 0, { changedLen, changedTurns });
  ok('il tracciato resta sempre nei corridoi', dirty === 0, dirty);
  ok('in una parte significativa dei casi i rettilinei si allungano davvero', up >= 20, up);
}
console.log('Prodotti freddi verso la fine del giro');
// Stesso elenco con e senza l'attenzione al freddo
const coldPair = items => { T.setC(0); setList(items); const a = T.getFreeRoute(); T.setC(0.5); setList(items); const b = T.getFreeRoute(); return [a, b]; };
const keyOf = o => o.key + o.se;
{
  aisleFreeLayout = { shapes };
  // la corsia 1 è la più vicina all'ingresso: senza freddo si prende per prima
  const items = [[1, 'C', true], [3, 'C'], [5, 'C'], [7, 'C'], [9, 'C']];
  const [a, b] = coldPair(items);
  ok('senza attenzione al freddo la corsia vicina all\'ingresso è la prima tappa', keyOf(a.order[0]) === '1C', a.order.map(keyOf));
  ok('con il freddo: la tappa fredda diventa l\'ultima, sul ritorno verso l\'uscita', keyOf(b.order[b.order.length - 1]) === '1C' && b.order[b.order.length - 1].cold === true, b.order.map(keyOf));
  ok('e i passi fatti con il freddo nel carrello crollano', b.coldSteps < a.coldSteps * 0.3, [a.coldSteps, b.coldSteps]);
  ok('senza allungare la strada oltre il 25%', b.dist <= a.dist * 1.25, [a.dist, b.dist]);
  ok('il tracciato resta nei corridoi', pathClear(b.polyPts, world) === null && pathClear(b.returnPts, world) === null);
  // freddo lontano dall'uscita: non si può prendere per ultimo senza un giro assurdo → almeno sul ritorno
  const far = [[1, 'C'], [3, 'C'], [5, 'C'], [7, 'C'], [9, 'C', true], ['BF', '', true]];
  const [c, d] = coldPair(far);
  const posOf = (r, k) => r.order.findIndex(o => keyOf(o) === k) / (r.order.length - 1);
  ok('freddo in fondo al negozio: si va prima a prendere il resto, il freddo sta nella seconda metà del giro', posOf(d, '9C') >= 0.5 && posOf(d, 'BFC') >= 0.5 && d.coldSteps <= c.coldSteps, { senza: c.order.map(keyOf), con: d.order.map(keyOf), passi: [c.coldSteps, d.coldSteps] });
  ok('anche qui la strada in più resta entro il 25%', d.dist <= c.dist * 1.25, [c.dist, d.dist]);
  // nessun prodotto freddo: tutto come prima
  T.setC(0); setList([[1, 'C'], [4, 'F'], [7, 'I'], [9, 'C']]); const n0 = T.getFreeRoute();
  T.setC(0.5); setList([[1, 'C'], [4, 'F'], [7, 'I'], [9, 'C']]); const n1 = T.getFreeRoute();
  ok('senza prodotti freddi il giro non cambia', n0.order.map(keyOf).join() === n1.order.map(keyOf).join() && n1.coldSteps === 0 && n0.dist === n1.dist);
  // tutti freddi: nessun vantaggio possibile, niente giri strani
  const [e, f] = coldPair([[1, 'C', true], [3, 'C', true], [5, 'C', true]]);
  ok('tutte le tappe fredde: la strada non peggiora di oltre il 25%', f.dist <= e.dist * 1.25 && f.coldSteps <= e.coldSteps, [e.dist, f.dist]);
}
{
  // 120 liste a caso con una o due tappe fredde
  let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let less = 0, more = 0, tooLong = 0, sumA = 0, sumB = 0, extra = 0, dirty = 0, later = 0, n = 0;
  for (let t = 0; t < 120; t++) {
    const k = 4 + Math.floor(rnd() * 6), items = [], used = {};
    while (items.length < k) { const sh = shapes[Math.floor(rnd() * shapes.length)], se = ['I', 'C', 'F'][Math.floor(rnd() * 3)]; if (used[sh.n + se]) continue; used[sh.n + se] = 1; items.push([sh.n, se, false]); }
    const nc = 1 + Math.floor(rnd() * 2); for (let i = 0; i < nc; i++) items[Math.floor(rnd() * items.length)][2] = true;
    const [a, b] = coldPair(items);
    n++; sumA += a.coldSteps; sumB += b.coldSteps; extra += b.dist / a.dist - 1;
    if (b.coldSteps < a.coldSteps) less++; else if (b.coldSteps > a.coldSteps) more++;
    if (b.dist > a.dist * 1.25 + 1e-9) tooLong++;
    if (pathClear(b.polyPts, world) !== null || pathClear(b.returnPts, world) !== null) dirty++;
    const avgPos = r => { const c = r.order.map((o, i) => o.cold ? i / Math.max(1, r.order.length - 1) : -1).filter(x => x >= 0); return c.reduce((x, y) => x + y, 0) / c.length; };
    if (avgPos(b) >= avgPos(a) - 1e-9) later++;
  }
  ok('su 120 liste: i passi con il freddo nel carrello non aumentano quasi mai e in media si dimezzano', more <= 3 && sumB <= sumA * 0.6, { meno: less, più: more, media: (sumB / sumA).toFixed(2) });
  ok('su 120 liste: mai oltre il 25% di strada in più, in media pochi punti', tooLong === 0 && extra / n <= 0.10, (extra / n * 100).toFixed(1) + '% in media');
  ok('le tappe fredde finiscono più tardi nel giro (o restano dov\'erano)', later >= 110, later);
  ok('tracciati sempre nei corridoi', dirty === 0, dirty);
}
console.log('Ripartenza da dove ci si trova');
{
  aisleFreeLayout = { shapes };
  const st = [{ key: '1', se: 'C' }, { key: '3', se: 'C' }, { key: '5', se: 'C' }, { key: '7', se: 'C' }];
  const fromDoor = T.computeFreeRoute(st, null, shapes, null);
  const fromNine = T.computeFreeRoute(st, null, shapes, { key: '9', se: 'C' });
  ok('dall\'ingresso si parte dalla corsia 1', fromDoor.order[0].key === '1' && !fromDoor.fromHere, fromDoor.order.map(o => o.key));
  ok('ripianificando dalla corsia 9 (in fondo) si parte dalla più vicina, la 7, e si torna verso l\'uscita', fromNine.fromHere && fromNine.order.map(o => o.key).join('') === '7531', fromNine.order.map(o => o.key));
  ok('il tracciato parte dalla posizione attuale e resta nei corridoi', inRect(fromNine.polyPts[0], sh('9')) && pathClear(fromNine.polyPts, world) === null && pathClear(fromNine.returnPts, world) === null, fromNine.polyPts[0]);
  ok('la strada stimata è quella che resta, non l\'intero giro', fromNine.dist < fromDoor.dist, [fromNine.dist, fromDoor.dist]);
  const pinned = T.computeFreeRoute(st, ['1|C', '3|C', '5|C', '7|C'], shapes, { key: '9', se: 'C' });
  ok('con l\'ordine bloccato la posizione non rimescola le tappe', pinned.order.map(o => o.key).join('') === '1357' && !pinned.fromHere);
  const mid = T.computeFreeRoute([{ key: '1', se: 'C' }, { key: '5', se: 'I' }, { key: '5', se: 'F' }, { key: '9', se: 'C' }], null, shapes, { key: '5', se: 'C' });
  ok('ripartendo da metà corsia 5 si finiscono prima le tappe della stessa corsia', mid.order.slice(0, 2).every(o => o.key === '5'), mid.order.map(o => o.key + o.se));
}
T.setC(0.5, 0.25);
aisleFreeLayout = { shapes };
setList([[1, 'C'], [3, 'C'], [5, 'C'], [7, 'C']]); { const r0 = T.getFreeRoute().order.map(o => o.key).join(''); delete cart.p1; const r1 = T.getFreeRoute().order.map(o => o.key).join(''); ok('spesa in corso: togliere una tappa non rimescola le altre', r1 === r0.replace('3', ''), [r0, r1]); }

console.log('Casi particolari');
// corsia orizzontale
aisleFreeLayout = { shapes: [{ n: 1, x: 100, y: 100, w: 120, h: 24 }, { n: 2, x: 100, y: 160, w: 120, h: 24 }] };
setList([[1, 'I'], [1, 'F'], [2, '']]);
let rr = T.getFreeRoute(), w2 = T.freeWorld(aisleFreeLayout.shapes);
const hx = se => rr.order.find(o => o.key === '1' && o.se === se).p[0];
ok('corsia orizzontale: Inizio a Est, Fine a Ovest, sosta al centro', hx('I') > 180 && hx('F') < 140 && rr.order.every(o => inRect(o.p, aisleFreeLayout.shapes.find(s => String(s.n) === o.key))), [hx('I'), hx('F')]);
ok('corsia orizzontale: scaffale tra le due, tracciato libero', w2.blocked[cellOf(160, 140)] === 1 && pathClear(rr.polyPts, w2) === null);
// area quadrata: spazio aperto, nessuno scaffale
aisleFreeLayout = { shapes: [{ n: 1, x: 100, y: 80, w: 60, h: 60 }] };
setList([[1, '']]); rr = T.getFreeRoute();
ok('corsia quadrata: area aperta senza scaffali, sosta al centro', T.freeShelfRects(aisleFreeLayout.shapes).length === 0 && Math.abs(rr.order[0].p[0] - 130) <= 4 && Math.abs(rr.order[0].p[1] - 110) <= 4, rr.order[0].p);
// corsia chiusa su entrambe le testate da due banchi: non deve bloccarsi
aisleFreeLayout = { shapes: [{ n: 1, x: 100, y: 80, w: 24, h: 80 }, { n: 'BF', x: 84, y: 60, w: 56, h: 20 }, { n: 'BP', x: 84, y: 160, w: 56, h: 20 }] };
setList([[1, ''], ['BF', '']]); rr = T.getFreeRoute();
ok('corsia irraggiungibile: nessun errore, tappa comunque in elenco', rr && rr.order.length === 2);
// tante corsie strette e affiancate (seed da 20 corsie)
const many = []; for (let c = 0; c < 10; c++) for (let k = 0; k < 2; k++) many.push({ n: c * 2 + k + 1, x: 344 - (c + 1) * 32 + 8, y: k ? 24 : 128, w: 16, h: 88 });
aisleFreeLayout = { shapes: many };
setList(many.map(m => [m.n, '']));
const t0 = Date.now(); rr = T.getFreeRoute(); const ms = Date.now() - t0, w3 = T.freeWorld(many);
ok('20 corsie strette: tutte raggiunte, tracciato libero', rr.order.length === 20 && pathClear(rr.polyPts, w3) === null && rr.order.every(o => inRect(o.p, many.find(s => String(s.n) === o.key))));
ok('tempo di calcolo accettabile', ms < 400, ms + ' ms');
console.log('Negozio ingrandito');
// Regressione: oltre circa 8000 celle (es. 480x320) la coda dei percorsi confondeva
// gli stati e l'ordine delle tappe usciva a caso, con strada stimata zero.
for (const [w, h] of [[360, 240], [480, 320], [600, 400], [720, 480]]) {
  T.setStoreSize(w, h);
  const big = [1, 3, 5, 7].map((n, i) => ({ n, x: w - 70 - i * (w / 5), y: 40, w: 28, h: h - 100 }));
  const wBig = T.freeWorld(big), t1 = Date.now();
  const rb = T.computeFreeRoute(big.map(s => ({ key: String(s.n), se: 'C' })), null, big, null), ms = Date.now() - t1;
  const clearBig = pts => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (wBig.blocked[Math.floor(y / 4) * (w / 4) + Math.floor(x / 4)]) return false; } } return true; };
  ok('negozio ' + w + 'x' + h + ': tappe in ordine dall\'ingresso, strada stimata sensata, tracciato nei corridoi', rb.order.map(o => o.key).join('') === '1357' && rb.dist > w && rb.dist < 6 * (w + h) && clearBig(rb.polyPts) && clearBig(rb.returnPts), { ordine: rb.order.map(o => o.key).join(''), dist: rb.dist });
  ok('negozio ' + w + 'x' + h + ': calcolo in tempi accettabili', ms < 1500, ms + ' ms');
}
T.setStoreSize(360, 240);
{
  // una tappa irraggiungibile (corsia 11 chiusa da quattro banchi, vicino all'ingresso) non deve rimescolare le altre
  const closed = [{ n: 1, x: 300, y: 60, w: 28, h: 120 }, { n: 3, x: 230, y: 60, w: 28, h: 120 }, { n: 5, x: 160, y: 60, w: 28, h: 120 },
    { n: 11, x: 262, y: 202, w: 20, h: 20 }, { n: 'ZA', x: 250, y: 190, w: 44, h: 12 }, { n: 'ZB', x: 250, y: 222, w: 44, h: 12 }, { n: 'ZC', x: 250, y: 202, w: 12, h: 20 }, { n: 'ZD', x: 282, y: 202, w: 12, h: 20 }];
  const three = [{ key: '1', se: 'C' }, { key: '3', se: 'C' }, { key: '5', se: 'C' }];
  const base = T.computeFreeRoute(three, null, closed, null);
  const withClosed = T.computeFreeRoute(three.concat([{ key: '11', se: 'C' }]), null, closed, null);
  // le altre tappe, nell'ordine in cui escono con la tappa chiusa in mezzo: quanta strada fanno davvero?
  const seq = withClosed.order.filter(o => o.key !== '11').map(o => o.key + '|' + o.se);
  const real = T.computeFreeRoute(three, seq, closed, null);
  ok('una tappa irraggiungibile non manda a spasso le altre: la loro strada resta quella del giro più corto (±10%)', withClosed.order.length === 4 && real.dist <= base.dist * 1.1, { senza: base.order.map(o => o.key), con: withClosed.order.map(o => o.key), strada: [base.dist, real.dist] });
}
console.log(fails ? 'FALLITI: ' + fails : 'TUTTO OK'); process.exit(fails ? 1 : 0);
