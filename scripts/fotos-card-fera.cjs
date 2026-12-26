// npm run art:cards:feras [-- <fera> ...]: foto 1:1 do rosto de cada fera bit em 3D, com fundo transparente, para o
// painel da batalha (D-137). Grava em assets-usuario/cards/feras; depois rode npm run art:cards. Precisa do jogo na 5000.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const SAIDA = path.join(raiz, 'assets-usuario', 'cards', 'feras');

app.whenReady().then(async () => {
  const pedidos = process.argv.slice(process.argv.findIndex((a) => a.endsWith('fotos-card-fera.cjs')) + 1);
  const { FERAS_3D } = await import('../src/content/feras-3d.js');
  fs.mkdirSync(SAIDA, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 900, height: 900, transparent: true, frame: false, webPreferences: { offscreen: true } });
  for (const slug of Object.keys(FERAS_3D).filter((s) => !pedidos.length || pedidos.includes(s))) {
    try {
      await w.loadURL(`http://localhost:5000/design-system/feras-3d?fera=${slug}&vista=rosto`);
      await w.webContents.executeJavaScript(`(async()=>{
        const espera=(ms)=>new Promise(r=>setTimeout(r,ms));
        // O número de triângulos só aparece depois que o modelo carregou.
        for(let i=0;i<120&&!/triângulos/.test(document.querySelector('aside').textContent);i++)await espera(250);
        const c=document.querySelector('canvas');
        c.parentElement.style.cssText='position:fixed;inset:0;z-index:99999;background:none';
        document.querySelector('aside').style.display='none';
        for(const e of [document.documentElement,document.body,document.querySelector('main')])e.style.background='transparent';
        document.querySelectorAll('nextjs-portal').forEach(e=>e.remove());
        await espera(1500);
      })()`);
      fs.writeFileSync(path.join(SAIDA, `${slug}.png`), (await w.webContents.capturePage()).toPNG());
      console.log('foto', slug);
    } catch (e) {
      console.log('ERRO', slug, e.message);
    }
  }
  app.quit();
});
