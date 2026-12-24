const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open({ flags: ['suggestTab', 'mapTab'] });
  const tabs = await p.evaluate(() => [...document.querySelectorAll('.tab')].filter(t => t.offsetParent).map(t => t.textContent.replace(/\d+/,'').trim().split(/\s+/).pop()));
  ok('barra tab: Lista al centro, Stats fuori', tabs.map(t=>t.replace(/[^A-Za-z]/g,'')).join() === 'Catalogo,Suggeriti,Lista,Mappa,Dispensa', tabs);
  await p.evaluate(() => goToTab('list')); await p.waitForTimeout(200);
  ok('Svuota Lista non è più in fondo alla Lista', await p.evaluate(() => !document.querySelector('#lC .rb')));
  await p.evaluate(() => goToTab('pantry')); await p.waitForTimeout(200);
  ok('Svuota giacenze non è più in Dispensa', await p.evaluate(() => !document.querySelector('#paC .clr-hist-btn')));
  await p.tap('.hbtn[onclick="showSettings()"]'); await p.waitForTimeout(300);
  ok('gruppi Funzioni / Negozio / Dati', await p.evaluate(() => [...document.querySelectorAll('.ss-g')].map(e => e.textContent).join('|') === 'Aspetto|Funzioni|Negozio|Dati'));
  ok('interruttori riflettono lo stato', await p.evaluate(() => sugI.checked && mapI.checked && !qaI.checked));
  await p.tap('#qaI'); ok('interruttore funziona', await p.evaluate(() => quickAisle === true));
  // zona cancellazione
  await p.tap('.ss-det:nth-of-type(2) summary'); await p.waitForTimeout(200);
  p.once('dialog', d => d.accept());
  await p.tap('.sb.dz'); await p.waitForTimeout(400);
  ok('Svuota la Lista dalle Impostazioni (con conferma)', await p.evaluate(() => Object.keys(cart).length === 0));
  await p.evaluate(() => openStats()); await p.waitForTimeout(300);
  ok('Statistiche aperte dalle Impostazioni', await p.evaluate(() => stP.classList.contains('active') && sS.style.display === 'none' && !!document.querySelector('#stC .stcard')));
  ok('Cancella storico non è più in fondo alle Stats', await p.evaluate(() => !document.querySelector('#stC .clr-hist-btn')));
  await p.tap('.st-back'); await p.waitForTimeout(200);
  ok('ritorno alle Impostazioni', await p.evaluate(() => sS.style.display === 'block'));
  await p.tap('.ss-close'); await p.waitForTimeout(200);
  ok('✕ chiude le Impostazioni', await p.evaluate(() => sS.style.display === 'none'));
  await done();
})();
