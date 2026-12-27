// Traz as músicas do usuário para o jogo (D-246): copia <nome da música>.m4a e .mp4 da pasta dada e tira a capa do vinil do próprio
// vídeo. Tudo fica fora do git (public/audio/musica e public/video). `npm run musicas -- <pasta>`; precisa do ffmpeg.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { MUSICAS } from '../src/content/musicas.js';

const pasta = process.argv[2];
if (!pasta || !existsSync(pasta)) { console.error('Uso: npm run musicas -- <pasta com as músicas>'); process.exit(1); }
const FORA = path.join(import.meta.dirname, '..', 'public');
for (const d of ['audio/musica', 'video/musicas']) mkdirSync(path.join(FORA, d), { recursive: true });
const arquivos = new Map(readdirSync(pasta).map((f) => [f.normalize('NFC'), f])); // acento do macOS vem separado da letra
let faltam = 0;
for (const m of MUSICAS) {
  for (const [ext, para] of [['.m4a', m.audio], ['.mp4', m.video]]) {
    const f = arquivos.get(`${m.nome}${ext}`);
    if (f) copyFileSync(path.join(pasta, f), path.join(FORA, para));
    else { faltam++; console.warn(`Falta: ${m.nome}${ext}`); }
  }
  const video = path.join(FORA, m.video);
  if (!existsSync(video)) continue;
  const foto = (filtro, saida) => execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(m.capa), '-i', video, '-frames:v', '1', '-vf', filtro, '-c:v', 'libwebp', '-quality', '86', saida]);
  foto(`crop=min(iw\\,ih):min(iw\\,ih):(iw-ow)*${m.corte ?? 0.5}:(ih-oh)/2,scale=384:384`, path.join(FORA, m.imagem));
  foto('scale=1280:-2', path.join(FORA, m.imagem.replace('.webp', '-poster.webp')));
}
console.log(`${MUSICAS.length} músicas${faltam ? `, ${faltam} arquivos faltando` : ''}`);
