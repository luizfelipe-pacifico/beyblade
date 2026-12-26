// npm run art:cards:fotos [-- <slug> ...]: foto 3:4 de cada blader do elenco, a partir do modelo 3D, para o Gemini
// lapidar e virar o card da seleção (docs/projeto/PROCESSOS.md, D-133). Precisa do jogo no ar na 5000.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const SAIDA = path.join(__dirname, '..', 'temp', 'cards', 'fotos');
// Lado para onde ele vira na grade e cor do campo da fera (src/design/tokens.css), iguais nos dez: a grade lê como um time.
const FUNDOS = {
  'tyson-granger': '#2f6fe0', 'kai-hiwatari': '#e0442f', 'ray-kon': '#2f9e57', 'max-tate': '#7a62c9', 'daichi-sumeragi': '#e0a81f',
  tala: '#5fb4d9', 'bryan-kuznetsov': '#3aa6a0', 'brooklyn-masefield': '#3a3f8f', lee: '#5b5fb0', 'robert-jurgen': '#a83fb5',
};
const FOTO = ['pronto', 0, 335, { ossos: ['head', 'spine_03'], acima: 0.03, distancia: 2.75, subir: 0.02 }];

app.whenReady().then(async () => {
  const pedidos = process.argv.slice(process.argv.findIndex((a) => a.endsWith('fotos-card.cjs')) + 1).filter((a) => Object.hasOwn(FUNDOS, a));
  fs.mkdirSync(SAIDA, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 720, height: 960, webPreferences: { offscreen: true } });
  for (const slug of pedidos.length ? pedidos : Object.keys(FUNDOS)) {
    try {
      await w.loadURL(`http://localhost:5000/design-system/personagens-3d?slug=${slug}&folha=corpo`);
      await w.webContents.executeJavaScript(`(async()=>{
        for(let i=0;i<60&&!window.folha;i++)await new Promise(r=>setTimeout(r,500));
        document.querySelector('aside').style.display='none';
        document.querySelector('[role=img]').parentElement.style.cssText='position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at 50% 35%, color-mix(in srgb, ${FUNDOS[slug]}, white 25%), ${FUNDOS[slug]} 70%)';
        document.querySelectorAll('nextjs-portal').forEach(e=>e.remove());
        await new Promise(r=>setTimeout(r,500));
        folha(${JSON.stringify([FOTO])},1);
        await new Promise(r=>setTimeout(r,900));
      })()`);
      fs.writeFileSync(path.join(SAIDA, `${slug}.png`), (await w.webContents.capturePage()).toPNG());
      console.log('foto', slug);
    } catch (e) {
      console.log('ERRO', slug, e.message);
    }
  }
  app.quit();
});
