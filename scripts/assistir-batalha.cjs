// npm run assistir -- [p1] [p2] [arena] [nivel 1-5]: assiste a uma partida inteira de CPU × CPU na tela de verdade, do
// lançamento à comemoração, sem abrir janela (D-158). Precisa do jogo no ar na 5000. Grava em PASTA (padrão
// temp/assistir/<p1>-<p2>): fotos dos momentos, `diario.txt` com os eventos e `folha-N.jpg` com as fotos em grade.
const { app, BrowserWindow } = require('electron');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(process.argv.findIndex((a) => a.endsWith('assistir-batalha.cjs')) + 1).filter((a) => !a.startsWith('--'));
const [p1 = 'kai-hiwatari', p2 = 'max-tate', arena = '', nivel = '4'] = args;
const PASTA = path.resolve(process.env.PASTA ?? path.join(__dirname, '..', 'temp', 'assistir', `${p1}-${p2}`));
const LIMITE = Number(process.env.LIMITE ?? 1500); // s de relógio
const RITMO = 12; // s entre as fotos comuns
// Momentos que valem uma sequência de fotos (segundos depois do evento).
const SEQUENCIA = {
  roundStart: [0.5, 2, 3.5, 5], tecnicaFera: [0.15, 0.7, 1.4], quedaDeFogo: [0.05], disputaComeca: [0.4, 1.4], disputaFim: [0.1, 0.8],
  costume: [0.3], padraoLido: [0.2], blefe: [0.2], trilhoSai: [0.3], ciclone: [0.3], ricochete: [0.2], rochaSobe: [0.3], rochaDesce: [0.3], montou: [0.2], costas: [0.1], reacao: [0.1, 0.6], special: [0.3], finish: [0.2, 1, 2], roundEnd: [0.8, 2.5], matchEnd: [0.5, 1.5, 3, 5, 8],
};
const CONTA = {}; // no máximo algumas de cada, para a folha não encher do mesmo
const MAXIMO = { roundStart: 2, finish: 5, roundEnd: 5, matchEnd: 1 };

app.whenReady().then(async () => {
  fs.rmSync(PASTA, { recursive: true, force: true });
  fs.mkdirSync(PASTA, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 1280, height: 720, webPreferences: { offscreen: true, backgroundThrottling: false } });
  w.webContents.setAudioMuted(true); // sem som nas caixas de quem usa o PC
  const diario = [];
  w.webContents.on('console-message', (e) => { if (/error|\[3D\]/i.test(`${e.level ?? ''} ${e.message}`)) diario.push(`CONSOLE ${e.message.slice(0, 400)}`); });
  const js = (c) => w.webContents.executeJavaScript(c);
  const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
  await w.loadURL(`http://localhost:5000/batalha?p1=${p1}&p2=${p2}&modo=cpu&cpu=2&cpuNivel=${nivel}&auto=1${arena ? `&arena=${arena}` : ''}`);
  for (let i = 0; i < 200 && !(await js('Boolean(window.__cena?.pronta)')); i++) await espera(300);
  await js("document.querySelectorAll('nextjs-portal').forEach((e) => e.remove())");

  const inicio = Date.now();
  const agora = () => (Date.now() - inicio) / 1000;
  const fila = [{ t: 0, nome: 'abertura' }];
  const fotos = [];
  let lidos = 0;
  let comum = 0;
  let acaba = LIMITE;
  let quadros = await js('window.__cena?.renderer?.info?.render?.frame ?? 0');
  let marca = 0;
  while (agora() < acaba) {
    const { novos, fase, frame, estado } = await js(`({ novos: __diario.slice(${lidos}).map((e) => JSON.parse(JSON.stringify(e))), fase: __batalha.phase, frame: __cena?.renderer?.info?.render?.frame ?? 0,
      estado: __batalha.beys.map((b, i) => (__batalha.defs[i].id + ' giro ' + b.spin.toFixed(2) + (b.poder ? ' fera' : '') + (b.voo ? ' voando' : '') + (b.monta ? ' montada' : '') + ' r' + Math.round(Math.hypot(b.x, b.y)))).join(' | ') })`);
    lidos += novos.length;
    for (const e of novos) {
      if (['hit', 'wall', 'rub', 'land', 'disputaToque', 'turbo', 'raspa'].includes(e.type)) continue;
      diario.push(`${agora().toFixed(1)}s ${e.fase} ${JSON.stringify(e)}`);
      CONTA[e.type] = (CONTA[e.type] ?? 0) + 1;
      if (SEQUENCIA[e.type] && CONTA[e.type] <= (MAXIMO[e.type] ?? 3)) SEQUENCIA[e.type].forEach((d) => fila.push({ t: agora() + d, nome: `${e.type}+${d}` }));
      if (e.type === 'matchEnd') acaba = Math.min(LIMITE, agora() + 14);
    }
    if (agora() > comum) { comum = agora() + RITMO; fila.push({ t: agora(), nome: fase }); }
    if (agora() - marca > 10) {
      diario.push(`${agora().toFixed(1)}s   [${fase}] ${estado} · ${((frame - quadros) / (agora() - marca)).toFixed(0)} desenhos/s`);
      quadros = frame;
      marca = agora();
    }
    fila.sort((a, b) => a.t - b.t);
    while (fila.length && fila[0].t <= agora()) {
      const f = fila.shift();
      const nome = `${String(fotos.length).padStart(3, '0')}_${agora().toFixed(1)}s_${f.nome}.jpg`;
      fs.writeFileSync(path.join(PASTA, nome), (await w.webContents.capturePage()).toJPEG(82));
      fotos.push(nome);
    }
    await espera(60);
  }
  if (acaba === LIMITE) diario.push('A PARTIDA NÃO TERMINOU no limite de tempo');
  fs.writeFileSync(path.join(PASTA, 'diario.txt'), `${diario.join('\n')}\n\ncontagem ${JSON.stringify(CONTA)}\n`);
  // Folhas de 12 fotos, na ordem dos nomes; a legenda é a própria ordem (veja os nomes na pasta).
  for (let i = 0; i < fotos.length; i += 12) {
    const lista = path.join(PASTA, 'lista.txt');
    fs.writeFileSync(lista, fotos.slice(i, i + 12).map((f) => `file '${path.join(PASTA, f)}'\nduration 1`).join('\n'));
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', 'scale=640:-1,tile=3x4:padding=4', '-frames:v', '1', path.join(PASTA, `folha-${i / 12}.jpg`)]);
    fs.rmSync(lista);
  }
  console.log(`${fotos.length} fotos em ${PASTA}, ${acaba === LIMITE ? 'SEM FIM' : 'partida completa'}`);
  app.quit();
});
