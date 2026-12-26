// npm run art:cards:beys [-- <slug> ...]: foto 1:1, com fundo transparente, de cada bey com modelo 3D, para o quadro da
// escolha da bey (D-133). Grava em assets-usuario/cards/beys; depois rode npm run art:cards. Precisa do jogo na 5000.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const SAIDA = path.join(raiz, 'assets-usuario', 'cards', 'beys');

app.whenReady().then(async () => {
  const pedidos = process.argv.slice(process.argv.findIndex((a) => a.endsWith('fotos-card-bey.cjs')) + 1);
  const { beys } = JSON.parse(fs.readFileSync(path.join(raiz, 'public', '3d', 'beys', 'index.json'), 'utf8'));
  fs.mkdirSync(SAIDA, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 900, height: 900, transparent: true, frame: false, webPreferences: { offscreen: true } });
  for (const slug of beys.filter((s) => !pedidos.length || pedidos.includes(s))) {
    try {
      await w.loadURL(`http://localhost:5000/design-system/beys-3d?slug=${slug}&vista=tresquartos&chao=0`);
      await w.webContents.executeJavaScript(`(async()=>{
        const espera=(ms)=>new Promise(r=>setTimeout(r,ms));
        // As peças só aparecem na lista depois que o modelo carregou.
        for(let i=0;i<80&&!/Base|Ponta/.test([...document.querySelectorAll('fieldset')].find(f=>/Peça/.test(f.textContent))?.textContent??'');i++)await espera(250);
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
