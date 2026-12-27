// npm run art:arenas3d:fotos -- <pasta> <arena> [vista ...]: fotografa a prévia do cenário por todas as câmeras, sem abrir janela, com o jogo no ar.
const { app, BrowserWindow } = require('electron');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const [pasta, arena, ...pedidas] = process.argv.slice(process.argv.findIndex((a) => a.endsWith('fotos-arenas-3d.cjs')) + 1);
const vistas = pedidas.length ? pedidas : ['lugar', 'geral', 'blader1', 'batalha', 'atras', 'cima'];
app.whenReady().then(async () => {
  fs.mkdirSync(pasta, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 1280, height: 800, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const js = (c) => w.webContents.executeJavaScript(c);
  const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const fotos = [];
  for (const v of vistas) {
    await w.loadURL(`http://localhost:5000/design-system/arenas-3d?arena=${arena}&vista=${v}`);
    let pronto = false; // o painel só diz quantos triângulos tem depois que o modelo abre
    for (let i = 0; i < 160 && !pronto; i++) { await espera(250); pronto = await js("/[0-9.]+ triângulos/.test(document.body.innerText)"); }
    if (!pronto) throw new Error(`${arena}: o modelo não abriu na vista ${v}`);
    await js("document.querySelector('aside').style.display='none';document.querySelector('main').style.gridTemplateColumns='1fr';document.querySelectorAll('nextjs-portal').forEach((e)=>e.remove());window.dispatchEvent(new Event('resize'))");
    await espera(fotos.length ? 2500 : 6000); // na primeira, os materiais ainda compilam
    const f = path.join(pasta, `${arena}-${v}.jpg`);
    fs.writeFileSync(f, (await w.webContents.capturePage()).toJPEG(88));
    fotos.push(f);
    console.log('foto', arena, v);
  }
  const folha = path.join(pasta, `${arena}.jpg`);
  spawnSync('ffmpeg', ['-v', 'error', '-y', ...fotos.flatMap((f) => ['-i', f]), '-filter_complex', `${fotos.map((_, i) => `[${i}]scale=960:-1[v${i}]`).join(';')};${fotos.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${fotos.length}:fill=black:layout=${fotos.map((_, i) => `${i % 2 ? 'w0' : '0'}_${i < 2 ? '0' : Array(Math.floor(i / 2)).fill('h0').join('+')}`).join('|')}`, folha]);
  console.log(folha);
  app.quit();
}).catch((e) => { console.error(e.message); app.exit(1); });
