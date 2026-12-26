// npm run testar:controles [-- teclado dualshock misto cpu]: roda sem tela o teste de /design-system/testar-controles
// (cada comando dos dois jogadores, na batalha de verdade), com o jogo no ar na 5000.
const { app, BrowserWindow } = require('electron');

app.whenReady().then(async () => {
  const args = process.argv.slice(process.argv.findIndex((a) => a.endsWith('testar-controles.cjs')) + 1);
  const w = new BrowserWindow({ show: false, width: 1600, height: 760, webPreferences: { offscreen: true, backgroundThrottling: false } });
  let falhas = 0;
  for (const tipo of args.length ? args : ['teclado', 'dualshock', 'misto', 'cpu']) {
    await w.loadURL(`http://localhost:5000/design-system/testar-controles?tipo=${tipo}`);
    const r = await w.webContents.executeJavaScript('(async()=>{for(let i=0;i<360&&!window.__teste;i++)await new Promise(r=>setTimeout(r,500));return window.__teste??[{nome:"o teste não terminou",ok:false}]})()');
    for (const f of r) if (!f.ok) { falhas++; console.log(`FALHA ${tipo}: ${f.nome} ${f.nota ?? ''}`); }
    console.log(`${tipo}: ${r.filter((f) => f.ok).length} de ${r.length} certos`);
  }
  app.exit(falhas ? 1 : 0);
});
