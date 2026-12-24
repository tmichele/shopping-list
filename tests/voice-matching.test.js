const { open } = require('./lib');
(async () => {
  const { p, ok, done } = await open();
  const m = said => p.evaluate(said => { vcFinalText = said; finishVoiceInput(); const x = vcItems[0]; return x.matchId ? products.find(q => q.id === x.matchId).n : (x.create ? 'NUOVO' : '—'); }, said);
  const cases = [['latte', 'Latte intero'], ['pane', 'Pane integrale'], ['birre', 'Birra Moretti'], ['birra', 'Birra Moretti'], ['caffè', 'Caffè Lavazza'], ['mele', 'Mele Golden'], ['mela', 'Mele Golden'], ['biscotti', 'Biscotti'], ['detersivo per piatti', 'Detersivo piatti'], ['pasta barilla', 'Pasta Barilla'], ['yogurt', 'Yogurt greco'],
    ['latte scremato', 'NUOVO'], ['yogurt alla frutta', 'NUOVO'], ['pane in cassetta', 'NUOVO'], ['biscotti al cioccolato', 'NUOVO'], ['cacciavite', 'NUOVO'], ['birra analcolica', 'NUOVO'], ['pasta fresca', 'NUOVO']];
  for (const [said, exp] of cases) { const got = await m(said); ok('"' + said + '" → ' + exp, got === exp, got === exp ? undefined : got); }
  await done();
})();
