// Six pictures of each video, to judge before recording: npm run art:videos-feras:fotos -- <folder> <beast>...
const { app, BrowserWindow } = require('electron'); const fs = require('node:fs');
app.commandLine.appendSwitch('disable-gpu-watchdog');
const [pasta, ...feras] = process.argv.slice(2).filter((x) => !x.startsWith('-') && !x.endsWith('.cjs'));
app.on('window-all-closed', () => {});
if (!feras.length) { console.log('uso: <pasta> <fera>...'); app.exit(1); }
app.whenReady().then(async () => { for (const f of feras) {
  const w = new BrowserWindow({ show: false, width: 1300, height: 760, webPreferences: { offscreen: true, backgroundThrottling: false } });
  await w.loadURL(`http://localhost:5000/design-system/feras-video?fera=${f}&gravar=1`);
  await w.webContents.executeJavaScript('(async()=>{for(let i=0;i<240&&!window.quadroDoVideo;i++)await new Promise(r=>setTimeout(r,500))})()');
  for (const [i, t] of [0.6, 1.9, 3.5, 4.4, 5.3, 6.3].entries()) { const d = await w.webContents.executeJavaScript(`quadroDoVideo(${t})`); fs.mkdirSync(pasta, { recursive: true }); fs.writeFileSync(`${pasta}/${f}-${i}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
  console.log(f); w.destroy(); } app.quit(); });
