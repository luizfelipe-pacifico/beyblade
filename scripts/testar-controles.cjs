// npm run testar:controles [-- teclado dualshock misto cpu]: roda sem tela o teste de /design-system/testar-controles
// (cada comando dos dois jogadores, na batalha de verdade), com o jogo no ar na 5000.
// `-- aparelho` (Linux) usa um gêmeo do DualShock 4 criado no sistema (ds4-virtual.py), pelo caminho do controle de verdade.
const { app, BrowserWindow } = require('electron');
const { spawn } = require('node:child_process');
const path = require('node:path');

const criarGemeo = () => new Promise((certo) => {
  const p = spawn('python3', [path.join(__dirname, 'ds4-virtual.py')], { stdio: ['pipe', 'pipe', 'inherit'] });
  p.on('error', () => certo(null));
  p.on('exit', () => certo(null));
  p.stdin.on('error', () => {});
  p.stdout.once('data', () => certo(p));
});

app.whenReady().then(async () => {
  const args = process.argv.slice(process.argv.findIndex((a) => a.endsWith('testar-controles.cjs')) + 1);
  const w = new BrowserWindow({ show: false, width: 1600, height: 760, webPreferences: { offscreen: true, backgroundThrottling: false } });
  let falhas = 0;
  let gemeo = null;
  w.webContents.on('console-message', (e) => { if (e.message?.startsWith('DS4 ')) gemeo?.stdin.write(`${e.message.slice(4)}\n`); });
  for (const tipo of args.length ? args : ['teclado', 'dualshock', 'misto', 'cpu']) {
    if (tipo === 'aparelho' && !(gemeo = await criarGemeo())) { falhas++; console.log('FALHA aparelho: não deu para criar o controle em /dev/uinput'); continue; }
    w.webContents.focus();
    await w.loadURL(`http://localhost:5000/design-system/testar-controles?tipo=${tipo}`);
    const r = await w.webContents.executeJavaScript(`(async()=>{for(let i=0;i<${tipo === 'aparelho' ? 600 : 360}&&!window.__teste;i++)await new Promise(r=>setTimeout(r,500));return window.__teste??[{nome:"o teste não terminou",ok:false}]})()`);
    for (const f of r) if (!f.ok) { falhas++; console.log(`FALHA ${tipo}: ${f.nome} ${f.nota ?? ''}`); }
    if (tipo === 'aparelho') for (const f of r) console.log(`  ${f.ok ? 'ok' : 'x '} ${f.nome} ${f.nota ?? ''}`);
    console.log(`${tipo}: ${r.filter((f) => f.ok).length} de ${r.length} certos`);
  }
  gemeo?.kill();
  app.exit(falhas ? 1 : 0);
});
