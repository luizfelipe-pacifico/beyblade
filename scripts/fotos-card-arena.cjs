// npm run art:cards:arenas [-- <arena> ...]: foto 4:3 de cada cenário 3D, sem beys nem bladers, para o Gemini
// ilustrar a paisagem do card da escolha de arena (docs/projeto/PROCESSOS.md, D-133). Precisa do jogo no ar na 5000.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const SAIDA = path.join(__dirname, '..', 'temp', 'cards', 'arenas');

app.whenReady().then(async () => {
  const { CENARIOS } = await import('../src/content/cenarios.js');
  const pedidos = process.argv.slice(process.argv.findIndex((a) => a.endsWith('fotos-card-arena.cjs')) + 1);
  const slugs = CENARIOS.map((c) => c.slug).filter((s) => !pedidos.length || pedidos.includes(s));
  fs.mkdirSync(SAIDA, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 1200, height: 900, webPreferences: { offscreen: true } });
  for (const slug of slugs) {
    try {
      await w.loadURL(`http://localhost:5000/design-system/arenas-3d?arena=${slug}&vista=lugar`);
      await w.webContents.executeJavaScript(`(async()=>{
        const espera=(ms)=>new Promise(r=>setTimeout(r,ms));
        for(let i=0;i<80&&!/triângulos/.test(document.querySelector('aside')?.textContent??'');i++)await espera(500);
        for(const b of document.querySelectorAll('aside button'))if(['Beys','Bladers'].includes(b.textContent)&&b.ariaPressed==='true')b.click();
        const c=document.querySelector('canvas');
        c.parentElement.style.cssText+=';position:fixed;inset:0;z-index:99999';
        [...c.parentElement.children].forEach(e=>{if(e!==c)e.style.display='none'});
        document.querySelectorAll('nextjs-portal').forEach(e=>e.remove());
        await espera(2500);
      })()`);
      fs.writeFileSync(path.join(SAIDA, `${slug}.png`), (await w.webContents.capturePage()).toPNG());
      console.log('foto', slug);
    } catch (e) {
      console.log('ERRO', slug, e.message);
    }
  }
  app.quit();
});
