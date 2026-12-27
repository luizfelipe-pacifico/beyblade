// npm run art:videos-feras [-- <fera> ...]: grava os 11 vídeos do ataque especial, um por fera (D-136), da cena de
// src/render/cena-fera.js para public/video/especiais/ (fora do git). Precisa do jogo no ar na 5000 e do ffmpeg.
// QUADROS="0.5,2,3" PASTA=<pasta> grava só fotos desses instantes, para conferir antes do vídeo.
const { app, BrowserWindow } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const SAIDA = path.join(RAIZ, 'public', 'video', 'especiais');
const jpg = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');

app.commandLine.appendSwitch('disable-gpu-watchdog'); // the first picture takes 30 s to compile, and the watchdog killed the GPU

app.whenReady().then(async () => {
  const { CENAS_DAS_FERAS, QUADROS_POR_SEGUNDO, ROTEIRO } = await import('../src/content/especiais.js');
  const { JEITO, POUSO } = await import('../src/content/percurso-da-fera.js');
  const pedidas = process.argv.slice(process.argv.findIndex((a) => a.endsWith('videos-feras.cjs')) + 1);
  const feras = Object.keys(CENAS_DAS_FERAS).filter((f) => !pedidas.length || pedidas.includes(f));
  const w = new BrowserWindow({ show: false, width: 1300, height: 760, webPreferences: { offscreen: true, backgroundThrottling: false } });
  let falhas = 0;
  for (const fera of feras) {
    try {
      await w.loadURL(`http://localhost:5000/design-system/feras-video?fera=${fera}&gravar=1`);
      const pronta = await w.webContents.executeJavaScript('(async()=>{for(let i=0;i<120&&!window.quadroDoVideo;i++)await new Promise(r=>setTimeout(r,500));return Boolean(window.quadroDoVideo)})()');
      if (!pronta) throw new Error('a cena não abriu');
      const quadro = async (t) => {
        const foto = await w.webContents.executeJavaScript(`(()=>{const f=quadroDoVideo(${t});const c=document.querySelector('canvas');return (c.getContext('webgl2')).isContextLost()?null:f})()`);
        if (!foto) throw new Error('a placa de vídeo reiniciou; feche outras telas 3D e grave de novo'); // it recorded a black film
        return jpg(foto);
      };
      if (process.env.QUADROS) {
        for (const t of process.env.QUADROS.split(',')) fs.writeFileSync(path.join(process.env.PASTA ?? '.', `${fera}-${t}.jpg`), await quadro(Number(t)));
        console.log('fotos', fera);
        continue;
      }
      fs.mkdirSync(SAIDA, { recursive: true });
      const som = path.join(RAIZ, 'public', 'audio', 'feras', fera, 'rugido.wav');
      const comSom = fs.existsSync(som);
      const atraso = Math.round((ROTEIRO.ruge - 0.05) * 1000);
      const queda = path.join(RAIZ, 'public', 'audio', 'batalha', 'fera-queda.wav'); // the dragons fall with all their weight (D-258)
      const cai = comSom && JEITO[fera] === 'pousa' && fs.existsSync(queda);
      const mixa = `[1:a]adelay=${atraso}:all=1,apad[r];${cai ? `[2:a]adelay=${Math.round(POUSO.bate * 1000)}:all=1,apad[q];[r][q]amix=inputs=2:normalize=0,alimiter[a]` : '[r]anull[a]'}`;
      const alvo = path.join(SAIDA, `${fera}.mp4`);
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(QUADROS_POR_SEGUNDO), '-c:v', 'mjpeg', '-i', '-',
        ...(comSom ? ['-i', som, ...(cai ? ['-i', queda] : []), '-filter_complex', mixa, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k'] : []),
        '-t', String(ROTEIRO.fim), '-c:v', 'libx264', '-crf', '21', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', alvo], { stdio: ['pipe', 'inherit', 'inherit'] });
      const fim = new Promise((ok, erro) => { ff.on('close', (c) => (c ? erro(new Error(`ffmpeg saiu com ${c}`)) : ok())); ff.on('error', erro); });
      for (let i = 0; i < Math.round(ROTEIRO.fim * QUADROS_POR_SEGUNDO); i++) {
        if (!ff.stdin.write(await quadro(i / QUADROS_POR_SEGUNDO))) await new Promise((r) => { ff.stdin.once('drain', r); });
      }
      ff.stdin.end();
      await fim;
      console.log('vídeo', fera, `${Math.round(fs.statSync(alvo).size / 1024)} KB`);
    } catch (e) {
      falhas += 1;
      console.log('ERRO', fera, e.message);
    }
  }
  app.exit(falhas ? 1 : 0);
});
