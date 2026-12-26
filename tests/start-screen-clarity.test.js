// La schermata iniziale dice sempre che cosa sta succedendo:
// lista nuova, invito ricevuto, oppure link da incollare.
const { open } = require('./lib');
(async () => {
  let { p, ok, done } = await open({ fresh: true });
  await p.waitForTimeout(300);
  const c = await p.evaluate(() => ({ t: aT.textContent, s: aS.textContent, b: aB.textContent, g: aG.textContent, link: getComputedStyle(aL).display, cat: getComputedStyle(aCatBox).display }));
  ok('senza invito: "Crea una lista nuova", con spiegazione e scelta del catalogo', c.t === 'Crea una lista nuova' && c.s.includes('Condividi') && c.b.includes('Crea') && c.link === 'none' && c.cat !== 'none', c);
  ok('il passaggio all\'altra modalità è detto in chiaro', c.g.includes('invitato'));

  // "Ti hanno invitato?" senza link: si incolla il link, niente vicolo cieco
  await p.evaluate(() => { db = { ref: () => ({ once: () => Promise.resolve({ val: () => null }) }) }; toggleAuthMode(); }); await p.waitForTimeout(150);
  const j = await p.evaluate(() => ({ t: aT.textContent, s: aS.textContent, link: getComputedStyle(aL).display, cat: getComputedStyle(aCatBox).display, g: aG.textContent }));
  ok('invitato ma senza link aperto: compare il campo per incollarlo', j.t === 'Entra nella lista' && j.link !== 'none' && j.s.includes('Incolla') && j.cat === 'none' && j.g.includes('Crea'), j);
  await p.fill('#aN', 'Anna'); await p.fill('#aP', 'prova1'); await p.fill('#aL', 'ciao');
  await p.evaluate(() => { db = null; }); await p.tap('#aB'); await p.waitForTimeout(250);
  ok('link non valido: errore che spiega cosa incollare', await p.evaluate(() => aE.textContent.includes('#list=') && AS.style.display === 'flex'));
  await p.evaluate(() => { db = { ref: () => ({ once: () => Promise.resolve({ val: () => null }) }) }; });
  ok('link valido incollato: la lista viene riconosciuta', await p.evaluate(() => { aL.value = 'https://esempio.it/app/#list=Lxyz99'; return usePastedInvite() === true && getHashListId() === 'Lxyz99'; }));
  await done();

  // invito: link con la lista, e il nome di chi l'ha creata
  ({ p, ok, done } = await open({ fresh: true }));
  await p.evaluate(() => {
    const tree = { 'lists/Linv1/meta/createdBy': 'u1', 'lists/Linv1/users/u1/name': 'Michele' };
    db = { ref: path => ({ once: () => Promise.resolve({ val: () => tree[path] === undefined ? null : tree[path] }) }) };
    location.hash = 'list=Linv1'; showAuth();
  });
  await p.waitForTimeout(300);
  const i = await p.evaluate(() => ({ t: aT.textContent, s: aS.textContent, b: aB.textContent, pw: aP.placeholder, link: getComputedStyle(aL).display, cat: getComputedStyle(aCatBox).display, fits: aG.getBoundingClientRect().bottom <= innerHeight }));
  ok('invito: "Stai entrando nella lista di Michele", solo nome e password', i.t === 'Entra nella lista' && i.s.includes('lista di Michele') && i.b.includes('Entra') && i.pw === 'Password della lista' && i.link === 'none' && i.cat === 'none' && i.fits, i);
  await p.evaluate(() => { db = { ref: () => ({ once: () => Promise.reject(new Error('no')) }) }; showAuth(); }); await p.waitForTimeout(200);
  ok('se il nome non si riesce a leggere: testo generico, nessun errore', await p.evaluate(() => aS.textContent.includes('lista condivisa') && aE.textContent === ''));
  await p.evaluate(() => { db = null; });
  await done();
})();
