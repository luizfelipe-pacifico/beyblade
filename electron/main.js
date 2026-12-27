// Processo principal do Electron (D-004): abre a janela do jogo servido em 127.0.0.1:5000.
// Em desenvolvimento o servidor é subido por scripts/dev-all.js; instalado, é este processo que o sobe (D-266).
// Aqui ficam a janela e a segurança
// (checklist em docs/tecnico/SECURITY.md#electron).
import path from 'node:path';
import { app, BrowserWindow, dialog, powerSaveBlocker, session, shell, utilityProcess } from 'electron';

const GAME_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5000';
const GAME_ORIGIN = new URL(GAME_URL).origin;

// Compara pela origem do URL parseado, nunca por startsWith (evita 127.0.0.1:5000.exemplo.com).
const isGameUrl = (raw) => {
  try {
    return new URL(raw).origin === GAME_ORIGIN;
  } catch {
    return false;
  }
};

if (!app.requestSingleInstanceLock()) app.quit();
// Ícone na janela e na barra de tarefas (arte em docs/arte/ART.md, "Ícone do jogo"). O AppUserModelId faz o
// Windows agrupar a janela com o ícone do jogo, e não com o do Electron.
const ICON = path.join(import.meta.dirname, '..', process.platform === 'win32' ? 'build/icon.ico' : 'public/icon-512.png');
if (process.platform === 'win32') app.setAppUserModelId('com.beyblade.arena');

let win = null;
let servidor = null;

// Jogo instalado: servidor num processo à parte, com o SQLite na pasta de dados do usuário (D-014).
function subirServidor() {
  return new Promise((resolve, reject) => {
    servidor = utilityProcess.fork(path.join(import.meta.dirname, '..', 'server.js'), [], {
      cwd: path.join(import.meta.dirname, '..'),
      env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', BEYBLADE_SQLITE: path.join(app.getPath('userData'), 'beyblade.db') },
      stdio: 'pipe',
      serviceName: 'Servidor do Beyblade Arena',
    });
    let saida = '';
    const ler = (d) => { saida = (saida + d).slice(-1500); };
    servidor.stdout?.on('data', ler);
    servidor.stderr?.on('data', ler);
    servidor.on('message', (m) => (m?.pronto ? resolve() : reject(new Error(m?.erro ?? 'desconhecido'))));
    servidor.on('exit', () => { servidor = null; reject(new Error(saida || 'o servidor fechou')); });
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    title: 'Beyblade Arena',
    icon: ICON,
    backgroundColor: '#0d1226',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      // Os sons da batalha tocam desde a primeira tela, sem exigir um clique antes.
      autoplayPolicy: 'no-user-gesture-required',
    },
  });

  win.once('ready-to-show', () => win.show());

  win.webContents.on('will-navigate', (event, url) => {
    if (!isGameUrl(url)) event.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:')) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadURL(GAME_URL);
  win.on('closed', () => {
    win = null;
  });
}

app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(async () => {
  // O jogo não precisa de câmera, microfone, notificações etc.; a Gamepad API não pede permissão.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  // Evita a tela apagar ou o sistema reduzir o clock no meio de uma partida.
  const blocker = powerSaveBlocker.start('prevent-display-sleep');
  app.on('will-quit', () => powerSaveBlocker.stop(blocker));
  if (app.isPackaged) {
    try {
      await subirServidor();
    } catch (erro) {
      const porta = erro.message === 'porta';
      dialog.showErrorBox('O Beyblade Arena não abriu', porta
        ? 'Outro programa está usando a porta 5000 deste computador. Feche-o e abra o jogo de novo.'
        : `Algo falhou ao iniciar o jogo. Se continuar, abra uma issue no GitHub com este texto:\n\n${erro.message}`);
      app.quit();
      return;
    }
  }
  createWindow();
});
app.on('will-quit', () => servidor?.kill());

app.on('window-all-closed', () => app.quit());
