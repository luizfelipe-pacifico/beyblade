// npm run art:pontas -- [bey ...]: fotografa a ponta mudando (D-264) numa batalha de verdade, sem abrir janela. Precisa do jogo no ar
// na 5000. Grava em temp/pontas/ uma folha por bey: a que se escolhe na mão, na escolha do lançamento; a que muda sozinha, na luta. GUARDA=1 deixa também as fotos soltas.
const { app, BrowserWindow } = require('electron');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const PASTA = path.join(__dirname, '..', 'temp', 'pontas');
const args = process.argv.slice(process.argv.findIndex((a) => a.endsWith('fotos-pontas.cjs')) + 1);

app.whenReady().then(async () => {
  const { PONTAS_3D } = await import('../src/content/pontas-3d.js');
  const { opcoesDe } = await import('../src/content/mecanismos.js');
  const catalogo = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src/content/beys.generated.json'), 'utf8'));
  fs.mkdirSync(PASTA, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 1280, height: 720, webPreferences: { offscreen: true, backgroundThrottling: false } });
  w.webContents.setAudioMuted(true);
  w.webContents.on('console-message', (e) => { if (/error|\[3D\]/i.test(`${e.level ?? ''} ${e.message}`)) console.log('CONSOLE', e.message.slice(0, 1500)); });
  const js = (c) => w.webContents.executeJavaScript(c);
  const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const beys = args.length ? args : Object.keys(PONTAS_3D);
  for (const bey of beys.filter((b) => catalogo[b])) {
    const naMao = opcoesDe(bey).length > 0;
    await w.loadURL(`http://localhost:5000/batalha?p1=${catalogo[bey].dono}&p2=kai-hiwatari&b1=${bey}&b2=dranzer-g&modo=cpu&cpu=2&cpuNivel=1${naMao ? '' : '&auto=1'}`);
    for (let i = 0; i < 300 && !(await js(`Boolean(window.__cena?.pronta) && window.__batalha?.phase === '${naMao ? 'launch' : 'battle'}'`)); i++) await espera(300);
    await js("document.querySelectorAll('nextjs-portal').forEach((e) => e.remove())");
    await espera(naMao ? 1200 : 4500);
    const fotos = [];
    const foto = async () => { const f = path.join(PASTA, `${bey}-${fotos.length}.jpg`); fs.writeFileSync(f, (await w.webContents.capturePage()).toJPEG(88)); fotos.push(f); };
    await foto();
    if (naMao) {
      await js('setInterval(() => { if (__batalha.phase === "launch" && __batalha.countdown === null) __batalha.phaseTicks = 0; }, 100); 0');
      w.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'S' });
      await espera(60);
      w.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'S' });
    } else await js("Object.assign(__batalha.beys[0], { spin: __batalha.beys[0].mec.em - 0.01 }); 0");
    for (const ms of naMao ? [90, 120, 160, 300, 900] : [250, 350, 350, 500, 900]) { await espera(ms); await foto(); }
    const lista = path.join(PASTA, 'lista.txt');
    fs.writeFileSync(lista, fotos.map((f) => `file '${f}'\nduration 1`).join('\n'));
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', 'scale=640:-1,tile=3x2:padding=4', '-frames:v', '1', path.join(PASTA, `${bey}.jpg`)]);
    if (!process.env.GUARDA) [lista, ...fotos].forEach((f) => fs.rmSync(f));
    console.log(bey);
  }
  console.log(`folhas em ${PASTA}`);
  app.quit();
});
