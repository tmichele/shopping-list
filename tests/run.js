// Esegue il controllo sintattico dello script inline e tutte le suite
// tests/*.test.js (4 alla volta). Uso: npm test   oppure   node tests/run.js [filtro]
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { inlineScript } = require('./lib');

const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'spesa-check-')), 'inline.js');
fs.writeFileSync(tmp, inlineScript());
const syn = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
if (syn.status !== 0) { console.error('✘ Errore di sintassi nello script di index.html\n' + syn.stderr); process.exit(1); }
console.log('✔ sintassi dello script inline');

const filter = process.argv[2] || '';
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && f.includes(filter)).sort();
let next = 0, failed = [];
const runOne = () => new Promise(resolve => {
  const f = files[next++];
  if (!f) return resolve();
  let out = '';
  const c = spawn(process.execPath, [path.join(__dirname, f)], { cwd: __dirname });
  c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
  c.on('close', code => {
    const good = code === 0 && /TUTTO OK\s*$/.test(out);
    console.log((good ? '✔ ' : '✘ ') + f.replace('.test.js', ''));
    if (!good) { failed.push(f); console.log(out.split('\n').filter(l => !l.includes('✔')).join('\n')); }
    runOne().then(resolve);
  });
});
Promise.all([runOne(), runOne(), runOne(), runOne()]).then(() => {
  console.log('\n' + (files.length - failed.length) + '/' + files.length + ' suite superate');
  process.exit(failed.length ? 1 : 0);
});
