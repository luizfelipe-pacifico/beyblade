// npm run art:castigos -- [castigo ...]: fotografa o que cada golpe faz com a vítima (D-253) numa batalha de verdade, sem abrir janela.
// Precisa do jogo no ar na 5000. Grava uma folha por castigo em temp/castigos/ (seis fotos: a ameaça, a ação e quatro da consequência).
const { app, BrowserWindow } = require('electron');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const DURA = { orbita: 1.7, cobras: 1.9, queima: 2.4, penas: 2.4, tombo: 0.85, prensa: 2.1, coluna: 1.1, cristal: 1.9, erupcao: 0.95, arrasta: 0.7, espiral: 1.25, ergue: 1.5, trevas: 2.2 };
// O empurrão com que o golpe começa (COMECO em src/sim/castigo.js): sem ele a foto mostrava a bey parada no chão.
const EMPURRA = { tombo: { vx: 370, vy: -75 }, queima: { vx: 600, vy: -120, vz: 1050, alto: 1 } };
const pede = process.argv.slice(process.argv.findIndex((a) => a.endsWith('fotos-castigos.cjs')) + 1).filter((a) => DURA[a]);
const PASTA = path.join(__dirname, '..', 'temp', 'castigos');

app.whenReady().then(async () => {
  fs.mkdirSync(PASTA, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 1280, height: 720, webPreferences: { offscreen: true, backgroundThrottling: false } });
  w.webContents.setAudioMuted(true);
  w.webContents.on('console-message', (e) => { if (/error|\[3D\]/i.test(`${e.level ?? ''} ${e.message}`)) console.log('CONSOLE', e.message.slice(0, 1500)); });
  const js = (c) => w.webContents.executeJavaScript(c);
  const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
  await w.loadURL('http://localhost:5000/batalha?p1=takao-kinomiya&p2=kai-hiwatari&modo=cpu&cpu=2&cpuNivel=1&auto=1' + (process.env.ARENA ? `&arena=${process.env.ARENA}` : ''));
  for (let i = 0; i < 300 && !(await js("Boolean(window.__cena?.pronta) && window.__batalha?.phase === 'battle'")); i++) await espera(300);
  await espera(2500);
  await js("document.querySelectorAll('nextjs-portal').forEach((e) => e.remove())");
  for (const tipo of pede.length ? pede : Object.keys(DURA)) {
    await js(`(() => { const s = __batalha; const [b, o] = s.beys; Object.assign(b, { x: -190, y: 60, vx: 0, vy: 0, spin: 0.9 }); Object.assign(o, { x: 60, y: 0, vx: 0, vy: 0, vz: 0, alto: 0, spin: 0.9, castigoFolga: 0,
      castigo: { tipo: '${tipo}', de: 0, t: 0, dura: ${DURA[tipo]}, forca: 1, dir: -0.2, prende: !['queima', 'penas'].includes('${tipo}'), tick: s.tick, x: 60, y: 0, alto: 0, a: -0.2, d: 250, leve: true, gira: 1, angulo: 0, bateu: 0, lutou: 0 } }); Object.assign(o, ${JSON.stringify(EMPURRA[tipo] ?? {})}); })()`);
    // Quem ataca fica quieto e sem fera: nada além do castigo aparece na foto.
    await js("clearInterval(window.__quieto); window.__quieto = setInterval(() => { const s = __batalha; if (s.phase !== 'battle') return; const [b, o] = s.beys; Object.assign(b, { x: -190, y: 60, vx: 0, vy: 0 }); s.zona = null; s.zonaEspera = 9; o.shield = 1; if (o.castigo) { o.vx = o.vy = 0; if (!o.castigo.prende) o.x = 60, o.y = 0; } s.beys.forEach((x) => { x.special = 0; x.poder = null; x.golpe = null; x.shield = 1; x.spin = 0.9; }); }, 16)");
    const inicio = Date.now();
    const fotos = [];
    for (const [i, k] of [0.25, 0.65, 1.1, 1.2, 1.3, 1.4].entries()) {
      if (i === 2) for (let n = 0; n < 80 && (await js('Boolean(__batalha.beys[1].castigo)')); n++) await espera(20); // the very moment it lets go
      else await espera(Math.max(0, k * DURA[tipo] * 1000 - (Date.now() - inicio)));
      if (i === 2) await espera(90);
      const f = path.join(PASTA, `${tipo}-${i}.jpg`);
      fs.writeFileSync(f, (await w.webContents.capturePage()).toJPEG(85));
      fotos.push(f);
    }
    const lista = path.join(PASTA, 'lista.txt');
    fs.writeFileSync(lista, fotos.map((f) => `file '${f}'\nduration 1`).join('\n'));
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', 'scale=640:-1,tile=3x2:padding=4', '-frames:v', '1', path.join(PASTA, `${tipo}.jpg`)]);
    [lista, ...fotos].forEach((f) => fs.rmSync(f));
    await espera(1500);
  }
  console.log(`folhas em ${PASTA}`);
  app.quit();
});
